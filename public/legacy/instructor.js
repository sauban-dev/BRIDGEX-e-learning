(function () {
if (window.__bxInstructorAbort) {
    window.__bxInstructorAbort.abort();
}
const __ac = new AbortController();
window.__bxInstructorAbort = __ac;
const __sig = { signal: __ac.signal };

const _auth = window.BX.auth.requireRole("instructor", "/login?role=instructor");

const me = _auth ? _auth.user : { name: "Instructor", role: "instructor" };

const levels = ["Beginner", "Intermediate", "Advanced"];

let categories = [
    "Web Development",
    "Data Science",
    "UI/UX Design",
    "Cloud & DevOps",
    "Business & Strategy",
    "AI & Machine Learning",
    "Cybersecurity",
    "Mobile Engineering"
];

let courses = [];
let charts = [];
let currentQuizQuestions = [];
let editingQuizId = null;

// 5-Step Course Wizard State
let wizardStep = 1;
let wizardState = createEmptyWizardState();

function createEmptyWizardState() {
    return {
        id: null,
        title: "",
        description: "",
        cat: categories[0] || "Web Development",
        level: "Beginner",
        price: 0,
        thumbnail: "",
        modules: [
            {
                id: "",
                _key: "mod_init_0",
                title: "Module 1: Getting Started",
                description: "",
                lessons: [
                    {
                        id: "",
                        _key: "les_init_0",
                        title: "",
                        contentType: "recorded_video",
                        videoUrl: "",
                        videoFile: null,
                        duration: "",
                        description: "",
                        resources: []
                    }
                ]
            }
        ],
        notes: [],
        quizzes: [],
        objectives: "",
        requirements: "",
        requireAllLessons: true,
        requireQuizPass: true,
        rejectionReason: ""
    };
}

function nextTmpKey(prefix = "k") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function ensureWizardKeys() {
    wizardState.modules = (wizardState.modules || []).map(mod => {
        const modKey = mod._key || mod.id || nextTmpKey("m");
        const lessons = (mod.lessons || []).map(les => ({
            ...les,
            _key: les._key || les.id || nextTmpKey("l"),
            contentType: les.videoFile?.fileName
                ? "recorded_video"
                : les.contentType === "recorded_video"
                    ? "recorded_video"
                    : "external_url"
        }));
        return { ...mod, _key: modKey, lessons };
    });
}

function buildWizardVideoPreviewHtml(les) {
    const token = window.BX?.auth?.getToken() || "";
    const method = les.contentType === "recorded_video" ? "recorded_video" : "external_url";
    if (method === "recorded_video" && les.videoFile?.url) {
        const sep = les.videoFile.url.includes("?") ? "&" : "?";
        const src = `${les.videoFile.url}${sep}token=${encodeURIComponent(token)}`;
        return `<video controls playsInline preload="metadata" src="${escapeHTML(src)}" style="width:100%;max-height:240px;border-radius:10px;background:#000;margin-top:8px;"></video>`;
    }
    const url = (les.videoUrl || "").trim();
    if (method === "external_url" && url) {
        const yt = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/.exec(url);
        if (yt) {
            return `<iframe title="Video preview" src="https://www.youtube.com/embed/${escapeHTML(yt[1])}?rel=0" style="width:100%;height:220px;border:0;border-radius:10px;margin-top:8px;" allowfullscreen></iframe>`;
        }
        const vm = /vimeo\.com\/(?:video\/)?(\d+)/.exec(url);
        if (vm) {
            return `<iframe title="Video preview" src="https://player.vimeo.com/video/${escapeHTML(vm[1])}" style="width:100%;height:220px;border:0;border-radius:10px;margin-top:8px;" allowfullscreen></iframe>`;
        }
        if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url)) {
            return `<video controls playsInline preload="metadata" src="${escapeHTML(url)}" style="width:100%;max-height:240px;border-radius:10px;background:#000;margin-top:8px;"></video>`;
        }
    }
    return "";
}

function describeNoteAssociation(note) {
    ensureWizardKeys();
    if (note.scope === "lesson") {
        for (const mod of wizardState.modules) {
            const les = (mod.lessons || []).find(
                l => (note.lessonId && l.id === note.lessonId) || (note._targetKey && l._key === note._targetKey)
            );
            if (les) return `Video: ${les.title || "Untitled Video"}`;
        }
        return "Associated Video Lesson";
    }
    if (note.scope === "module") {
        const mod = wizardState.modules.find(
            m => (note.moduleId && m.id === note.moduleId) || (note._targetModKey && m._key === note._targetModKey)
        );
        return mod ? `Module: ${mod.title || "Untitled Module"}` : "Associated Module";
    }
    return "Whole Course";
}

function uploadMediaWithProgress(endpoint, file, onProgress) {
    return new Promise((resolve, reject) => {
        const token = window.BX?.auth?.getToken() || "";
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `/api${endpoint}`, true);
        if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);

        xhr.upload.onprogress = evt => {
            if (evt.lengthComputable && typeof onProgress === "function") {
                onProgress(Math.round((evt.loaded / evt.total) * 100));
            }
        };

        xhr.onload = () => {
            let parsed = {};
            try {
                parsed = JSON.parse(xhr.responseText || "{}");
            } catch {
                parsed = {};
            }
            if (xhr.status >= 200 && xhr.status < 300) {
                resolve(parsed);
            } else {
                reject(new Error(parsed.message || `Upload failed (${xhr.status})`));
            }
        };

        xhr.onerror = () => reject(new Error("Network error while uploading file."));

        const form = new FormData();
        form.append("file", file);
        xhr.send(form);
    });
}

function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const opts = { redirectOnAuth: "/login?role=instructor" };

const api = {
    getCourses: async () => {
        courses = await window.BX.api("GET", "/instructor/courses", undefined, opts);
        return courses;
    },
    getCourse: id => window.BX.api("GET", "/instructor/courses/" + encodeURIComponent(id), undefined, opts),
    getStudents: () => window.BX.api("GET", "/instructor/students", undefined, opts),
    getReviews: () => window.BX.api("GET", "/instructor/reviews", undefined, opts),
    getQuizzes: () => window.BX.api("GET", "/instructor/quizzes", undefined, opts),
    saveCourse: course => window.BX.api("POST", "/instructor/courses", course, opts),
    updateCourse: (id, course) =>
        window.BX.api("PUT", "/instructor/courses/" + encodeURIComponent(id), course, opts),
    deleteCourse: id =>
        window.BX.api("DELETE", "/instructor/courses/" + encodeURIComponent(id), undefined, opts),
    saveQuiz: quiz => window.BX.api("POST", "/instructor/quizzes", quiz, opts),
    updateQuiz: (id, quiz) =>
        window.BX.api("PUT", "/instructor/quizzes/" + encodeURIComponent(id), quiz, opts),
    deleteQuiz: id =>
        window.BX.api("DELETE", "/instructor/quizzes/" + encodeURIComponent(id), undefined, opts),
    getAnalytics: () => window.BX.api("GET", "/instructor/analytics", undefined, opts),
    saveProfile: data => window.BX.api("PUT", "/instructor/profile", data, opts),
    getSettings: () => window.BX.api("GET", "/instructor/settings", undefined, opts),
    saveSettings: data => window.BX.api("PUT", "/instructor/settings", data, opts),
    getCategories: () => window.BX.api("GET", "/categories", undefined, { skipAuth: true })
};

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function initials(name) {
    return String(name)
        .split(" ")
        .filter(Boolean)
        .map(part => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
}

function toast(message, error = false) {
    const container = $("#toast");
    if (!container) return;

    container.textContent = message;
    container.classList.toggle("error", error);
    container.classList.add("show");

    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => {
        container.classList.remove("show");
    }, 3200);
}

function ask(message) {
    return Promise.resolve(window.confirm(message));
}

function empty(title, description) {
    return `
        <div class="empty">
            <b>${escapeHTML(title)}</b>
            <p>${escapeHTML(description)}</p>
        </div>
    `;
}

function loading() {
    return `
        <div class="card">
            <div class="sk"></div>
            <div class="sk"></div>
            <div class="sk"></div>
        </div>
    `;
}

function stars(number) {
    const rating = Math.max(0, Math.min(5, Math.round(Number(number) || 0)));
    return `<span class="stars">${"★".repeat(rating)}${"☆".repeat(5 - rating)}</span>`;
}

function statusPill(status) {
    const labels = {
        published: "Published",
        draft: "Draft",
        pending: "Pending approval",
        rejected: "Rejected"
    };
    return `<span class="pill ${escapeHTML(status)}">${labels[status] || escapeHTML(status)}</span>`;
}

function courseThumb(courseOrTitle, maybeThumb) {
    const title = typeof courseOrTitle === "object" ? courseOrTitle.title : courseOrTitle;
    const thumb = typeof courseOrTitle === "object" ? courseOrTitle.thumbnail : maybeThumb;
    if (thumb) {
        return `<img class="th" src="${escapeHTML(thumb)}" alt="${escapeHTML(title)}" style="object-fit:cover;">`;
    }
    const letters = String(title)
        .split(" ")
        .map(word => word[0])
        .slice(0, 2)
        .join("");
    return `<div class="th" style="background:linear-gradient(135deg,#3368A0,#66A3BF)">${escapeHTML(letters || "C")}</div>`;
}

function updateNavigation(page) {
    $$(".sidebar .nav a").forEach(link => {
        link.classList.toggle("active", link.getAttribute("href") === `#${page}`);
        link.classList.toggle("on", link.getAttribute("href") === `#${page}`);
    });
}

function destroyCharts() {
    charts.forEach(chart => chart.destroy());
    charts = [];
}

function createChart(selector, config) {
    const canvas = $(selector);
    if (!canvas || typeof Chart === "undefined") return;

    const chart = new Chart(canvas, {
        ...config,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            ...config.options
        }
    });
    charts.push(chart);
}

function searchBar(placeholder, filterOptions = []) {
    return `
        <div class="bar">
            <input type="search" id="tableSearch" placeholder="${escapeHTML(placeholder)}">
            ${filterOptions.length ? `
                <select id="tableFilter">
                    <option value="">All</option>
                    ${filterOptions.map(option => `
                        <option value="${escapeHTML(option.value)}">${escapeHTML(option.label)}</option>
                    `).join("")}
                </select>
            ` : ""}
        </div>
        <div id="tableOutput"></div>
    `;
}

function setupTable(data, render, filterKey = null) {
    const searchInput = $("#tableSearch");
    const filterInput = $("#tableFilter");
    const output = $("#tableOutput");
    if (!output) return;

    function draw() {
        const search = searchInput ? searchInput.value.toLowerCase() : "";
        const filter = filterInput ? filterInput.value : "";

        const filtered = data.filter(item => {
            const matchesSearch = JSON.stringify(item).toLowerCase().includes(search);
            const matchesFilter = !filter || item[filterKey] === filter;
            return matchesSearch && matchesFilter;
        });

        output.innerHTML = filtered.length
            ? render(filtered)
            : empty("No results found", "Try another search or filter.");
    }

    if (searchInput) searchInput.addEventListener("input", draw);
    if (filterInput) filterInput.addEventListener("change", draw);
    draw();
}

/* =========================================
   5-STEP COURSE WIZARD HELPERS
========================================= */

function syncStep1FromDOM() {
    const titleEl = $("#wizTitle");
    if (!titleEl) return;
    wizardState.title = titleEl.value.trim();
    wizardState.description = ($("#wizDescription")?.value || "").trim();
    wizardState.cat = $("#wizCategory")?.value || wizardState.cat;
    wizardState.level = $("#wizLevel")?.value || wizardState.level;
    wizardState.price = Math.max(0, Number($("#wizPrice")?.value || 0));
}

function syncStep2FromDOM() {
    const modEls = $$(".wiz-module");
    if (!modEls.length) return;
    wizardState.modules = modEls.map((modEl, mIdx) => {
        const existingMod = wizardState.modules[mIdx] || {};
        const lessonEls = [...modEl.querySelectorAll(".wiz-lesson")];
        const lessons = lessonEls.map((lesEl, lIdx) => {
            const existingLes = existingMod.lessons?.[lIdx] || {};
            const resEls = [...lesEl.querySelectorAll(".wiz-resource")];
            const resources = resEls
                .map(rEl => ({
                    title: rEl.querySelector(".res-title")?.value.trim() || "",
                    url: rEl.querySelector(".res-url")?.value.trim() || ""
                }))
                .filter(r => r.title && r.url);

            return {
                id: existingLes.id || "",
                _key: existingLes._key || existingLes.id || nextTmpKey("l"),
                title: lesEl.querySelector(".les-title")?.value.trim() || "",
                contentType: lesEl.querySelector(".les-type")?.value === "recorded_video" ? "recorded_video" : "external_url",
                videoUrl: lesEl.querySelector(".les-video")?.value.trim() || "",
                videoFile: existingLes.videoFile || null,
                duration: lesEl.querySelector(".les-duration")?.value.trim() || "",
                description: lesEl.querySelector(".les-desc")?.value.trim() || "",
                resources
            };
        });
        return {
            id: existingMod.id || "",
            _key: existingMod._key || existingMod.id || nextTmpKey("m"),
            title: modEl.querySelector(".mod-title")?.value.trim() || `Module ${mIdx + 1}`,
            description: modEl.querySelector(".mod-desc")?.value.trim() || "",
            lessons
        };
    });
}

function syncStep4FromDOM() {
    const objEl = $("#wizObjectives");
    if (!objEl) return;
    wizardState.objectives = objEl.value;
    wizardState.requirements = $("#wizRequirements")?.value || "";
    wizardState.requireAllLessons = Boolean($("#wizRequireLessons")?.checked);
    wizardState.requireQuizPass = Boolean($("#wizRequireQuiz")?.checked);
}

function validateWizardStep(step) {
    if (step === 1) {
        syncStep1FromDOM();
        if (!wizardState.title || wizardState.title.length < 3) {
            toast("Course title must be at least 3 characters.", true);
            return false;
        }
        if (!wizardState.description) {
            toast("Course description is required.", true);
            return false;
        }
        return true;
    }
    if (step === 2) {
        syncStep2FromDOM();
        if (!wizardState.modules.length) {
            toast("Add at least one module.", true);
            return false;
        }
        for (let i = 0; i < wizardState.modules.length; i += 1) {
            const m = wizardState.modules[i];
            if (!m.title) {
                toast(`Module ${i + 1} needs a title.`, true);
                return false;
            }
            if (!m.lessons.length || m.lessons.some(l => !l.title)) {
                toast(`Every lesson in "${m.title}" needs a title.`, true);
                return false;
            }
        }
        return true;
    }
    if (step === 4) {
        syncStep4FromDOM();
        return true;
    }
    return true;
}

function openQuizPreviewModal(quiz) {
    const bg = document.createElement("div");
    bg.style.cssText =
        "position:fixed;inset:0;background:rgba(23,43,61,.55);z-index:250;display:grid;place-items:center;padding:16px";
    bg.innerHTML = `
        <div class="card" style="width:min(680px,100%);max-height:88vh;overflow-y:auto">
            <div class="card-head">
                <div>
                    <h3>Quiz Preview: ${escapeHTML(quiz.title)}</h3>
                    <p style="font-size:13px">Pass score: ${quiz.pass}% · ${quiz.questions.length} question(s)</p>
                </div>
                <button type="button" class="btn alt sm" id="closeQuizPrev">Close</button>
            </div>
            <div style="display:grid;gap:12px;margin-top:12px">
                ${quiz.questions.map((q, idx) => `
                    <div style="padding:12px;border-radius:12px;background:#f8fafb;border:1px solid var(--line)">
                        <b>${idx + 1}. ${escapeHTML(q.q)} (${q.m} marks)</b>
                        <ul style="padding-left:20px;margin-top:6px">
                            ${q.o.map((opt, oIdx) => `
                                <li style="${oIdx === q.a ? "color:#27845b;font-weight:700" : ""}">
                                    ${escapeHTML(opt)} ${oIdx === q.a ? "✓ (Correct)" : ""}
                                </li>
                            `).join("")}
                        </ul>
                    </div>
                `).join("")}
            </div>
        </div>
    `;
    bg.querySelector("#closeQuizPrev").onclick = () => bg.remove();
    bg.addEventListener("click", e => {
        if (e.target === bg) bg.remove();
    });
    document.body.appendChild(bg);
}

function renderCourseWizard() {
    const steps = [
        [1, "1. Basic Info"],
        [2, "2. Curriculum"],
        [3, "3. Quizzes"],
        [4, "4. Requirements"],
        [5, "5. Preview & Publish"]
    ];

    const stepHeader = `
        <div class="card" style="padding:18px 22px">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
                <div>
                    <h3 style="margin-bottom:2px">${wizardState.id ? "Edit Course" : "Create New Course"}</h3>
                    <small style="color:var(--muted)">Complete each step in order. Drafts can be saved anytime.</small>
                </div>
                ${wizardState.id ? `<a href="#manage" class="btn alt sm">Cancel Edit</a>` : ""}
            </div>
            ${wizardState.rejectionReason ? `
                <div style="padding:12px 14px;border-radius:12px;background:#fff0ee;color:#c34d42;margin-bottom:14px">
                    <b>Previous Rejection Reason:</b> ${escapeHTML(wizardState.rejectionReason)}
                </div>
            ` : ""}
            <div style="display:flex;gap:8px;flex-wrap:wrap">
                ${steps.map(([num, label]) => `
                    <button type="button"
                        class="btn sm ${wizardStep === num ? "" : "alt"}"
                        data-wiz-goto="${num}"
                        style="${wizardStep === num ? "" : "opacity:0.85"}">
                        ${label}
                    </button>
                `).join("")}
            </div>
        </div>
    `;

    let bodyHtml = "";

    if (wizardStep === 1) {
        bodyHtml = `
            <div class="card">
                <h3>Step 1: Basic Course Information</h3>
                <label for="wizTitle">Course Title *</label>
                <input id="wizTitle" type="text" placeholder="e.g. Full-Stack TypeScript & React" value="${escapeHTML(wizardState.title)}" required>

                <label for="wizDescription">Course Description *</label>
                <textarea id="wizDescription" rows="4" placeholder="Explain what students will build and learn" required>${escapeHTML(wizardState.description)}</textarea>

                <div class="row">
                    <div>
                        <label for="wizCategory">Category</label>
                        <select id="wizCategory">
                            ${categories.map(c => `
                                <option value="${escapeHTML(c)}" ${wizardState.cat === c ? "selected" : ""}>${escapeHTML(c)}</option>
                            `).join("")}
                        </select>
                    </div>
                    <div>
                        <label for="wizLevel">Difficulty Level</label>
                        <select id="wizLevel">
                            ${levels.map(l => `
                                <option value="${l}" ${wizardState.level === l ? "selected" : ""}>${l}</option>
                            `).join("")}
                        </select>
                    </div>
                </div>

                <div class="row">
                    <div>
                        <label for="wizPrice">Price (USD — set 0 for Free)</label>
                        <input id="wizPrice" type="number" min="0" step="1" value="${wizardState.price}">
                    </div>
                    <div>
                        <label for="wizThumbnail">Course Thumbnail (JPG/JPEG/PNG/WebP, max 5 MB)</label>
                        <input id="wizThumbnail" type="file" accept="image/png,image/jpeg,image/webp">
                        <div id="wizThumbProgress" style="font-size:12px;color:var(--primary);margin-top:4px;display:none">Uploading...</div>
                    </div>
                </div>

                <div style="display:flex;align-items:center;gap:14px;margin-top:12px;flex-wrap:wrap">
                    <img id="wizThumbPreview" src="${escapeHTML(wizardState.thumbnail)}" ${wizardState.thumbnail ? "" : "hidden"} alt="Thumbnail preview" style="max-width:240px;max-height:145px;object-fit:cover;border-radius:12px;border:1px solid var(--line)">
                    ${wizardState.thumbnail ? `<button type="button" class="btn del sm" id="wizRemoveThumb">Remove Thumbnail</button>` : ""}
                </div>

                <div class="form-actions" style="margin-top:18px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
                    <button type="button" class="btn alt" data-wiz-save="draft">Save Draft</button>
                    <button type="button" class="btn" data-wiz-next="2">Next: Curriculum →</button>
                </div>
            </div>
        `;
    } else if (wizardStep === 2) {
        ensureWizardKeys();
        bodyHtml = `
            <div class="card">
                <div class="card-head">
                    <div>
                        <h3>Step 2A: Video Lessons (Course Curriculum)</h3>
                        <p style="font-size:13px">Organize modules and add video lessons by uploading recorded videos or providing a video URL. Use Section 2B below for PDF Study Materials.</p>
                    </div>
                    <button type="button" class="btn alt sm" id="wizAddModule">+ Add Module</button>
                </div>

                <div style="display:grid;gap:16px;margin-top:14px">
                    ${wizardState.modules.map((mod, mIdx) => `
                        <div class="item wiz-module" style="border:1px solid var(--line);border-radius:14px;padding:16px;background:#fafbfd;display:block">
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
                                <b>Module ${mIdx + 1}</b>
                                <div style="display:flex;gap:6px">
                                    <button type="button" class="btn alt sm" data-mod-up="${mIdx}" ${mIdx === 0 ? "disabled" : ""}>↑</button>
                                    <button type="button" class="btn alt sm" data-mod-down="${mIdx}" ${mIdx === wizardState.modules.length - 1 ? "disabled" : ""}>↓</button>
                                    <button type="button" class="btn del sm" data-mod-del="${mIdx}">Remove Module</button>
                                </div>
                            </div>

                            <label>Module Title *</label>
                            <input class="mod-title" value="${escapeHTML(mod.title)}" placeholder="Module title">

                            <label>Module Summary (optional)</label>
                            <input class="mod-desc" value="${escapeHTML(mod.description || "")}" placeholder="Brief summary of this module">

                            <div style="margin-top:12px;display:grid;gap:10px">
                                ${mod.lessons.map((les, lIdx) => {
                                    const method = les.contentType === "recorded_video" ? "recorded_video" : "external_url";
                                    const previewHtml = buildWizardVideoPreviewHtml(les);
                                    return `
                                    <div class="wiz-lesson" style="padding:12px;border-radius:12px;background:#fff;border:1px solid var(--line)">
                                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px">
                                            <small style="font-weight:700;color:var(--primary)">Video Lesson ${lIdx + 1}</small>
                                            <div style="display:flex;gap:6px">
                                                <button type="button" class="btn alt sm" data-les-up="${mIdx}:${lIdx}" ${lIdx === 0 ? "disabled" : ""}>↑</button>
                                                <button type="button" class="btn alt sm" data-les-down="${mIdx}:${lIdx}" ${lIdx === mod.lessons.length - 1 ? "disabled" : ""}>↓</button>
                                                <button type="button" class="btn del sm" data-les-del="${mIdx}:${lIdx}">Remove</button>
                                            </div>
                                        </div>

                                        <div class="row">
                                            <div>
                                                <label>Video Title *</label>
                                                <input class="les-title" value="${escapeHTML(les.title)}" placeholder="e.g. Introduction & Setup">
                                            </div>
                                            <div>
                                                <label>Video Source Method</label>
                                                <select class="les-type" data-les-type="${mIdx}:${lIdx}">
                                                    <option value="recorded_video" ${method === "recorded_video" ? "selected" : ""}>Upload Video from Computer (MP4/WebM/MOV)</option>
                                                    <option value="external_url" ${method === "external_url" ? "selected" : ""}>Provide Video URL</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label>Duration (optional)</label>
                                                <input class="les-duration" value="${escapeHTML(les.duration || "")}" placeholder="e.g. 12 min">
                                            </div>
                                        </div>

                                        ${method === "recorded_video" ? `
                                            <div style="margin:8px 0;padding:10px 12px;border-radius:10px;background:#f4f8fc;border:1px dashed var(--primary)">
                                                <label>${les.videoFile?.fileName ? "Replace Recorded Video" : "Upload Recorded Video"} (MP4 / WebM / MOV, max 200 MB)</label>
                                                <input type="file" class="les-video-file" data-les-video-upload="${mIdx}:${lIdx}" accept="video/mp4,video/webm,video/quicktime">
                                                <div class="les-upload-status" data-les-upload-status="${mIdx}:${lIdx}" style="font-size:12px;color:var(--primary);margin-top:4px"></div>
                                                ${les.videoFile?.fileName ? `
                                                    <div style="margin-top:6px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px">
                                                        <span><strong>Video Uploaded:</strong> ${escapeHTML(les.videoFile.originalName || les.videoFile.fileName)} (${formatBytes(les.videoFile.size)})</span>
                                                        <button type="button" class="btn del sm" data-les-video-clear="${mIdx}:${lIdx}">Remove Video</button>
                                                    </div>
                                                ` : ""}
                                                ${previewHtml}
                                            </div>
                                        ` : `
                                            <div>
                                                <label>Video URL (YouTube, Vimeo, or direct MP4 link)</label>
                                                <input class="les-video" type="url" data-les-url-preview="${mIdx}:${lIdx}" value="${escapeHTML(les.videoUrl || "")}" placeholder="https://...">
                                                ${previewHtml}
                                            </div>
                                        `}

                                        <label>Video Description</label>
                                        <textarea class="les-desc" rows="2" placeholder="What students will learn in this video lesson">${escapeHTML(les.description || "")}</textarea>

                                        <div style="margin-top:8px">
                                            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                                                <small style="font-weight:600">External Links / References (optional)</small>
                                                <button type="button" class="btn alt sm" data-res-add="${mIdx}:${lIdx}">+ Add Link</button>
                                            </div>
                                            ${(les.resources || []).map((r, rIdx) => `
                                                <div class="wiz-resource" style="display:flex;gap:8px;margin-bottom:6px;flex-wrap:wrap">
                                                    <input class="res-title" style="flex:1 1 160px" value="${escapeHTML(r.title)}" placeholder="Link title">
                                                    <input class="res-url" style="flex:2 1 220px" value="${escapeHTML(r.url)}" placeholder="https://...">
                                                    <button type="button" class="btn del sm" data-res-del="${mIdx}:${lIdx}:${rIdx}">×</button>
                                                </div>
                                            `).join("")}
                                        </div>
                                    </div>
                                `;
                                }).join("")}
                            </div>

                            <button type="button" class="btn alt sm" style="margin-top:10px" data-les-add="${mIdx}">
                                + Add Video Lesson to Module ${mIdx + 1}
                            </button>
                        </div>
                    `).join("")}
                </div>

                <div style="margin-top:24px;padding:18px;border:1px solid #bfdbfe;border-radius:14px;background:#f8fbff">
                    <div class="card-head" style="margin-bottom:10px">
                        <div>
                            <h4>Step 2B: Study Materials / Video Notes (PDFs)</h4>
                            <p style="font-size:13px">Supplementary PDF notes to help students understand the video lessons. Study materials are supporting resources, not video lessons.</p>
                        </div>
                    </div>

                    <div class="row">
                        <div>
                            <label for="wizNoteTitle">PDF Note Title *</label>
                            <input id="wizNoteTitle" placeholder="e.g. Lesson 1 Lecture Slides &amp; Formulas">
                        </div>
                        <div>
                            <label for="wizNoteScope">Associate With Video Lesson / Module / Course</label>
                            <select id="wizNoteScope">
                                <option value="course">Whole Course</option>
                                ${wizardState.modules.map((m, idx) => `<option value="module:${escapeHTML(m._key)}">Module ${idx + 1}: ${escapeHTML(m.title)}</option>`).join("")}
                                ${wizardState.modules.flatMap((m, mIdx) => (m.lessons || []).map((l, lIdx) => `<option value="lesson:${escapeHTML(m._key)}:${escapeHTML(l._key)}">Video Lesson ${mIdx + 1}.${lIdx + 1}: ${escapeHTML(l.title || "Untitled Video")}</option>`)).join("")}
                            </select>
                        </div>
                    </div>
                    <label for="wizNoteDesc">Short Description (optional)</label>
                    <input id="wizNoteDesc" placeholder="Brief overview of what these study notes cover">

                    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:10px">
                        <input id="wizNoteFile" type="file" accept="application/pdf" style="flex:1 1 240px">
                        <button type="button" class="btn sm" id="wizUploadNoteBtn">Upload PDF Study Material</button>
                    </div>
                    <div id="wizNoteProgress" style="font-size:12px;color:var(--primary);margin-top:6px;display:none"></div>

                    ${(wizardState.notes || []).length ? `
                        <div style="display:grid;gap:10px;margin-top:14px">
                            ${wizardState.notes.map((n, nIdx) => {
                                const previewUrl = `${n.url}${n.url.includes("?") ? "&" : "?"}token=${encodeURIComponent(window.BX?.auth?.getToken() || "")}`;
                                return `
                                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:12px;border-radius:10px;background:#fff;border:1px solid var(--line)">
                                    <div>
                                        <b>${escapeHTML(n.title)}</b>
                                        <p style="font-size:12px;margin:2px 0;color:var(--muted)">
                                            ${escapeHTML(n.originalName || n.fileName)} · ${formatBytes(n.size)} · Linked to: <strong>${escapeHTML(describeNoteAssociation(n))}</strong>
                                        </p>
                                        ${n.description ? `<p style="font-size:12px;margin:0">${escapeHTML(n.description)}</p>` : ""}
                                    </div>
                                    <div style="display:flex;gap:8px;align-items:center">
                                        <a href="${escapeHTML(previewUrl)}" target="_blank" rel="noopener noreferrer" class="btn alt sm">Preview PDF</a>
                                        <label class="btn alt sm" style="margin:0;cursor:pointer">
                                            Replace
                                            <input type="file" accept="application/pdf" data-note-replace="${nIdx}" style="display:none">
                                        </label>
                                        <button type="button" class="btn del sm" data-note-del="${nIdx}">Delete</button>
                                    </div>
                                </div>
                            `;
                            }).join("")}
                        </div>
                    ` : ""}
                </div>

                <div class="form-actions" style="margin-top:18px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
                    <button type="button" class="btn alt" data-wiz-prev="1">← Previous</button>
                    <div style="display:flex;gap:10px">
                        <button type="button" class="btn alt" data-wiz-save="draft">Save Draft</button>
                        <button type="button" class="btn" data-wiz-next="3">Next: Quizzes →</button>
                    </div>
                </div>
            </div>
        `;
    } else if (wizardStep === 3) {
        const modOptions = wizardState.modules.map((m, idx) => ({
            value: `mod:${idx}`,
            label: `Module ${idx + 1}: ${m.title}`
        }));

        bodyHtml = `
            <div class="card">
                <div class="card-head">
                    <div>
                        <h3>Step 3: Quiz Creation</h3>
                        <p style="font-size:13px">Add optional or required quizzes linked to your curriculum modules or lessons.</p>
                    </div>
                </div>

                ${wizardState.quizzes.length ? `
                    <div style="display:grid;gap:12px;margin:14px 0">
                        ${wizardState.quizzes.map((qz, qIdx) => `
                            <div class="quiz-item" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:14px;border:1px solid var(--line);border-radius:12px">
                                <div>
                                    <b>${escapeHTML(qz.title)}</b>
                                    <p style="font-size:13px">
                                        ${qz.questions.length} question(s) · Pass ${qz.pass}% ·
                                        ${qz.moduleIndex >= 0 ? `Module ${qz.moduleIndex + 1}` : "Whole Course"}
                                    </p>
                                </div>
                                <div style="display:flex;gap:8px">
                                    <button type="button" class="btn alt sm" data-wiz-quiz-preview="${qIdx}">Preview</button>
                                    <button type="button" class="btn del sm" data-wiz-quiz-del="${qIdx}">Delete</button>
                                </div>
                            </div>
                        `).join("")}
                    </div>
                ` : ""}

                <div style="margin-top:14px;padding:16px;border:1px solid var(--line);border-radius:14px;background:#fafbfd">
                    <h4 style="margin-bottom:10px">Add a Quiz to This Course</h4>
                    <div class="row">
                        <div>
                            <label for="wizQuizTitle">Quiz Title</label>
                            <input id="wizQuizTitle" placeholder="e.g. Module 1 Assessment">
                        </div>
                        <div>
                            <label for="wizQuizModule">Associate With Module</label>
                            <select id="wizQuizModule">
                                <option value="-1">Whole Course</option>
                                ${modOptions.map((o, idx) => `<option value="${idx}">${escapeHTML(o.label)}</option>`).join("")}
                            </select>
                        </div>
                    </div>

                    <div class="row">
                        <div>
                            <label for="wizQuizPass">Passing Score (%)</label>
                            <input id="wizQuizPass" type="number" min="1" max="100" value="60">
                        </div>
                        <div>
                            <label for="wizQuizMaxAttempts">Max Attempts (0 = unlimited)</label>
                            <input id="wizQuizMaxAttempts" type="number" min="0" value="0">
                        </div>
                    </div>

                    <label class="setting-option" style="margin:8px 0">
                        <input type="checkbox" id="wizQuizRetakes" checked>
                        Allow students to retake this quiz
                    </label>

                    <div id="wizQuestionContainer"></div>

                    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">
                        <button type="button" class="btn alt sm" id="wizAddQuestion">+ Add Question</button>
                        <button type="button" class="btn sm" id="wizAttachQuiz">Attach Quiz to Course</button>
                    </div>
                </div>

                <div class="form-actions" style="margin-top:18px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
                    <button type="button" class="btn alt" data-wiz-prev="2">← Previous</button>
                    <div style="display:flex;gap:10px">
                        <button type="button" class="btn alt" data-wiz-save="draft">Save Draft</button>
                        <button type="button" class="btn" data-wiz-next="4">Next: Requirements →</button>
                    </div>
                </div>
            </div>
        `;
    } else if (wizardStep === 4) {
        bodyHtml = `
            <div class="card">
                <h3>Step 4: Course Requirements &amp; Completion Rules</h3>

                <label for="wizObjectives">Learning Objectives (one per line)</label>
                <textarea id="wizObjectives" rows="4" placeholder="Build responsive web apps&#10;Understand state management">${escapeHTML(wizardState.objectives)}</textarea>

                <label for="wizRequirements">Prerequisites / Student Requirements (one per line)</label>
                <textarea id="wizRequirements" rows="4" placeholder="Basic HTML &amp; CSS knowledge">${escapeHTML(wizardState.requirements)}</textarea>

                <div style="margin-top:14px;padding:14px;border:1px solid var(--line);border-radius:12px">
                    <h4 style="margin-bottom:8px">Certificate Eligibility Rules</h4>
                    <label class="setting-option">
                        <input type="checkbox" id="wizRequireLessons" ${wizardState.requireAllLessons ? "checked" : ""}>
                        Students must complete all curriculum lessons
                    </label>
                    <label class="setting-option">
                        <input type="checkbox" id="wizRequireQuiz" ${wizardState.requireQuizPass ? "checked" : ""}>
                        Students must pass all course quizzes to earn a certificate
                    </label>
                </div>

                <div class="form-actions" style="margin-top:18px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
                    <button type="button" class="btn alt" data-wiz-prev="3">← Previous</button>
                    <div style="display:flex;gap:10px">
                        <button type="button" class="btn alt" data-wiz-save="draft">Save Draft</button>
                        <button type="button" class="btn" data-wiz-next="5">Next: Preview &amp; Publish →</button>
                    </div>
                </div>
            </div>
        `;
    } else {
        const totalLessons = wizardState.modules.reduce((s, m) => s + m.lessons.length, 0);
        bodyHtml = `
            <div class="card">
                <h3>Step 5: Preview &amp; Publish</h3>
                <p style="margin-bottom:16px">Review your course details before saving as a draft or submitting for approval.</p>

                <div style="display:grid;gap:14px">
                    <div style="padding:14px;border-radius:12px;background:#f8fafb;border:1px solid var(--line)">
                        <h4>${escapeHTML(wizardState.title || "Untitled Course")}</h4>
                        <p style="font-size:13px;margin:4px 0">${escapeHTML(wizardState.cat)} · ${escapeHTML(wizardState.level)} · ${wizardState.price > 0 ? `$${wizardState.price}` : "Free"}</p>
                        <p style="margin-top:8px">${escapeHTML(wizardState.description)}</p>
                    </div>

                    <div style="padding:14px;border-radius:12px;background:#f8fafb;border:1px solid var(--line)">
                        <h4>Video Lessons (${wizardState.modules.length} modules, ${totalLessons} video lessons) &amp; ${(wizardState.notes || []).length} Study Material PDFs</h4>
                        ${wizardState.modules.map((m, i) => `
                            <div style="margin-top:8px">
                                <b>Module ${i + 1}: ${escapeHTML(m.title)}</b>
                                <ul style="padding-left:20px;font-size:13px;color:var(--muted)">
                                    ${m.lessons.map(l => `<li>${escapeHTML(l.title)} ${l.videoFile?.fileName ? "(Recorded Video Upload)" : l.videoUrl ? "(Video URL)" : "(No video attached)"}</li>`).join("")}
                                </ul>
                            </div>
                        `).join("")}
                        ${(wizardState.notes || []).length ? `
                            <div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)">
                                <b>Study Materials / Video Notes</b>
                                <ul style="padding-left:20px;font-size:13px;color:var(--muted)">
                                    ${wizardState.notes.map(n => `<li>${escapeHTML(n.title)} — ${escapeHTML(describeNoteAssociation(n))}</li>`).join("")}
                                </ul>
                            </div>
                        ` : ""}
                    </div>

                    <div style="padding:14px;border-radius:12px;background:#f8fafb;border:1px solid var(--line)">
                        <h4>Quizzes (${wizardState.quizzes.length})</h4>
                        ${wizardState.quizzes.length ? wizardState.quizzes.map(qz => `
                            <p style="font-size:13px">• <b>${escapeHTML(qz.title)}</b> — ${qz.questions.length} question(s), pass ${qz.pass}%</p>
                        `).join("") : `<p style="font-size:13px">No quizzes attached.</p>`}
                    </div>

                    <div style="padding:14px;border-radius:12px;background:#f8fafb;border:1px solid var(--line)">
                        <h4>Completion Rules</h4>
                        <p style="font-size:13px">• All lessons required: <b>${wizardState.requireAllLessons ? "Yes" : "No"}</b></p>
                        <p style="font-size:13px">• Quiz pass required for certificate: <b>${wizardState.requireQuizPass ? "Yes" : "No"}</b></p>
                    </div>
                </div>

                <div class="form-actions" style="margin-top:18px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
                    <button type="button" class="btn alt" data-wiz-prev="4">← Previous</button>
                    <div style="display:flex;gap:10px;flex-wrap:wrap">
                        <button type="button" class="btn alt" data-wiz-save="draft">Save as Draft</button>
                        <button type="button" class="btn" data-wiz-save="pending">Submit for Approval</button>
                    </div>
                </div>
            </div>
        `;
    }

    $("#app").innerHTML = stepHeader + bodyHtml;

    if (wizardStep === 1) {
        $("#wizThumbnail")?.addEventListener("change", async event => {
            const file = event.target.files[0];
            if (!file) return;
            if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
                toast("Please select a JPG, JPEG, PNG, or WebP image.", true);
                return;
            }
            if (file.size > 5 * 1024 * 1024) {
                toast("Thumbnail must be under 5 MB.", true);
                return;
            }
            const statusEl = $("#wizThumbProgress");
            try {
                if (statusEl) {
                    statusEl.style.display = "block";
                    statusEl.textContent = "Uploading thumbnail... 0%";
                }
                const meta = await uploadMediaWithProgress("/instructor/media/thumbnail", file, pct => {
                    if (statusEl) statusEl.textContent = `Uploading thumbnail... ${pct}%`;
                });
                wizardState.thumbnail = meta.url;
                toast("Thumbnail uploaded.");
                renderCourseWizard();
            } catch (err) {
                if (statusEl) statusEl.style.display = "none";
                toast(err.message || "Thumbnail upload failed.", true);
            }
        });
        $("#wizRemoveThumb")?.addEventListener("click", () => {
            syncStep1FromDOM();
            wizardState.thumbnail = "";
            renderCourseWizard();
        });
    }

    if (wizardStep === 2) {
        $("#wizAddModule")?.addEventListener("click", () => {
            syncStep2FromDOM();
            wizardState.modules.push({
                id: "",
                _key: nextTmpKey("m"),
                title: `Module ${wizardState.modules.length + 1}`,
                description: "",
                lessons: [{ id: "", _key: nextTmpKey("l"), title: "", contentType: "recorded_video", videoUrl: "", videoFile: null, duration: "", description: "", resources: [] }]
            });
            renderCourseWizard();
        });

        $$(".les-type").forEach(sel => {
            sel.addEventListener("change", () => {
                syncStep2FromDOM();
                const [mIdx, lIdx] = sel.dataset.lesType.split(":").map(Number);
                wizardState.modules[mIdx].lessons[lIdx].contentType = sel.value === "recorded_video" ? "recorded_video" : "external_url";
                renderCourseWizard();
            });
        });

        $$("[data-les-url-preview]").forEach(input => {
            input.addEventListener("change", () => {
                syncStep2FromDOM();
                renderCourseWizard();
            });
        });

        $$("[data-les-video-upload]").forEach(input => {
            input.addEventListener("change", async () => {
                const file = input.files?.[0];
                if (!file) return;
                if (file.size > 200 * 1024 * 1024) {
                    toast("Recorded video must be under 200 MB.", true);
                    return;
                }
                syncStep2FromDOM();
                const [mIdx, lIdx] = input.dataset.lesVideoUpload.split(":").map(Number);
                const statusEl = $(`[data-les-upload-status="${mIdx}:${lIdx}"]`);
                try {
                    if (statusEl) statusEl.textContent = "Uploading video... 0%";
                    const meta = await uploadMediaWithProgress("/instructor/media/video", file, pct => {
                        if (statusEl) statusEl.textContent = `Uploading video... ${pct}%`;
                    });
                    wizardState.modules[mIdx].lessons[lIdx].videoFile = meta;
                    wizardState.modules[mIdx].lessons[lIdx].contentType = "recorded_video";
                    toast("Video uploaded successfully.");
                    renderCourseWizard();
                } catch (err) {
                    if (statusEl) statusEl.textContent = "";
                    toast(err.message || "Video upload failed.", true);
                }
            });
        });

        $("#wizUploadNoteBtn")?.addEventListener("click", async () => {
            syncStep2FromDOM();
            ensureWizardKeys();
            const title = ($("#wizNoteTitle")?.value || "").trim();
            const description = ($("#wizNoteDesc")?.value || "").trim();
            const scopeVal = $("#wizNoteScope")?.value || "course";
            const file = $("#wizNoteFile")?.files?.[0];
            if (!title) {
                toast("Enter a title for the PDF study material.", true);
                return;
            }
            if (!file) {
                toast("Select a PDF file first.", true);
                return;
            }
            if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
                toast("Only PDF files are allowed.", true);
                return;
            }
            if (file.size > 20 * 1024 * 1024) {
                toast("PDF must be under 20 MB.", true);
                return;
            }
            let scope = "course";
            let moduleId = "";
            let lessonId = "";
            let _targetModKey = "";
            let _targetKey = "";
            if (scopeVal.startsWith("module:")) {
                scope = "module";
                const targetModKey = scopeVal.slice("module:".length);
                const mod = wizardState.modules.find(m => m._key === targetModKey);
                _targetModKey = mod?._key || "";
                moduleId = mod?.id || "";
            } else if (scopeVal.startsWith("lesson:")) {
                scope = "lesson";
                const [, targetModKey, targetLesKey] = scopeVal.split(":");
                const mod = wizardState.modules.find(m => m._key === targetModKey);
                const les = mod?.lessons?.find(l => l._key === targetLesKey);
                _targetModKey = mod?._key || "";
                _targetKey = les?._key || "";
                moduleId = mod?.id || "";
                lessonId = les?.id || "";
            }
            const prog = $("#wizNoteProgress");
            try {
                if (prog) {
                    prog.style.display = "block";
                    prog.textContent = "Uploading PDF... 0%";
                }
                const meta = await uploadMediaWithProgress("/instructor/media/pdf", file, pct => {
                    if (prog) prog.textContent = `Uploading PDF... ${pct}%`;
                });
                wizardState.notes = wizardState.notes || [];
                wizardState.notes.push({
                    title,
                    description,
                    scope,
                    moduleId,
                    lessonId,
                    _targetModKey,
                    _targetKey,
                    fileName: meta.fileName,
                    originalName: meta.originalName,
                    mimeType: meta.mimeType,
                    size: meta.size,
                    url: meta.url
                });
                toast("PDF study material added.");
                renderCourseWizard();
            } catch (err) {
                if (prog) prog.style.display = "none";
                toast(err.message || "PDF upload failed.", true);
            }
        });

        $$("[data-note-replace]").forEach(input => {
            input.addEventListener("change", async () => {
                const file = input.files?.[0];
                if (!file) return;
                syncStep2FromDOM();
                const nIdx = Number(input.dataset.noteReplace);
                const prog = $("#wizNoteProgress");
                try {
                    if (prog) {
                        prog.style.display = "block";
                        prog.textContent = "Replacing PDF... 0%";
                    }
                    const meta = await uploadMediaWithProgress("/instructor/media/pdf", file, pct => {
                        if (prog) prog.textContent = `Replacing PDF... ${pct}%`;
                    });
                    wizardState.notes[nIdx] = {
                        ...wizardState.notes[nIdx],
                        fileName: meta.fileName,
                        originalName: meta.originalName,
                        mimeType: meta.mimeType,
                        size: meta.size,
                        url: meta.url
                    };
                    toast("PDF study material replaced.");
                    renderCourseWizard();
                } catch (err) {
                    if (prog) prog.style.display = "none";
                    toast(err.message || "Replace failed.", true);
                }
            });
        });
    }

    if (wizardStep === 3) {
        addWizardQuestionRow();
        $("#wizAddQuestion")?.addEventListener("click", addWizardQuestionRow);
        $("#wizAttachQuiz")?.addEventListener("click", () => {
            const title = ($("#wizQuizTitle")?.value || "").trim();
            const moduleIndex = Number($("#wizQuizModule")?.value ?? -1);
            const pass = Number($("#wizQuizPass")?.value || 60);
            const maxAttempts = Math.max(0, Number($("#wizQuizMaxAttempts")?.value || 0));
            const allowRetakes = Boolean($("#wizQuizRetakes")?.checked);

            if (!title || title.length < 2) {
                toast("Enter a quiz title.", true);
                return;
            }
            if (pass < 1 || pass > 100) {
                toast("Passing score must be between 1 and 100.", true);
                return;
            }

            const qRows = [...$$("#wizQuestionContainer .wiz-q-row")];
            const questions = [];
            for (const row of qRows) {
                const qText = row.querySelector(".wq-text")?.value.trim() || "";
                const optsArr = [...row.querySelectorAll(".wq-opt")].map(o => o.value.trim());
                const ans = Number(row.querySelector(".wq-ans")?.value ?? 0);
                const marks = Math.max(1, Number(row.querySelector(".wq-marks")?.value || 5));
                if (!qText && optsArr.every(o => !o)) continue;
                if (!qText || optsArr.some(o => !o)) {
                    toast("Each question must have text and all 4 options filled.", true);
                    return;
                }
                questions.push({ q: qText, o: optsArr, a: ans, m: marks });
            }
            if (!questions.length) {
                toast("Add at least one complete question.", true);
                return;
            }

            wizardState.quizzes.push({
                title,
                moduleIndex,
                moduleId: moduleIndex >= 0 ? wizardState.modules[moduleIndex]?.id || "" : "",
                pass,
                allowRetakes,
                maxAttempts,
                questions
            });
            toast("Quiz attached to course.");
            renderCourseWizard();
        });
    }
}

function addWizardQuestionRow() {
    const container = $("#wizQuestionContainer");
    if (!container) return;
    const div = document.createElement("div");
    div.className = "wiz-q-row";
    div.style.cssText = "padding:12px;border-radius:12px;background:#fff;border:1px solid var(--line);margin-top:10px";
    div.innerHTML = `
        <label>Question</label>
        <input class="wq-text" placeholder="Enter question">
        <div class="row">
            ${[1, 2, 3, 4].map(n => `<input class="wq-opt" placeholder="Option ${n}">`).join("")}
        </div>
        <div class="row">
            <div>
                <label>Correct Answer</label>
                <select class="wq-ans">
                    ${[1, 2, 3, 4].map((n, idx) => `<option value="${idx}">Option ${n}</option>`).join("")}
                </select>
            </div>
            <div>
                <label>Marks</label>
                <input class="wq-marks" type="number" min="1" value="5">
            </div>
        </div>
        <button type="button" class="btn del sm wq-remove" style="margin-top:6px">Remove Question</button>
    `;
    div.querySelector(".wq-remove").onclick = () => div.remove();
    container.appendChild(div);
}

async function submitWizardCourse(status) {
    if (wizardStep === 1) syncStep1FromDOM();
    if (wizardStep === 2) syncStep2FromDOM();
    if (wizardStep === 4) syncStep4FromDOM();

    if (!wizardState.title || wizardState.title.length < 3) {
        toast("Course title must be at least 3 characters.", true);
        wizardStep = 1;
        renderCourseWizard();
        return;
    }
    if (!wizardState.description) {
        toast("Course description is required.", true);
        wizardStep = 1;
        renderCourseWizard();
        return;
    }

    const cleanedSourceModules = wizardState.modules
        .filter(m => m.title.trim())
        .map(m => ({
            ...m,
            lessons: m.lessons.filter(l => l.title.trim())
        }));

    const cleanedModules = cleanedSourceModules.map((m, mIdx) => ({
        ...(m.id ? { id: m.id } : {}),
        title: m.title.trim(),
        description: m.description || "",
        order: mIdx,
        lessons: m.lessons.map(l => ({
            ...(l.id ? { id: l.id } : {}),
            title: l.title.trim(),
            contentType: l.videoFile?.fileName ? "recorded_video" : "external_url",
            videoUrl: l.videoUrl || "",
            ...(l.videoFile ? { videoFile: l.videoFile } : {}),
            duration: l.duration || "",
            description: l.description || "",
            resources: l.resources || []
        }))
    }));

    const cleanedNotes = (wizardState.notes || []).map(note => {
        let moduleIndex = -1;
        let lessonIndex = -1;
        let resolvedModuleId = note.moduleId || "";
        let resolvedLessonId = note.lessonId || "";

        if (note.scope === "lesson") {
            cleanedSourceModules.forEach((mod, mIdx) => {
                const lIdx = mod.lessons.findIndex(
                    l => (note.lessonId && l.id === note.lessonId) || (note._targetKey && l._key === note._targetKey)
                );
                if (lIdx >= 0) {
                    moduleIndex = mIdx;
                    lessonIndex = lIdx;
                    resolvedModuleId = mod.id || "";
                    resolvedLessonId = mod.lessons[lIdx].id || "";
                }
            });
        } else if (note.scope === "module") {
            const mIdx = cleanedSourceModules.findIndex(
                m => (note.moduleId && m.id === note.moduleId) || (note._targetModKey && m._key === note._targetModKey)
            );
            if (mIdx >= 0) {
                moduleIndex = mIdx;
                resolvedModuleId = cleanedSourceModules[mIdx].id || "";
            }
        }

        return {
            ...(note.id ? { id: note.id } : {}),
            title: note.title,
            description: note.description || "",
            scope: note.scope || "course",
            moduleId: resolvedModuleId,
            lessonId: resolvedLessonId,
            ...(moduleIndex >= 0 ? { moduleIndex } : {}),
            ...(lessonIndex >= 0 ? { lessonIndex } : {}),
            fileName: note.fileName,
            originalName: note.originalName || note.fileName,
            mimeType: note.mimeType || "application/pdf",
            size: note.size || 0,
            url: note.url
        };
    });

    if (status === "pending") {
        const lessonCount = cleanedModules.reduce((s, m) => s + m.lessons.length, 0);
        if (lessonCount === 0) {
            toast("Add at least one module and video lesson before submitting for approval.", true);
            wizardStep = 2;
            renderCourseWizard();
            return;
        }
    }

    const payload = {
        title: wizardState.title,
        description: wizardState.description,
        cat: wizardState.cat,
        level: wizardState.level,
        price: Number(wizardState.price) || 0,
        thumbnail: wizardState.thumbnail || "",
        objectives: wizardState.objectives
            .split("\n")
            .map(s => s.trim())
            .filter(Boolean),
        requirements: wizardState.requirements
            .split("\n")
            .map(s => s.trim())
            .filter(Boolean),
        modules: cleanedModules,
        notes: cleanedNotes,
        completionRules: {
            requireAllLessons: wizardState.requireAllLessons,
            requireQuizPass: wizardState.requireQuizPass
        },
        quizzes: wizardState.quizzes,
        status
    };

    if (wizardState.id) {
        await api.updateCourse(wizardState.id, payload);
        toast(status === "draft" ? "Course draft updated." : "Course updated and submitted for approval.");
    } else {
        await api.saveCourse(payload);
        toast(status === "draft" ? "Course saved as draft." : "Course submitted for admin approval.");
    }

    wizardState = createEmptyWizardState();
    wizardStep = 1;
    location.hash = "#manage";
}

/* =========================================
   PAGES
========================================= */

const pages = {
    async dashboard() {
        const [courseData, studentData, reviewData] = await Promise.all([
            api.getCourses(),
            api.getStudents(),
            api.getReviews()
        ]);

        const ratedCourses = courseData.filter(course => course.rating > 0);
        const averageRating = ratedCourses.length
            ? (ratedCourses.reduce((sum, course) => sum + course.rating, 0) / ratedCourses.length).toFixed(1)
            : "0.0";

        const totalStudents = courseData.reduce((sum, course) => sum + course.students, 0);
        const completed = studentData.filter(student => student.progress === 100).length;

        const stats = [
            ["Total Courses", courseData.length],
            ["Published Courses", courseData.filter(c => c.status === "published").length],
            ["Total Enrollments", totalStudents],
            ["Completed Students", completed],
            ["Average Rating", averageRating],
            ["Pending Approval", courseData.filter(c => c.status === "pending").length]
        ];

        $("#app").innerHTML = `
            <div class="stats">
                ${stats.map(item => `
                    <div class="stat">
                        <h2>${item[1]}</h2>
                        <p>${escapeHTML(item[0])}</p>
                    </div>
                `).join("")}
            </div>

            <div class="grid2">
                <div class="card">
                    <div class="card-head">
                        <h3>Recent Reviews</h3>
                        <a href="#reviews">View all</a>
                    </div>
                    ${reviewData.slice(0, 4).map(review => `
                        <div class="review-item">
                            ${stars(review.stars)}
                            <h4>${escapeHTML(review.student)}</h4>
                            <p>${escapeHTML(review.course)}</p>
                            <p>${escapeHTML(review.text)}</p>
                        </div>
                    `).join("") || empty("No reviews yet", "Student reviews will appear here.")}
                </div>

                <div class="card">
                    <div class="card-head">
                        <h3>Students Needing Attention</h3>
                        <a href="#students">View students</a>
                    </div>
                    ${studentData.filter(student => student.progress < 30).slice(0, 5).map(student => `
                        <div class="student-item">
                            <h4>${escapeHTML(student.name)}</h4>
                            <p>${escapeHTML(student.course)}</p>
                            <p>Progress: ${student.progress}%</p>
                        </div>
                    `).join("") || empty("All caught up", "No students are currently falling behind.")}
                </div>
            </div>

            <div class="card">
                <div class="card-head">
                    <h3>My Courses</h3>
                    <a href="#courses">View all courses</a>
                </div>
                <div class="course-list">
                    ${courseData.slice(0, 4).map(course => `
                        <div class="course-item">
                            ${courseThumb(course)}
                            <div>
                                <h4>${escapeHTML(course.title)}</h4>
                                <p>${escapeHTML(course.cat)} · ${course.lessonsCount || 0} lessons</p>
                            </div>
                            ${statusPill(course.status)}
                        </div>
                    `).join("") || empty("No courses yet", "Create your first course to get started.")}
                </div>
            </div>
        `;
    },

    async courses() {
        const data = await api.getCourses();

        $("#app").innerHTML = `
            <div class="card">
                <div class="card-head">
                    <h3>My Courses</h3>
                    <button type="button" class="btn" data-action="new-course">+ Create Course</button>
                </div>

                ${searchBar("Search courses", [
                    { value: "published", label: "Published" },
                    { value: "draft", label: "Draft" },
                    { value: "pending", label: "Pending" },
                    { value: "rejected", label: "Rejected" }
                ])}
            </div>
        `;

        setupTable(data, rows => `
            <div class="tw">
                <table>
                    <thead>
                        <tr>
                            <th>Course</th>
                            <th>Category</th>
                            <th>Level</th>
                            <th>Lessons</th>
                            <th>Students</th>
                            <th>Status</th>
                            <th>Rating</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows.map(course => `
                            <tr>
                                <td>
                                    <div class="course-item">
                                        ${courseThumb(course)}
                                        <b>${escapeHTML(course.title)}</b>
                                    </div>
                                </td>
                                <td>${escapeHTML(course.cat)}</td>
                                <td>${escapeHTML(course.level)}</td>
                                <td>${course.lessonsCount || 0}</td>
                                <td>${course.students}</td>
                                <td>${statusPill(course.status)}</td>
                                <td>${course.rating ? `${stars(course.rating)} ${course.rating}` : "-"}</td>
                                <td>
                                    <button class="btn alt sm" data-action="edit-course" data-id="${course.id}">Edit</button>
                                    <button class="btn alt sm" data-action="view" data-id="${course.id}">View</button>
                                    <button class="btn del sm" data-action="delete-course" data-id="${course.id}">Delete</button>
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `, "status");
    },

    async manage() {
        return pages.courses();
    },

    async create() {
        try {
            const catList = await api.getCategories();
            if (Array.isArray(catList) && catList.length) {
                categories = catList.map(c => c.name);
            }
        } catch {}

        if (!wizardState.cat || !categories.includes(wizardState.cat)) {
            wizardState.cat = categories[0] || "Web Development";
        }
        renderCourseWizard();
    },

    async students() {
        const data = await api.getStudents();
        const rows = data.map(student => ({
            ...student,
            state: student.progress === 100 ? "Completed" : "In Progress"
        }));

        $("#app").innerHTML = `
            <div class="card">
                <h3>Student Management</h3>
                ${searchBar("Search students", [
                    { value: "Completed", label: "Completed" },
                    { value: "In Progress", label: "In Progress" }
                ])}
            </div>
        `;

        setupTable(rows, filtered => `
            <div class="tw">
                <table>
                    <thead>
                        <tr>
                            <th>Student</th>
                            <th>Email</th>
                            <th>Course</th>
                            <th>Enrolled</th>
                            <th>Progress</th>
                            <th>Quiz Score</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filtered.map(student => `
                            <tr>
                                <td><b>${escapeHTML(student.name)}</b></td>
                                <td>${escapeHTML(student.email)}</td>
                                <td>${escapeHTML(student.course)}</td>
                                <td>${escapeHTML(student.date)}</td>
                                <td>
                                    <div class="prog"><i style="width:${student.progress}%"></i></div>
                                    ${student.progress}%
                                </td>
                                <td>${student.score}%</td>
                                <td>${escapeHTML(student.state)}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `, "state");
    },

    async quizzes() {
        const [quizData, courseData, studentData] = await Promise.all([
            api.getQuizzes(),
            api.getCourses(),
            api.getStudents()
        ]);

        currentQuizQuestions = [];
        editingQuizId = null;

        const renderModuleOptions = (courseTitle, selectedModId = "") => {
            const course = courseData.find(c => c.title === courseTitle);
            const mods = course?.modules || [];
            return `<option value="">Whole Course</option>` +
                mods.map((m, idx) => `
                    <option value="${escapeHTML(m.id)}" ${selectedModId === m.id ? "selected" : ""}>
                        Module ${idx + 1}: ${escapeHTML(m.title)}
                    </option>
                `).join("");
        };

        $("#app").innerHTML = `
            <div class="card">
                <h3 id="quizFormHeading">Create New Quiz</h3>

                <label for="quizTitle">Quiz Title</label>
                <input id="quizTitle" placeholder="Enter quiz title">

                <div class="row">
                    <div>
                        <label for="quizCourse">Select Course</label>
                        <select id="quizCourse">
                            ${courseData.map(course => `
                                <option value="${escapeHTML(course.title)}">${escapeHTML(course.title)}</option>
                            `).join("")}
                        </select>
                    </div>
                    <div>
                        <label for="quizModule">Associate Module (optional)</label>
                        <select id="quizModule">
                            ${courseData[0] ? renderModuleOptions(courseData[0].title) : '<option value="">Whole Course</option>'}
                        </select>
                    </div>
                </div>

                <div class="row">
                    <div>
                        <label for="quizPass">Passing Score (%)</label>
                        <input id="quizPass" type="number" value="60" min="1" max="100">
                    </div>
                    <div>
                        <label for="quizMaxAttempts">Max Attempts (0 = unlimited)</label>
                        <input id="quizMaxAttempts" type="number" value="0" min="0">
                    </div>
                </div>

                <label class="setting-option" style="margin:6px 0">
                    <input type="checkbox" id="quizAllowRetakes" checked>
                    Allow students to retake this quiz
                </label>

                <div class="item">
                    <label for="quizQuestion">Question</label>
                    <input id="quizQuestion" placeholder="Enter question">
                    <div class="row">
                        ${[1, 2, 3, 4].map(number => `<input class="quiz-option" placeholder="Option ${number}">`).join("")}
                    </div>
                    <div class="row">
                        <div>
                            <label for="quizAnswer">Correct Answer</label>
                            <select id="quizAnswer">
                                ${[1, 2, 3, 4].map((number, index) => `<option value="${index}">Option ${number}</option>`).join("")}
                            </select>
                        </div>
                        <div>
                            <label for="quizMarks">Marks</label>
                            <input id="quizMarks" type="number" value="5" min="1">
                        </div>
                    </div>
                    <button class="btn alt" type="button" data-action="add-quiz-question">Add Question</button>
                </div>

                <div id="quizQuestionPreview" style="display:grid;gap:8px;margin:10px 0"></div>
                <p id="questionCount">0 questions added.</p>

                <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">
                    <button class="btn" type="button" data-action="save-quiz">Save Quiz</button>
                    <button class="btn alt" type="button" id="cancelQuizEdit" hidden data-action="cancel-quiz-edit">Cancel Edit</button>
                </div>
            </div>

            <div class="card">
                <h3>Existing Quizzes</h3>
                ${quizData.length ? quizData.map(quiz => `
                    <div class="quiz-item" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:14px;border:1px solid var(--line);border-radius:12px;margin-bottom:10px">
                        <div>
                            <h4>${escapeHTML(quiz.title)}</h4>
                            <p>Course: ${escapeHTML(quiz.course)} · Passing Score: ${quiz.pass}% · Questions: ${quiz.questions.length}</p>
                        </div>
                        <div style="display:flex;gap:8px;flex-wrap:wrap">
                            <button class="btn alt sm" type="button" data-action="preview-quiz" data-id="${quiz.id}">Preview</button>
                            <button class="btn alt sm" type="button" data-action="edit-quiz" data-id="${quiz.id}">Edit</button>
                            <button class="btn del sm" type="button" data-action="delete-quiz" data-id="${quiz.id}">Delete</button>
                        </div>
                    </div>
                `).join("") : empty("No quizzes found", "Create your first quiz.")}
            </div>

            <div class="card">
                <h3>Student Quiz Results</h3>
                <div class="tw">
                    <table>
                        <thead>
                            <tr>
                                <th>Student</th>
                                <th>Course</th>
                                <th>Score</th>
                                <th>Result</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${studentData.map(student => `
                                <tr>
                                    <td>${escapeHTML(student.name)}</td>
                                    <td>${escapeHTML(student.course)}</td>
                                    <td>${student.score}%</td>
                                    <td>${student.score >= 60 ? "Passed" : "Failed"}</td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        $("#quizCourse")?.addEventListener("change", event => {
            const modSelect = $("#quizModule");
            if (modSelect) {
                modSelect.innerHTML = renderModuleOptions(event.target.value);
            }
        });

        window.__instQuizCache = quizData;
        window.__instRenderModuleOpts = renderModuleOptions;
    },

    async performance() {
        const an = await api.getAnalytics();

        $("#app").innerHTML = `
            <div class="grid2">
                <div class="card">
                    <h3>Student Enrollments</h3>
                    <div class="chart-container"><canvas id="enrollmentChart"></canvas></div>
                </div>
                <div class="card">
                    <h3>Course Completion</h3>
                    <div class="chart-container"><canvas id="completionChart"></canvas></div>
                </div>
                <div class="card">
                    <h3>Quiz Performance</h3>
                    <div class="chart-container"><canvas id="quizChart"></canvas></div>
                </div>
                <div class="card">
                    <h3>Weekly Learning Activity</h3>
                    <div class="chart-container"><canvas id="activityChart"></canvas></div>
                </div>
                <div class="card">
                    <h3>Course Ratings</h3>
                    <div class="chart-container"><canvas id="ratingChart"></canvas></div>
                </div>
            </div>
        `;

        createChart("#enrollmentChart", {
            type: "line",
            data: {
                labels: an.enrollments.labels,
                datasets: [{
                    label: "Enrollments",
                    data: an.enrollments.data,
                    borderColor: "#3368A0",
                    backgroundColor: "rgba(102,163,191,0.2)",
                    fill: true,
                    tension: 0.35
                }]
            }
        });

        createChart("#completionChart", {
            type: "bar",
            data: {
                labels: an.completion.labels,
                datasets: [{ label: "Completion (%)", data: an.completion.data, backgroundColor: "#3368A0" }]
            }
        });

        createChart("#quizChart", {
            type: "bar",
            data: {
                labels: an.quiz.labels,
                datasets: [{ label: "Average Score", data: an.quiz.data, backgroundColor: "#66A3BF" }]
            }
        });

        createChart("#activityChart", {
            type: "bar",
            data: {
                labels: an.activity.labels,
                datasets: [{ label: "Learning Activity", data: an.activity.data, backgroundColor: "#3368A0" }]
            }
        });

        createChart("#ratingChart", {
            type: "doughnut",
            data: {
                labels: an.ratings.labels,
                datasets: [{
                    data: an.ratings.data,
                    backgroundColor: ["#3368A0", "#66A3BF", "#C8DFDB", "#e2c27a", "#b3433b"]
                }]
            }
        });
    },

    async reviews() {
        const data = await api.getReviews();
        $("#app").innerHTML = `
            <div class="card">
                <h3>Reviews &amp; Feedback</h3>
                ${searchBar("Search reviews")}
            </div>
        `;
        setupTable(data, rows => `
            <div class="review-list">
                ${rows.map(review => `
                    <div class="review-item">
                        ${stars(review.stars)}
                        <h4>${escapeHTML(review.student)}</h4>
                        <p>${escapeHTML(review.course)}</p>
                        <p>${escapeHTML(review.text)}</p>
                    </div>
                `).join("")}
            </div>
        `);
    },

    async certificates() {
        const data = await api.getStudents();
        const completed = data.filter(student => student.progress === 100);

        $("#app").innerHTML = `
            <div class="card">
                <h3>Certificates</h3>
                ${completed.length ? `
                    <div class="tw">
                        <table>
                            <thead>
                                <tr>
                                    <th>Student</th>
                                    <th>Email</th>
                                    <th>Course</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${completed.map(student => `
                                    <tr>
                                        <td>${escapeHTML(student.name)}</td>
                                        <td>${escapeHTML(student.email)}</td>
                                        <td>${escapeHTML(student.course)}</td>
                                        <td><span class="pill published">Completed</span></td>
                                    </tr>
                                `).join("")}
                            </tbody>
                        </table>
                    </div>
                ` : empty("No certificates available", "Certificates will appear when students complete courses.")}
            </div>
        `;
    },

    async notifications() {
        $("#app").innerHTML = `
            <div class="card">
                <h3>Notifications</h3>
                <div class="notification-item">
                    <h4>Welcome to BridgeX</h4>
                    <p>Your instructor dashboard is ready.</p>
                </div>
                <div class="notification-item">
                    <h4>5-Step Course Builder</h4>
                    <p>Create structured modules, video lessons, and module-linked quizzes.</p>
                </div>
            </div>
        `;
    },

    async profile() {
        $("#app").innerHTML = `
            <div class="card">
                <h3>My Profile</h3>
                <div class="profile-preview">
                    <div class="avatar">${initials(me.name)}</div>
                    <h3>${escapeHTML(me.name)}</h3>
                    <p>Instructor</p>
                </div>
                <label for="profileName">Full Name</label>
                <input id="profileName" value="${escapeHTML(me.name)}">
                <label for="profileRole">Role</label>
                <input id="profileRole" value="Instructor" disabled>
                <button class="btn" data-action="save-profile">Save Profile</button>
            </div>
        `;
    },

    async settings() {
        const prefs = await api.getSettings();
        $("#app").innerHTML = `
            <div class="card">
                <h3>Account Settings</h3>
                <label class="setting-option">
                    <input type="checkbox" id="reviewNotifications" ${prefs.reviewNotifications ? "checked" : ""}>
                    Email me about new reviews
                </label>
                <label class="setting-option">
                    <input type="checkbox" id="approvalNotifications" ${prefs.approvalNotifications ? "checked" : ""}>
                    Email me about course approval
                </label>
                <label class="setting-option">
                    <input type="checkbox" id="studentNotifications" ${prefs.studentNotifications ? "checked" : ""}>
                    Email me about new student enrollments
                </label>
                <button class="btn" data-action="save-settings">Save Settings</button>
            </div>
        `;
    },

    async logout() {
        $("#app").innerHTML = `
            <div class="card">
                <h3>Logout</h3>
                <p>Are you sure you want to leave your instructor dashboard?</p>
                <button class="btn" data-action="confirm-logout">Logout</button>
                <button class="btn alt" data-action="cancel-logout">Cancel</button>
            </div>
        `;
    }
};

function paintQuizQuestionsPreview() {
    const preview = $("#quizQuestionPreview");
    const countEl = $("#questionCount");
    if (countEl) countEl.textContent = `${currentQuizQuestions.length} question(s) added.`;
    if (!preview) return;
    preview.innerHTML = currentQuizQuestions.map((qItem, idx) => `
        <div style="padding:10px 12px;border:1px solid var(--line);border-radius:10px;display:flex;justify-content:space-between;align-items:center;gap:10px">
            <div>
                <b>${idx + 1}. ${escapeHTML(qItem.q)}</b>
                <small style="display:block;color:var(--muted)">Correct: ${escapeHTML(qItem.o[qItem.a])} · ${qItem.m} marks</small>
            </div>
            <button type="button" class="btn del sm" data-remove-qq="${idx}">Remove</button>
        </div>
    `).join("");
}

function addQuizQuestion() {
    const question = $("#quizQuestion").value.trim();
    const options = $$(".quiz-option").map(input => input.value.trim());
    const answer = Number($("#quizAnswer").value);
    const marks = Number($("#quizMarks").value);

    if (!question || options.some(option => !option)) {
        toast("Enter a question and all four options.", true);
        return;
    }
    if (marks < 1) {
        toast("Marks must be at least 1.", true);
        return;
    }

    currentQuizQuestions.push({ q: question, o: options, a: answer, m: marks });
    paintQuizQuestionsPreview();
    $("#quizQuestion").value = "";
    $$(".quiz-option").forEach(input => {
        input.value = "";
    });
    toast("Question added.");
}

async function saveNewQuiz() {
    const title = $("#quizTitle").value.trim();
    const course = $("#quizCourse").value;
    const moduleId = $("#quizModule")?.value || "";
    const pass = Number($("#quizPass").value);
    const maxAttempts = Math.max(0, Number($("#quizMaxAttempts")?.value || 0));
    const allowRetakes = Boolean($("#quizAllowRetakes")?.checked);

    if (!title) {
        toast("Please enter a quiz title.", true);
        return;
    }
    if (currentQuizQuestions.length === 0) {
        toast("Add at least one question.", true);
        return;
    }
    if (pass < 1 || pass > 100) {
        toast("Passing score must be between 1 and 100.", true);
        return;
    }

    const payload = {
        title,
        course,
        moduleId,
        pass,
        allowRetakes,
        maxAttempts,
        questions: [...currentQuizQuestions]
    };

    if (editingQuizId) {
        await api.updateQuiz(editingQuizId, payload);
        toast("Quiz updated successfully.");
    } else {
        await api.saveQuiz(payload);
        toast("Quiz saved successfully.");
    }

    currentQuizQuestions = [];
    editingQuizId = null;
    await route();
}

async function route() {
    destroyCharts();

    let page = (location.hash || "#dashboard").slice(1);
    const allowedPages = [
        "dashboard", "courses", "create", "manage", "students", "quizzes",
        "performance", "reviews", "certificates", "notifications",
        "profile", "settings", "logout"
    ];

    if (!allowedPages.includes(page)) page = "dashboard";
    const navLink = $(`.sidebar .nav a[href="#${page}"]`);
    if (!navLink) page = "dashboard";

    if (me.role !== "instructor") {
        $("#app").innerHTML = empty("Access denied", "This area is available only to instructors.");
        return;
    }

    $("#pageTitle").textContent = navLink ? navLink.textContent.trim() : "Dashboard";
    updateNavigation(page);

    $("#sidebar").classList.remove("open");
    $("#scrim").classList.remove("show");
    $("#profMenu").classList.remove("show");
    $("#profBtn").setAttribute("aria-expanded", "false");

    $("#app").innerHTML = loading();

    try {
        await pages[page]();
    } catch (error) {
        console.error(error);
        $("#app").innerHTML = empty("Unable to load page", error.message || "Something went wrong.");
        toast("Page loading failed.", true);
    }
}

/* =========================================
   EVENT LISTENERS
========================================= */

document.addEventListener("click", async event => {
    if (!$("#app")) return;

    // Wizard navigation & curriculum controls
    const gotoBtn = event.target.closest("[data-wiz-goto]");
    if (gotoBtn) {
        const targetStep = Number(gotoBtn.dataset.wizGoto);
        if (targetStep > wizardStep && !validateWizardStep(wizardStep)) return;
        if (wizardStep === 1) syncStep1FromDOM();
        if (wizardStep === 2) syncStep2FromDOM();
        if (wizardStep === 4) syncStep4FromDOM();
        wizardStep = targetStep;
        renderCourseWizard();
        return;
    }

    const nextBtn = event.target.closest("[data-wiz-next]");
    if (nextBtn) {
        const nextStep = Number(nextBtn.dataset.wizNext);
        if (!validateWizardStep(wizardStep)) return;
        wizardStep = nextStep;
        renderCourseWizard();
        return;
    }

    const prevBtn = event.target.closest("[data-wiz-prev]");
    if (prevBtn) {
        if (wizardStep === 2) syncStep2FromDOM();
        if (wizardStep === 4) syncStep4FromDOM();
        wizardStep = Number(prevBtn.dataset.wizPrev);
        renderCourseWizard();
        return;
    }

    const wizSaveBtn = event.target.closest("[data-wiz-save]");
    if (wizSaveBtn) {
        try {
            await submitWizardCourse(wizSaveBtn.dataset.wizSave);
        } catch (err) {
            toast(err.message || "Unable to save course.", true);
        }
        return;
    }

    const modDel = event.target.closest("[data-mod-del]");
    if (modDel) {
        syncStep2FromDOM();
        if (wizardState.modules.length <= 1) {
            toast("A course must have at least one module.", true);
            return;
        }
        wizardState.modules.splice(Number(modDel.dataset.modDel), 1);
        renderCourseWizard();
        return;
    }

    const modUp = event.target.closest("[data-mod-up]");
    if (modUp) {
        syncStep2FromDOM();
        const i = Number(modUp.dataset.modUp);
        if (i > 0) {
            [wizardState.modules[i - 1], wizardState.modules[i]] = [
                wizardState.modules[i],
                wizardState.modules[i - 1]
            ];
            renderCourseWizard();
        }
        return;
    }

    const modDown = event.target.closest("[data-mod-down]");
    if (modDown) {
        syncStep2FromDOM();
        const i = Number(modDown.dataset.modDown);
        if (i < wizardState.modules.length - 1) {
            [wizardState.modules[i + 1], wizardState.modules[i]] = [
                wizardState.modules[i],
                wizardState.modules[i + 1]
            ];
            renderCourseWizard();
        }
        return;
    }

    const lesAdd = event.target.closest("[data-les-add]");
    if (lesAdd) {
        syncStep2FromDOM();
        const mIdx = Number(lesAdd.dataset.lesAdd);
        wizardState.modules[mIdx].lessons.push({
            id: "", _key: nextTmpKey("l"), title: "", contentType: "recorded_video", videoUrl: "", videoFile: null, duration: "", description: "", resources: []
        });
        renderCourseWizard();
        return;
    }

    const vidClr = event.target.closest("[data-les-video-clear]");
    if (vidClr) {
        syncStep2FromDOM();
        const [mIdx, lIdx] = vidClr.dataset.lesVideoClear.split(":").map(Number);
        wizardState.modules[mIdx].lessons[lIdx].videoFile = null;
        renderCourseWizard();
        return;
    }

    const noteDel = event.target.closest("[data-note-del]");
    if (noteDel) {
        syncStep2FromDOM();
        wizardState.notes.splice(Number(noteDel.dataset.noteDel), 1);
        renderCourseWizard();
        return;
    }

    const lesDel = event.target.closest("[data-les-del]");
    if (lesDel) {
        syncStep2FromDOM();
        const [mIdx, lIdx] = lesDel.dataset.lesDel.split(":").map(Number);
        if (wizardState.modules[mIdx].lessons.length <= 1) {
            toast("Each module needs at least one lesson.", true);
            return;
        }
        wizardState.modules[mIdx].lessons.splice(lIdx, 1);
        renderCourseWizard();
        return;
    }

    const lesUp = event.target.closest("[data-les-up]");
    if (lesUp) {
        syncStep2FromDOM();
        const [mIdx, lIdx] = lesUp.dataset.lesUp.split(":").map(Number);
        const arr = wizardState.modules[mIdx].lessons;
        if (lIdx > 0) {
            [arr[lIdx - 1], arr[lIdx]] = [arr[lIdx], arr[lIdx - 1]];
            renderCourseWizard();
        }
        return;
    }

    const lesDown = event.target.closest("[data-les-down]");
    if (lesDown) {
        syncStep2FromDOM();
        const [mIdx, lIdx] = lesDown.dataset.lesDown.split(":").map(Number);
        const arr = wizardState.modules[mIdx].lessons;
        if (lIdx < arr.length - 1) {
            [arr[lIdx + 1], arr[lIdx]] = [arr[lIdx], arr[lIdx + 1]];
            renderCourseWizard();
        }
        return;
    }

    const resAdd = event.target.closest("[data-res-add]");
    if (resAdd) {
        syncStep2FromDOM();
        const [mIdx, lIdx] = resAdd.dataset.resAdd.split(":").map(Number);
        wizardState.modules[mIdx].lessons[lIdx].resources.push({ title: "", url: "" });
        renderCourseWizard();
        return;
    }

    const resDel = event.target.closest("[data-res-del]");
    if (resDel) {
        syncStep2FromDOM();
        const [mIdx, lIdx, rIdx] = resDel.dataset.resDel.split(":").map(Number);
        wizardState.modules[mIdx].lessons[lIdx].resources.splice(rIdx, 1);
        renderCourseWizard();
        return;
    }

    const wizQPrev = event.target.closest("[data-wiz-quiz-preview]");
    if (wizQPrev) {
        const qz = wizardState.quizzes[Number(wizQPrev.dataset.wizQuizPreview)];
        if (qz) openQuizPreviewModal(qz);
        return;
    }

    const wizQDel = event.target.closest("[data-wiz-quiz-del]");
    if (wizQDel) {
        wizardState.quizzes.splice(Number(wizQDel.dataset.wizQuizDel), 1);
        renderCourseWizard();
        return;
    }

    const rmQQ = event.target.closest("[data-remove-qq]");
    if (rmQQ) {
        currentQuizQuestions.splice(Number(rmQQ.dataset.removeQq), 1);
        paintQuizQuestionsPreview();
        return;
    }

    const actionButton = event.target.closest("[data-action]");
    if (!actionButton) return;

    const action = actionButton.dataset.action;
    const id = actionButton.dataset.id;

    try {
        if (action === "new-course") {
            wizardState = createEmptyWizardState();
            wizardStep = 1;
            location.hash = "#create";
        } else if (action === "edit-course") {
            const fullCourse = await api.getCourse(id);
            wizardState = {
                id: fullCourse.id,
                title: fullCourse.title,
                description: fullCourse.description || "",
                cat: fullCourse.cat,
                level: fullCourse.level,
                price: fullCourse.price || 0,
                thumbnail: fullCourse.thumbnail || "",
                modules: fullCourse.modules?.length
                    ? fullCourse.modules
                    : createEmptyWizardState().modules,
                notes: fullCourse.notes || [],
                quizzes: fullCourse.quizzes || [],
                objectives: (fullCourse.objectives || []).join("\n"),
                requirements: (fullCourse.requirements || []).join("\n"),
                requireAllLessons: fullCourse.completionRules?.requireAllLessons !== false,
                requireQuizPass: fullCourse.completionRules?.requireQuizPass !== false,
                rejectionReason: fullCourse.rejectionReason || ""
            };
            wizardStep = 1;
            location.hash = "#create";
        } else if (action === "delete-course") {
            const confirmed = await ask("Are you sure you want to delete this course?");
            if (!confirmed) return;
            await api.deleteCourse(id);
            toast("Course deleted successfully.");
            await route();
        } else if (action === "view") {
            const course = courses.find(item => String(item.id) === String(id));
            if (!course) return;
            alert(
                "Course: " + course.title +
                "\nCategory: " + course.cat +
                "\nLevel: " + course.level +
                "\nLessons: " + (course.lessonsCount || 0) +
                "\nStudents: " + course.students +
                "\nStatus: " + course.status +
                (course.rejectionReason ? "\nRejection Reason: " + course.rejectionReason : "")
            );
        } else if (action === "add-quiz-question") {
            addQuizQuestion();
        } else if (action === "save-quiz") {
            await saveNewQuiz();
        } else if (action === "preview-quiz") {
            const qz = (window.__instQuizCache || []).find(item => String(item.id) === String(id));
            if (qz) openQuizPreviewModal(qz);
        } else if (action === "edit-quiz") {
            const qz = (window.__instQuizCache || []).find(item => String(item.id) === String(id));
            if (!qz) return;
            editingQuizId = qz.id;
            $("#quizFormHeading").textContent = `Edit Quiz: ${qz.title}`;
            $("#quizTitle").value = qz.title;
            $("#quizCourse").value = qz.course;
            if (window.__instRenderModuleOpts) {
                $("#quizModule").innerHTML = window.__instRenderModuleOpts(qz.course, qz.moduleId || "");
            }
            $("#quizPass").value = qz.pass;
            $("#quizMaxAttempts").value = qz.maxAttempts || 0;
            $("#quizAllowRetakes").checked = qz.allowRetakes !== false;
            currentQuizQuestions = qz.questions.map(q => ({ ...q, o: [...q.o] }));
            paintQuizQuestionsPreview();
            $("#cancelQuizEdit").hidden = false;
            window.scrollTo({ top: 0, behavior: "smooth" });
        } else if (action === "cancel-quiz-edit") {
            editingQuizId = null;
            currentQuizQuestions = [];
            await route();
        } else if (action === "delete-quiz") {
            const confirmed = await ask("Delete this quiz and its attempts?");
            if (!confirmed) return;
            await api.deleteQuiz(id);
            toast("Quiz deleted.");
            await route();
        } else if (action === "save-profile") {
            const name = $("#profileName").value.trim();
            if (!name) {
                toast("Please enter your name.", true);
                return;
            }
            const updated = await api.saveProfile({ name });
            me.name = updated.name;
            localStorage.setItem("user", JSON.stringify(me));
            $("#uName").textContent = me.name;
            $("#uAv").textContent = initials(me.name);
            toast("Profile updated successfully.");
            await route();
        } else if (action === "save-settings") {
            await api.saveSettings({
                reviewNotifications: Boolean($("#reviewNotifications")?.checked),
                approvalNotifications: Boolean($("#approvalNotifications")?.checked),
                studentNotifications: Boolean($("#studentNotifications")?.checked)
            });
            toast("Settings saved successfully.");
        } else if (action === "confirm-logout") {
            const confirmed = await ask("Are you sure you want to log out?");
            if (confirmed) {
                try {
                    await fetch("/api/auth/logout", { method: "POST" });
                } catch {}
                try {
                    window.google?.accounts?.id?.disableAutoSelect?.();
                } catch {}
                window.BX.auth.clearAuth();
                window.location.assign("/login?role=instructor");
            }
        } else if (action === "cancel-logout") {
            location.hash = "#dashboard";
        }
    } catch (error) {
        console.error("Action error:", error);
        toast(error.message || "Something went wrong.", true);
    }
}, __sig);

$("#menuBtn").addEventListener("click", () => {
    $("#sidebar").classList.toggle("open");
    $("#scrim").classList.toggle("show");
});

$("#scrim").addEventListener("click", () => {
    $("#sidebar").classList.remove("open");
    $("#scrim").classList.remove("show");
});

$("#profBtn").addEventListener("click", () => {
    const menu = $("#profMenu");
    const open = menu.classList.toggle("show");
    $("#profBtn").setAttribute("aria-expanded", String(open));
});

document.addEventListener("click", event => {
    const profMenu = $("#profMenu");
    const profBtn = $("#profBtn");
    if (!profMenu || !profBtn) return;
    if (!event.target.closest(".menu-wrap")) {
        profMenu.classList.remove("show");
        profBtn.setAttribute("aria-expanded", "false");
    }
}, __sig);

const globalSearch = $("#globalSearch") || $('[data-filter="q"]');
if (globalSearch) {
    globalSearch.addEventListener("input", event => {
        const search = event.target.value.toLowerCase();
        const content = $("#app");
        if (!content) return;
        content.querySelectorAll("table tbody tr, .review-item, .notification-item, .course-item").forEach(item => {
            item.style.display = item.textContent.toLowerCase().includes(search) ? "" : "none";
        });
    });
}

$("#uAv").textContent = initials(me.name);
$("#uName").textContent = me.name;

$("#today").textContent = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

window.addEventListener("hashchange", () => {
    if ($("#app")) route();
}, __sig);

if (_auth) {
    route();
}
})();

(function () {
if (window.__bxStudentAbort) {
    window.__bxStudentAbort.abort();
}
const __ac = new AbortController();
window.__bxStudentAbort = __ac;
const __sig = { signal: __ac.signal };

/* ==============================
   STUDENT INFORMATION & AUTH
============================== */

const _auth = window.BX.auth.requireRole("student", "/login?role=student");
const reqOpts = { redirectOnAuth: "/login?role=student" };

let studentUser = _auth ? _auth.user : { name: "Student", email: "", role: "student" };

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[ch]);
}

function paintStudentIdentity(name) {
    const safeName = name || "Student";
    const initials = safeName
        .split(" ")
        .filter(Boolean)
        .map(w => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "ST";

    document.querySelectorAll("[data-name]").forEach(e => {
        e.textContent = safeName;
    });

    document.querySelectorAll("[data-first]").forEach(e => {
        e.textContent = safeName.split(" ")[0];
    });

    document.querySelectorAll("[data-initials]").forEach(e => {
        e.textContent = initials;
    });
}

paintStudentIdentity(studentUser.name);

document.getElementById("today").textContent =
    new Date().toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long"
    });

document.querySelectorAll('.logout, #profMenu a[href="/login"]').forEach(link => {
    link.addEventListener("click", async e => {
        e.preventDefault();
        try {
            await fetch("/api/auth/logout", { method: "POST" });
        } catch {}
        try {
            window.google?.accounts?.id?.disableAutoSelect?.();
        } catch {}
        window.BX.auth.clearAuth();
        window.location.assign("/login?role=student");
    });
});


/* ==============================
   SIDEBAR NAVIGATION
============================== */

const sb = document.getElementById("sidebar");
const scrim = document.getElementById("scrim");

const toggleSb = open => {
    sb.classList.toggle("open", open);
    scrim.classList.toggle("show", open);
};

document.getElementById("menuBtn").onclick = () => {
    toggleSb(true);
};

scrim.onclick = () => {
    toggleSb(false);
};

sb.querySelectorAll("a").forEach(a => {
    a.addEventListener("click", () => toggleSb(false));
});


/* ==============================
   PROFILE & NOTIFICATION MENUS
============================== */

const pairs = [
    ["profBtn", "profMenu"],
    ["bellBtn", "bellPanel"]
];

pairs.forEach(([b, m]) => {
    const btn = document.getElementById(b);
    const menu = document.getElementById(m);

    btn.onclick = e => {
        e.stopPropagation();

        const open = !menu.classList.contains("open");

        pairs.forEach(([bb, mm]) => {
            document.getElementById(mm)?.classList.remove("open");
            document.getElementById(bb)?.setAttribute("aria-expanded", "false");
        });

        menu.classList.toggle("open", open);
        btn.setAttribute("aria-expanded", open);
    };
});

document.addEventListener("click", () => {
    pairs.forEach(([bb, mm]) => {
        document.getElementById(mm)?.classList.remove("open");
        document.getElementById(bb)?.setAttribute("aria-expanded", "false");
    });
}, __sig);


/* ==============================
   KEYBOARD SHORTCUTS
============================== */

document.addEventListener("keydown", e => {
    if (!document.getElementById("sidebar")) return;
    if (e.key === "Escape") {
        toggleSb(false);
        document.body.click();
        document.getElementById("bxQuizModal")?.remove();
    }
}, __sig);


/* ==============================
   TOAST NOTIFICATION
============================== */

function toast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;

    t.textContent = msg;
    t.classList.add("show");

    clearTimeout(t._t);

    t._t = setTimeout(() => {
        t.classList.remove("show");
    }, 2600);
}


/* ==============================
   COURSE COLORS & STATE
============================== */

const colors = [
    "linear-gradient(135deg,#3368A0,#66A3BF)",
    "linear-gradient(135deg,#66A3BF,#4f9a93)",
    "linear-gradient(135deg,#2a5686,#3368A0)",
    "linear-gradient(135deg,#4f9a93,#8fbfb7)"
];

let overview = {
    coursesEnrolled: 0,
    quizzesCompleted: 0,
    certificatesEarned: 0,
    streakDays: 0,
    totalStudyHours: 0,
    lessonsCompleted: 0,
    avgQuizScore: 0,
    weekly: [
        { day: "Mon", hours: 0 },
        { day: "Tue", hours: 0 },
        { day: "Wed", hours: 0 },
        { day: "Thu", hours: 0 },
        { day: "Fri", hours: 0 },
        { day: "Sat", hours: 0 },
        { day: "Sun", hours: 0 }
    ]
};

let myCourses = [];
let catalog = [];
let quizzesList = [];
let certificatesList = [];
let profileData = null;
let settingsData = null;

let cat = "All";
let q = "";
let tab = "progress";


function courseThumbHtml(course, index) {
    const bg = colors[index % 4];
    const fallback = `<div style="width:100%;height:100%;display:${course.thumbnail ? "none" : "flex"};align-items:center;justify-content:center;color:#ffffff;font-size:1.8rem;"><i class="fa-solid fa-graduation-cap"></i></div>`;
    if (course.thumbnail) {
        return `<div class="thumb" style="background:${bg};padding:0;overflow:hidden;"><img src="${esc(course.thumbnail)}" alt="${esc(course.title)}" style="width:100%;height:100%;object-fit:cover;display:block;" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">${fallback}</div>`;
    }
    return `<div class="thumb" style="background:${bg}">${fallback}</div>`;
}

function openCertificatePreviewModal(cert) {
    document.getElementById("bxCertPreviewModal")?.remove();
    const sig = cert.signatories || {};
    const modal = document.createElement("div");
    modal.id = "bxCertPreviewModal";
    modal.style.cssText =
        "position:fixed;inset:0;background:rgba(4,36,107,0.72);z-index:240;display:grid;place-items:center;padding:16px";
    modal.innerHTML = `
        <div style="width:min(880px,100%);max-height:94vh;overflow-y:auto">
            <div style="background:#04246B;border-radius:12px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.35);display:grid;grid-template-columns:1fr 90px;grid-template-rows:88px 1fr;min-height:490px;">
                <div style="grid-column:1/3;grid-row:1;display:flex;justify-content:space-between;align-items:center;padding-left:36px;overflow:hidden;">
                    <span style="color:#fff;font-size:1.75rem;font-weight:800;">BridgeX</span>
                    <div style="display:flex;align-items:stretch;height:100%;">
                        <div style="width:86px;background:#04246B;position:relative;">
                            <div style="position:absolute;width:64px;height:64px;border-radius:50%;background:#58B8EB;top:-10px;left:0;"></div>
                            <div style="position:absolute;width:54px;height:54px;background:#FFD100;bottom:0;right:0;"></div>
                        </div>
                        <div style="width:86px;background:#04246B;display:grid;place-items:center;">
                            <div style="width:68px;height:68px;border-radius:50%;border:20px solid #F57C00;"></div>
                        </div>
                        <div style="width:90px;background:#FFD100;display:grid;place-items:center;">
                            <div style="width:76px;height:76px;border-radius:50%;background:#04246B;display:grid;place-items:center;color:#FFD100;font-size:2rem;">✦</div>
                        </div>
                    </div>
                </div>
                <div style="grid-column:1;grid-row:2;background:#FFFFFF;border-top-left-radius:26px;border-bottom-right-radius:34px;padding:34px 42px 24px;display:flex;flex-direction:column;justify-content:space-between;">
                    <div>
                        <h1 style="margin:0;font-size:2.5rem;font-weight:800;color:#2B3990;line-height:1;">CERTIFICATE</h1>
                        <div style="color:#F57C00;font-size:1rem;font-weight:600;letter-spacing:1.5px;margin-top:4px;">OF COMPLETION</div>
                        <div style="display:flex;align-items:center;gap:14px;margin:16px 0 20px;">
                            <div style="flex:1;height:1px;background:#9CA3AF;"></div>
                            <div style="width:52px;height:52px;border-radius:50%;background:#063A7D;border:4px solid #D9B24C;display:grid;place-items:center;color:#FFD100;font-weight:800;">★</div>
                        </div>
                        <div style="font-size:0.84rem;font-weight:600;letter-spacing:0.6px;color:#1F2430;margin-bottom:6px;">THIS CERTIFICATE IS PROUDLY PRESENTED TO</div>
                        <div style="font-size:2rem;font-weight:800;color:#141B38;margin-bottom:12px;">${esc(cert.studentName || studentUser.name)}</div>
                        <p style="margin:0;color:#2D3342;line-height:1.55;font-size:0.93rem;">
                            For successfully completing <strong>${esc(cert.course)}</strong> at ${esc(sig.organizationName || "BridgeX Learning")},
                            recognizing your dedication, commitment, and enthusiasm towards learning and professional growth. Congratulations on your achievement!
                        </p>
                    </div>
                    <div style="margin-top:24px;">
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-bottom:16px;">
                            <div>
                                <div style="font-weight:700;color:#141B38;">${esc(sig.leftName || "Shyamjith")}</div>
                                <div style="font-size:0.82rem;color:#4B5563;">${esc(sig.leftTitle || "Chief Executive Officer")}</div>
                            </div>
                            <div>
                                <div style="font-weight:700;color:#141B38;">${esc(sig.rightName || "Muhammed Souban")}</div>
                                <div style="font-size:0.82rem;color:#4B5563;">${esc(sig.rightTitle || "Managing Director")}</div>
                            </div>
                        </div>
                        <div style="font-size:0.75rem;color:#64748B;">Certificate ID: ${esc(cert.certId)} · Issued: ${new Date(cert.issuedAt).toLocaleDateString()}</div>
                    </div>
                </div>
                <div style="grid-column:2;grid-row:2;display:flex;flex-direction:column;justify-content:space-between;align-items:center;padding-bottom:26px;">
                    <div style="width:100%;">
                        <div style="height:44px;background:#58B8EB;border-radius:44px 44px 0 0;"></div>
                        <div style="height:42px;background:#FFD100;border-radius:44px 44px 0 0;"></div>
                        <div style="padding:4px 0;background:#04246B;display:grid;gap:6px;">
                            <div style="height:7px;background:#F57C00;"></div>
                            <div style="height:7px;background:#F57C00;"></div>
                            <div style="height:7px;background:#F57C00;"></div>
                            <div style="height:7px;background:#F57C00;"></div>
                        </div>
                        <div style="height:44px;border:18px solid #58B8EB;border-top:0;border-radius:0 0 44px 44px;"></div>
                    </div>
                    <div style="writing-mode:vertical-rl;transform:rotate(180deg);color:#fff;font-size:0.8rem;">${esc(sig.websiteUrl || "bridgex.com")}</div>
                </div>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px;">
                <button type="button" class="btn btn-light btn-sm" id="bxCertPrint">Print</button>
                <button type="button" class="btn btn-primary btn-sm" id="bxCertDl">Download PDF</button>
                <button type="button" class="btn btn-line btn-sm" style="color:#fff;border-color:#fff;" id="bxCertClose">Close</button>
            </div>
        </div>`;
    modal.querySelector("#bxCertPrint").onclick = () => window.print();
    modal.querySelector("#bxCertDl").onclick = () => downloadCertificatePdf(cert.certId);
    modal.querySelector("#bxCertClose").onclick = () => modal.remove();
    modal.addEventListener("click", ev => {
        if (ev.target === modal) modal.remove();
    });
    document.body.appendChild(modal);
}

/* ==============================
   CERTIFICATE DOWNLOAD
============================== */

async function downloadCertificatePdf(certId) {
    try {
        const token = window.BX.auth.getToken();
        const res = await fetch(
            `/api/student/certificates/${encodeURIComponent(certId)}/pdf`,
            { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.status === 401) {
            window.BX.auth.clearAuth();
            window.location.replace("/login?role=student");
            return;
        }
        if (!res.ok) {
            const errBody = await res.json().catch(() => ({}));
            throw new Error(errBody.message || "Unable to download certificate.");
        }
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `BridgeX-Certificate-${certId}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    } catch (err) {
        toast(err.message || "Certificate download failed.");
    }
}


/* ==============================
   INTERACTIVE QUIZ MODAL
============================== */

function openQuizModal(quiz) {
    document.getElementById("bxQuizModal")?.remove();

    const modal = document.createElement("div");
    modal.id = "bxQuizModal";
    modal.style.cssText =
        "position:fixed;inset:0;background:rgba(23,43,61,.55);z-index:200;display:grid;place-items:center;padding:16px";

    const answers = quiz.questions.map(() => -1);

    const renderQuizBody = (result = null) => {
        if (result) {
            modal.innerHTML = `
                <div class="card" style="width:min(560px,100%);max-height:90vh;overflow-y:auto">
                    <div class="card-head" style="margin-bottom:14px">
                        <h2>${esc(quiz.title)}</h2>
                        <button type="button" class="btn btn-line btn-sm" id="bxQuizClose">Close</button>
                    </div>
                    <div style="padding:22px;border-radius:14px;text-align:center;background:${
                        result.passed ? "#e0f3e9" : "#fff0ee"
                    };color:${result.passed ? "#26734e" : "#c34d42"}">
                        <h3 style="font-size:1.45rem;margin-bottom:6px">${
                            result.passed ? "Passed!" : "Not Passed"
                        }</h3>
                        <p style="font-weight:600">
                            Score: ${result.score}/${result.total} (${result.percentage}%)
                            · ${result.correctCount}/${result.questionCount} correct
                        </p>
                        <small style="display:block;margin-top:6px">Pass mark: ${result.passScore}%</small>
                        ${
                            result.certificateIssued
                                ? `<p style="margin-top:10px">Certificate earned: <b>${esc(
                                      result.certificateId
                                  )}</b></p>`
                                : ""
                        }
                    </div>
                    <div style="display:flex;justify-content:flex-end;margin-top:16px;gap:10px">
                        <button type="button" class="btn btn-primary" id="bxQuizDone">Done</button>
                    </div>
                </div>`;
            modal.querySelector("#bxQuizClose").onclick = () => modal.remove();
            modal.querySelector("#bxQuizDone").onclick = () => modal.remove();
            return;
        }

        modal.innerHTML = `
            <div class="card" style="width:min(720px,100%);max-height:90vh;overflow-y:auto">
                <div class="card-head" style="margin-bottom:12px">
                    <div>
                        <h2>${esc(quiz.title)}</h2>
                        <small style="color:var(--muted)">
                            ${esc(quiz.course)} · Pass mark: ${quiz.passScore}% · ${quiz.questions.length} question(s)
                        </small>
                    </div>
                    <button type="button" class="btn btn-line btn-sm" id="bxQuizClose">Close</button>
                </div>
                ${quiz.description ? `<p class="sub">${esc(quiz.description)}</p>` : ""}
                <div style="display:grid;gap:14px">
                    ${quiz.questions
                        .map(
                            (qItem, qIdx) => `
                        <div style="padding:14px;border-radius:12px;background:var(--bg);border:1px solid var(--line)">
                            <p style="font-weight:600;margin-bottom:10px">
                                ${qIdx + 1}. ${esc(qItem.q)}
                                <small style="color:var(--muted)">(${qItem.m} marks)</small>
                            </p>
                            <div style="display:grid;gap:8px">
                                ${qItem.o
                                    .map(
                                        (opt, oIdx) => `
                                    <label style="display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:10px;background:var(--white);border:1px solid var(--line);cursor:pointer">
                                        <input type="radio" name="bx_q_${qIdx}" value="${oIdx}" data-qi="${qIdx}">
                                        <span>${esc(opt)}</span>
                                    </label>
                                `
                                    )
                                    .join("")}
                            </div>
                        </div>
                    `
                        )
                        .join("")}
                </div>
                <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px">
                    <button type="button" class="btn btn-line" id="bxQuizCancel">Cancel</button>
                    <button type="button" class="btn btn-primary" id="bxQuizSubmit">Submit Quiz</button>
                </div>
            </div>`;

        modal.querySelector("#bxQuizClose").onclick = () => modal.remove();
        modal.querySelector("#bxQuizCancel").onclick = () => modal.remove();

        modal.querySelectorAll("input[type='radio']").forEach(radio => {
            radio.addEventListener("change", () => {
                answers[Number(radio.dataset.qi)] = Number(radio.value);
            });
        });

        modal.querySelector("#bxQuizSubmit").onclick = async () => {
            const unanswered = answers.filter(a => a < 0).length;
            if (
                unanswered > 0 &&
                !window.confirm(
                    `You have ${unanswered} unanswered question(s). Unanswered questions earn 0 marks. Submit anyway?`
                )
            ) {
                return;
            }
            const submitBtn = modal.querySelector("#bxQuizSubmit");
            submitBtn.disabled = true;
            submitBtn.textContent = "Submitting...";
            try {
                const result = await window.BX.api(
                    "POST",
                    `/student/quizzes/${encodeURIComponent(quiz.id)}/attempt`,
                    { answers },
                    reqOpts
                );
                await loadAllData();
                renderQuizBody(result);
                if (result.certificateIssued) {
                    toast(`Passed! Certificate ${result.certificateId} earned.`);
                } else {
                    toast(
                        `Quiz submitted: ${result.percentage}% (${result.passed ? "Passed" : "Not Passed"})`
                    );
                }
            } catch (err) {
                toast(err.message || "Unable to submit quiz.");
                submitBtn.disabled = false;
                submitBtn.textContent = "Submit Quiz";
            }
        };
    };

    renderQuizBody();
    document.body.appendChild(modal);
}


/* ==============================
   HYDRATION HELPERS
============================== */

function renderCharts() {
    const week = overview.weekly || [];
    const maxHours = Math.max(2.5, ...week.map(w => w.hours || 0));
    const todayIdx = (new Date().getDay() + 6) % 7;

    document.querySelectorAll(".chart").forEach(c => {
        c.innerHTML = "";
        week.forEach((entry, i) => {
            const pct = maxHours > 0 ? Math.round(((entry.hours || 0) / maxHours) * 100) : 0;
            c.insertAdjacentHTML(
                "beforeend",
                `<div class="${i === todayIdx ? "today" : ""}" title="${entry.hours} hours">
                    <i data-h="${pct}"></i>
                    ${esc(entry.day)}
                </div>`
            );
        });
    });

    const totalWeekly = week.reduce((sum, w) => sum + (w.hours || 0), 0);
    const note = document.querySelector("#view-dashboard .empty-note");
    if (note) {
        note.innerHTML = `<b style="color:var(--primary)">${totalWeekly.toFixed(1)} hours</b> logged this week.`;
    }
}

function computeAchievements() {
    const completedCoursesCount = myCourses.filter(c => c.progress >= 100).length;
    const validCertCount = certificatesList.filter(c => c.status === "valid").length;
    const bestQuiz = quizzesList.reduce(
        (max, qz) => (qz.bestScore !== null && qz.bestScore > max ? qz.bestScore : max),
        0
    );
    const passedQuizzesCount = quizzesList.filter(qz => qz.passed).length;
    const streak = overview.streakDays || 0;
    const lessonsDone = overview.lessonsCompleted || 0;
    const hoursDone = overview.totalStudyHours || 0;

    return [
        {
            icon: "flame",
            title: "7-day streak",
            desc: streak >= 7 ? "Learn 7 days in a row." : `${streak} of 7 days done.`,
            unlocked: streak >= 7,
            pct: Math.min(100, Math.round((streak / 7) * 100))
        },
        {
            icon: "star",
            title: "Top scorer",
            desc: bestQuiz >= 95 ? "Score 95% or more on a quiz." : `Best quiz score: ${bestQuiz}%.`,
            unlocked: bestQuiz >= 95,
            pct: Math.min(100, Math.round((bestQuiz / 95) * 100))
        },
        {
            icon: "cert",
            title: "First certificate",
            desc: "Complete your first course.",
            unlocked: validCertCount >= 1,
            pct: validCertCount >= 1 ? 100 : 0
        },
        {
            icon: "code",
            title: "First lesson",
            desc: "Complete your first lesson.",
            unlocked: lessonsDone >= 1,
            pct: lessonsDone >= 1 ? 100 : 0
        },
        {
            icon: "bolt",
            title: "30-day streak",
            desc: `${Math.min(30, streak)} of 30 days done.`,
            unlocked: streak >= 30,
            pct: Math.min(100, Math.round((streak / 30) * 100))
        },
        {
            icon: "trophy",
            title: "Course master",
            desc: `Complete 5 courses. ${completedCoursesCount} of 5 done.`,
            unlocked: completedCoursesCount >= 5,
            pct: Math.min(100, Math.round((completedCoursesCount / 5) * 100))
        },
        {
            icon: "quiz",
            title: "Quiz champion",
            desc: `Pass 10 quizzes. ${passedQuizzesCount} of 10 done.`,
            unlocked: passedQuizzesCount >= 10,
            pct: Math.min(100, Math.round((passedQuizzesCount / 10) * 100))
        },
        {
            icon: "clock",
            title: "50 hours",
            desc: `Study for 50 hours. ${hoursDone} of 50 done.`,
            unlocked: hoursDone >= 50,
            pct: Math.min(100, Math.round((hoursDone / 50) * 100))
        }
    ];
}

function hydrateAchievements() {
    const badges = computeAchievements();
    const unlockedCount = badges.filter(b => b.unlocked).length;

    const dashSection = document.querySelectorAll("#view-dashboard > .grid2")[1];
    const dashAchCard = dashSection?.querySelectorAll(".card")[1];
    if (dashAchCard) {
        const sub = dashAchCard.querySelector(".sub");
        const container = dashAchCard.querySelector(".badges");
        if (sub) sub.textContent = `${unlockedCount} of ${badges.length} badges unlocked.`;
        if (container) {
            container.innerHTML = badges
                .slice(0, 6)
                .map(
                    b => `
                <div class="badge ${b.unlocked ? "" : "locked"}">
                    <span class="ic"><svg class="i"><use href="#${b.icon}"></use></svg></span>
                    ${esc(b.title)}
                </div>`
                )
                .join("");
        }
    }

    const viewAch = document.getElementById("view-achievements");
    if (viewAch) {
        const sub = viewAch.querySelector(".page-head p");
        const grid = viewAch.querySelector(".agrid");
        if (sub) {
            sub.textContent = `${unlockedCount} of ${badges.length} badges unlocked. Keep learning to earn the rest.`;
        }
        if (grid) {
            grid.innerHTML = badges
                .map(
                    b => `
                <div class="card ach ${b.unlocked ? "" : "locked"}">
                    <span class="ic"><svg class="i"><use href="#${b.icon}"></use></svg></span>
                    <h4>${esc(b.title)}</h4>
                    <p>${esc(b.desc)}</p>
                    ${
                        b.unlocked
                            ? '<span class="tag">Unlocked</span>'
                            : `<div class="bar"><i data-w="${b.pct}"></i></div>`
                    }
                </div>`
                )
                .join("");
        }
    }
}

function hydrateDashboard() {
    const statEls = document.querySelectorAll("#view-dashboard .stats .stat b[data-count]");
    const counts = [
        overview.coursesEnrolled || 0,
        overview.quizzesCompleted || 0,
        overview.certificatesEarned || 0,
        overview.streakDays || 0
    ];
    statEls.forEach((el, idx) => {
        el.dataset.count = String(counts[idx] ?? 0);
        el.textContent = String(counts[idx] ?? 0);
    });

    const resumeCard = document.querySelector("#view-dashboard .resume");
    const nextCourse = myCourses.find(c => c.progress < 100) || myCourses[0];
    if (resumeCard) {
        const h3 = resumeCard.querySelector("h3");
        const tag = resumeCard.querySelector(".tag");
        const pctBold = resumeCard.querySelector(".meta b");
        const barFill = resumeCard.querySelector(".bar i");
        const link = resumeCard.querySelector("a.link");
        if (nextCourse) {
            if (h3) h3.textContent = nextCourse.title;
            if (tag) tag.textContent = nextCourse.next;
            if (pctBold) pctBold.textContent = `${nextCourse.progress}%`;
            if (barFill) {
                barFill.dataset.w = String(nextCourse.progress);
                barFill.style.width = `${nextCourse.progress}%`;
            }
            if (link) {
                link.href = `/learn/${nextCourse.id}`;
                link.textContent = "Open lesson";
            }
        } else {
            if (h3) h3.textContent = "No courses started yet";
            if (tag) tag.textContent = "Browse catalog to enroll";
            if (pctBold) pctBold.textContent = "0%";
            if (barFill) {
                barFill.dataset.w = "0";
                barFill.style.width = "0%";
            }
            if (link) {
                link.href = "#explore";
                link.textContent = "Explore courses";
            }
        }
    }

    const dashCourses = document.querySelector("#view-dashboard .courses");
    if (dashCourses) {
        dashCourses.innerHTML = myCourses.length
            ? myCourses
                  .slice(0, 4)
                  .map(
                      (c, i) => `
                <article class="course" style="cursor:pointer" data-open-course="${esc(c.id)}">
                    ${courseThumbHtml(c, i)}
                    <h4>${esc(c.title)}</h4>
                    <small>${c.modules || 0} lessons</small>
                    <div class="bar"><i data-w="${c.progress}"></i></div>
                    <span class="pct">${c.progress === 100 ? "Completed" : c.progress + "% complete"}</span>
                </article>
            `
                  )
                  .join("")
            : `<div class="empty" style="grid-column:1/-1"><b>No enrolled courses</b>Visit Explore Courses to enroll.</div>`;
    }

    const dashLists = document.querySelectorAll("#view-dashboard > .grid2");
    if (dashLists[1]) {
        const cards = dashLists[1].querySelectorAll(".card");
        const quizListEl = cards[0]?.querySelector(".list");
        if (quizListEl) {
            quizListEl.innerHTML = quizzesList.length
                ? quizzesList
                      .slice(0, 3)
                      .map(
                          qz => `
                    <div class="row">
                        <span class="ic"><svg class="i"><use href="#quiz"></use></svg></span>
                        <div><b>${esc(qz.title)}</b><small>${esc(qz.course)}, ${qz.questions.length} questions</small></div>
                        <span class="end">${qz.attempted ? `${qz.bestScore}%` : "Available"}</span>
                    </div>
                `
                      )
                      .join("")
                : `<div class="empty"><b>No quizzes available</b>Enroll in a course with quizzes to see them here.</div>`;
        }
    }

    const dashCertList = document.querySelector("#view-dashboard > section.card:last-child .list");
    if (dashCertList) {
        const validCerts = certificatesList.filter(c => c.status === "valid");
        dashCertList.innerHTML = validCerts.length
            ? validCerts
                  .slice(0, 3)
                  .map(
                      c => `
                <div class="row">
                    <span class="ic"><svg class="i"><use href="#cert"></use></svg></span>
                    <div><b>${esc(c.course)}</b><small>Issued ${new Date(c.issuedAt).toLocaleDateString()} (${esc(c.certId)})</small></div>
                    <button type="button" class="btn btn-primary end" style="padding:8px 18px;color:#fff" data-cert-download="${esc(c.certId)}">Download PDF</button>
                </div>
            `
                  )
                  .join("")
            : `<div class="empty"><b>No certificates yet</b>Complete all required lessons and quizzes to earn your certificate.</div>`;
    }

    const resumeBtn = document.querySelector("#view-dashboard .welcome .btn-light");
    if (resumeBtn) {
        resumeBtn.onclick = () => {
            if (nextCourse) {
                window.location.assign(`/learn/${nextCourse.id}`);
            } else {
                location.hash = "explore";
            }
        };
    }

    renderCharts();
    hydrateAchievements();
}

function hydrateQuizzes() {
    const view = document.getElementById("view-quizzes");
    if (!view) return;

    const cards = view.querySelectorAll(".grid2 .card");
    const upcomingCard = cards[0];
    const summaryCard = cards[1];

    if (upcomingCard) {
        const sub = upcomingCard.querySelector(".sub");
        const list = upcomingCard.querySelector(".list");
        if (sub) sub.textContent = `${quizzesList.length} quiz${quizzesList.length === 1 ? "" : "zes"} available.`;
        if (list) {
            list.innerHTML = quizzesList.length
                ? quizzesList
                      .map(qz => {
                          const exhausted = qz.attemptsRemaining === 0;
                          return `
                    <div class="row">
                        <span class="ic"><svg class="i"><use href="#quiz"></use></svg></span>
                        <div>
                            <b>${esc(qz.title)}</b>
                            <small>${esc(qz.course)} · ${qz.questions.length} questions · Pass ${qz.passScore}%</small>
                        </div>
                        <button class="btn btn-primary btn-sm end" data-quiz-start="${esc(qz.id)}" ${
                              exhausted ? "disabled" : ""
                          }>
                            ${exhausted ? "Submitted" : qz.attempted ? "Retake quiz" : "Start quiz"}
                        </button>
                    </div>`;
                      })
                      .join("")
                : `<div class="empty"><b>No quizzes available</b>Enroll in a course with a quiz to get started.</div>`;
        }
    }

    const attempted = quizzesList.filter(qz => qz.attempted && qz.bestScore !== null);

    if (summaryCard) {
        const sub = summaryCard.querySelector(".sub");
        const rows = summaryCard.querySelectorAll(".list .row .end");
        if (sub) sub.textContent = `Across ${overview.quizzesCompleted || 0} completed attempts.`;
        const avg = overview.avgQuizScore || 0;
        const best = attempted.length ? Math.max(...attempted.map(a => a.bestScore)) : 0;
        const passed = attempted.filter(a => a.passed).length;
        const passRate = attempted.length ? Math.round((passed / attempted.length) * 100) : 0;

        if (rows[0]) rows[0].textContent = `${avg}%`;
        if (rows[1]) rows[1].textContent = `${best}%`;
        if (rows[2]) rows[2].textContent = `${passRate}%`;
    }

    const completedCard = view.querySelectorAll(":scope > .card")[0];
    if (completedCard) {
        const list = completedCard.querySelector(".list");
        if (list) {
            list.innerHTML = attempted.length
                ? attempted
                      .map(qz => {
                          const exhausted = qz.attemptsRemaining === 0;
                          return `
                    <div class="row">
                        <span class="score" style="--p:${qz.bestScore}"><span>${qz.bestScore}</span></span>
                        <div>
                            <b>${esc(qz.title)} (${qz.passed ? "Passed" : "Failed"})</b>
                            <small>${esc(qz.course)}${
                                qz.lastAttemptAt ? `, ${new Date(qz.lastAttemptAt).toLocaleDateString()}` : ""
                            } · Attempts: ${qz.attemptsUsed}</small>
                        </div>
                        <button class="btn btn-line btn-sm end" data-quiz-start="${esc(qz.id)}" ${
                              exhausted ? "disabled" : ""
                          }>${exhausted ? "Completed" : "Retake"}</button>
                    </div>`;
                      })
                      .join("")
                : `<div class="empty"><b>No completed quizzes</b>Start a quiz above to see your score here.</div>`;
        }
    }
}

function hydrateCertificates() {
    const container = document.querySelector("#view-certificates .certs");
    if (!container) return;

    const earnedCards = certificatesList.map(
        c => `
        <article class="cert">
            <span class="seal"><svg class="i"><use href="#cert"></use></svg></span>
            <h3>${esc(c.course)}</h3>
            <small>Student: ${esc(c.studentName || studentUser.name)}</small>
            <small>Instructor: ${esc(c.instructor || "BridgeX Faculty")}</small>
            <small>Issued ${new Date(c.issuedAt).toLocaleDateString()} (${esc(c.status)})</small>
            <small class="id">Credential ID ${esc(c.certId)}</small>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button class="btn btn-line btn-sm" data-cert-preview="${esc(c.certId)}">Preview</button>
                <button class="btn btn-primary btn-sm" data-cert-download="${esc(c.certId)}" ${
            c.status !== "valid" ? "disabled" : ""
        }>Download PDF</button>
                <a class="btn btn-line btn-sm" href="/verify/${esc(c.certId)}">Verify</a>
            </div>
        </article>
    `
    );

    const pendingCards = myCourses
        .filter(c => !c.certificateId)
        .map(
            c => `
            <article class="cert pending">
                <span class="seal"><svg class="i"><use href="#clock"></use></svg></span>
                <h3>${esc(c.title)}</h3>
                <small>${c.progress}% lessons complete. Complete all lessons and required quizzes to earn this certificate.</small>
                <small class="id">&nbsp;</small>
                <a class="btn btn-line btn-sm" href="/learn/${esc(c.id)}">Continue course</a>
            </article>
        `
        );

    const html = earnedCards.concat(pendingCards).join("");
    container.innerHTML =
        html ||
        `<div class="card empty" style="grid-column:1/-1"><b>No certificates yet</b>Enroll and complete a course to earn a certificate.</div>`;
}

function hydrateProgress() {
    const view = document.getElementById("view-progress");
    if (!view) return;

    const stats = view.querySelectorAll(".stats .stat b");
    if (stats[0]) stats[0].textContent = `${overview.totalStudyHours || 0}h`;
    if (stats[1]) stats[1].textContent = String(overview.lessonsCompleted || 0);
    if (stats[2]) stats[2].textContent = `${overview.avgQuizScore || 0}%`;
    if (stats[3]) stats[3].textContent = String(overview.streakDays || 0);

    const completionCard = view.querySelectorAll(".grid2 .card")[1];
    if (completionCard) {
        const head = `<h2>Course completion</h2><p class="sub">How far along each course is.</p>`;
        const skills = myCourses.length
            ? myCourses
                  .map(
                      c => `
                <div class="skill">
                    <span>${esc(c.title)}</span>
                    <div class="bar"><i data-w="${c.progress}"></i></div>
                    <b>${c.progress}%</b>
                </div>
            `
                  )
                  .join("")
            : `<p class="sub">No enrolled courses yet.</p>`;
        completionCard.innerHTML = head + skills;
    }
}

function hydrateProfile() {
    const view = document.getElementById("view-profile");
    if (!view || !profileData) return;

    paintStudentIdentity(profileData.name);

    const infoValues = view.querySelectorAll(".info > div");
    if (infoValues[1]) {
        infoValues[1].innerHTML = `<small>Email</small>${esc(profileData.email)}`;
    }
    if (infoValues[2]) {
        infoValues[2].innerHTML = `<small>Phone</small>${esc(profileData.phone || "Not set")}`;
    }
    if (infoValues[3] && profileData.createdAt) {
        const since = new Date(profileData.createdAt).toLocaleDateString(undefined, {
            month: "long",
            year: "numeric"
        });
        infoValues[3].innerHTML = `<small>Member since</small>${esc(since)}`;
    }

    const editBtn = view.querySelector(".profile-top button");
    if (editBtn) {
        editBtn.onclick = async () => {
            const nextName = window.prompt("Update your full name:", profileData.name);
            if (!nextName || nextName.trim().length < 2) return;
            try {
                const updated = await window.BX.api(
                    "PUT",
                    "/student/profile",
                    { name: nextName.trim() },
                    reqOpts
                );
                profileData = updated;
                studentUser.name = updated.name;
                localStorage.setItem("user", JSON.stringify(studentUser));
                paintStudentIdentity(updated.name);
                toast("Profile updated.");
            } catch (err) {
                toast(err.message || "Unable to update profile.");
            }
        };
    }
}

function hydrateSettings() {
    const view = document.getElementById("view-settings");
    if (!view || !settingsData) return;

    const keys = [
        "lessonReminders",
        "quizDueDates",
        "newCourseAnnouncements",
        "showAchievements"
    ];
    const boxes = [...view.querySelectorAll('.setrow input[type="checkbox"]')];
    boxes.forEach((box, idx) => {
        const key = keys[idx];
        if (key) {
            box.checked = Boolean(settingsData[key]);
        }
    });

    const saveBtn = view.querySelector("button.btn-primary");
    if (saveBtn) {
        saveBtn.onclick = async () => {
            const payload = {};
            keys.forEach((key, idx) => {
                payload[key] = Boolean(boxes[idx]?.checked);
            });
            try {
                settingsData = await window.BX.api("PUT", "/student/settings", payload, reqOpts);
                toast("Settings saved.");
            } catch (err) {
                toast(err.message || "Unable to save settings.");
            }
        };
    }
}


/* ==============================
   RENDER MY LEARNING
============================== */

function renderLearning() {
    const list = myCourses.filter(c =>
        tab === "done" ? c.progress === 100 : c.progress < 100
    );

    document.getElementById("learnList").innerHTML =
        list.length
            ? list
                  .map(
                      (c, i) => `
                <div class="card lcard">

                    ${courseThumbHtml(c, i)}

                    <div>
                        <h3>${esc(c.title)}</h3>

                        <small style="color:var(--muted)">
                            ${esc(c.next)} (${c.completedCount || 0}/${c.modules || 0} lessons)
                        </small>

                        <div class="bar">
                            <i data-w="${c.progress}"></i>
                        </div>

                        <span class="pct">
                            ${c.progress === 100 ? "Completed" : c.progress + "% complete"}
                        </span>
                    </div>

                    <div style="display:flex;gap:8px;flex-wrap:wrap">
                        <a class="btn btn-sm ${c.progress === 100 ? "btn-line" : "btn-primary"}"
                           href="/learn/${esc(c.id)}">
                            ${c.progress === 100 ? "Review Lessons" : "Continue Learning"}
                        </a>
                        ${
                            c.certificateId
                                ? `<a class="btn btn-sm btn-primary" href="#certificates">Certificate</a>`
                                : ""
                        }
                    </div>

                </div>
            `
                  )
                  .join("")
            : `
                <div class="card empty">
                    <b>${tab === "done" ? "No completed courses yet" : "No courses in progress"}</b>
                    ${tab === "done" ? "Finish a course to see it here." : "Explore courses to start learning."}
                </div>
            `;
}


/* ==============================
   RENDER EXPLORE COURSES
============================== */

function renderExplore() {
    const cats = [
        "All",
        ...new Set(catalog.map(c => c.category))
    ];

    document.getElementById("catChips").innerHTML =
        cats
            .map(
                c => `
            <button class="chip ${c === cat ? "on" : ""}" data-c="${esc(c)}">
                ${esc(c)}
            </button>
        `
            )
            .join("");

    const l = catalog.filter(c =>
        (cat === "All" || c.category === cat) &&
        (c.title + " " + c.category).toLowerCase().includes(q.toLowerCase())
    );

    document.getElementById("catalog").innerHTML =
        l.length
            ? l
                  .map(
                      (c, i) => `
                <article class="course">

                    ${courseThumbHtml(c, i)}

                    <h4><a href="/courses/${esc(c.id)}" style="color:inherit;text-decoration:none;">${esc(c.title)}</a></h4>

                    <small>
                        ${esc(c.level)}, ${c.modules} lessons${c.price > 0 ? ` · $${c.price}` : " · Free"}
                    </small>

                    <div class="foot">

                        <span class="tag">
                            ${esc(c.category)}
                        </span>

                        ${
                            c.enrolled
                                ? `<a class="btn btn-sm btn-done" href="/learn/${esc(c.id)}">Open Course</a>`
                                : `<button class="btn btn-sm btn-primary" data-e="${esc(c.id)}" data-title="${esc(c.title)}">Enroll</button>`
                        }

                    </div>

                </article>
            `
                  )
                  .join("")
            : `
                <div class="card empty" style="grid-column:1/-1">
                    <b>No courses match "${esc(q)}"</b>
                    Clear the search or choose another category.
                </div>
            `;
}


/* ==============================
   LEARNING & QUIZ INTERACTIONS
============================== */

document.getElementById("learnTabs").onclick = e => {
    const b = e.target.closest(".chip");
    if (!b) return;

    tab = b.dataset.f;
    document.querySelectorAll("#learnTabs .chip").forEach(x => {
        x.classList.toggle("on", x === b);
    });

    renderLearning();
    animate(document.getElementById("view-learning"));
};

document.getElementById("catChips").onclick = e => {
    const b = e.target.closest(".chip");
    if (!b) return;
    cat = b.dataset.c;
    renderExplore();
};

document.getElementById("catalog").onclick = async e => {
    const b = e.target.closest("[data-e]");
    if (!b) return;

    const courseId = b.dataset.e;
    const title = b.dataset.title || "course";
    b.disabled = true;

    try {
        await window.BX.api(
            "POST",
            `/student/courses/${encodeURIComponent(courseId)}/enroll`,
            {},
            reqOpts
        );
        await loadAllData();
        toast("Enrolled in " + title);
    } catch (err) {
        toast(err.message || "Unable to enroll.");
        b.disabled = false;
    }
};

document.addEventListener("click", async e => {
    const openCourse = e.target.closest("[data-open-course]");
    if (openCourse) {
        window.location.assign(`/learn/${encodeURIComponent(openCourse.dataset.openCourse)}`);
        return;
    }

    const quizBtn = e.target.closest("[data-quiz-start]");
    if (quizBtn) {
        const quiz = quizzesList.find(item => item.id === quizBtn.dataset.quizStart);
        if (quiz) openQuizModal(quiz);
        return;
    }

    const prevBtn = e.target.closest("[data-cert-preview]");
    if (prevBtn) {
        const cert = certificatesList.find(c => c.certId === prevBtn.dataset.certPreview);
        if (cert) openCertificatePreviewModal(cert);
        return;
    }

    const dlBtn = e.target.closest("[data-cert-download]");
    if (dlBtn) {
        await downloadCertificatePdf(dlBtn.dataset.certDownload);
    }
}, __sig);


/* ==============================
   SEARCH FUNCTIONALITY
============================== */

const si = document.querySelector(".search input");

si.addEventListener("input", () => {
    q = si.value;
    renderExplore();
});

si.addEventListener("keydown", e => {
    if (e.key === "Enter") {
        q = si.value;
        renderExplore();
        location.hash = "explore";
    }
});


/* ==============================
   PAGE TITLES
============================== */

const titles = {
    dashboard: "Student Dashboard",
    learning: "My Learning",
    explore: "Explore Courses",
    quizzes: "My Quizzes",
    certificates: "Certificates",
    achievements: "Achievements",
    progress: "My Progress",
    profile: "My Profile",
    settings: "Settings"
};


/* ==============================
   ANIMATIONS
============================== */

function animate(root) {
    if (!root) return;

    root.querySelectorAll("[data-w]").forEach(e => {
        e.style.width = "0";
    });

    root.querySelectorAll("[data-h]").forEach(e => {
        e.style.height = "0";
    });

    setTimeout(() => {
        root.querySelectorAll("[data-w]").forEach(e => {
            e.style.width = e.dataset.w + "%";
        });

        root.querySelectorAll("[data-h]").forEach(e => {
            e.style.height = e.dataset.h + "%";
        });

        root.querySelectorAll("[data-count]").forEach(e => {
            const to = +e.dataset.count;
            let n = 0;

            e.textContent = 0;
            if (to <= 0) return;

            const step = Math.max(1, Math.ceil(to / 25));
            const t = setInterval(() => {
                n = Math.min(to, n + step);
                e.textContent = n;

                if (n >= to) {
                    clearInterval(t);
                }
            }, 35);
        });
    }, 80);
}


/* ==============================
   PAGE ROUTING
============================== */

function route() {
    let id = location.hash.slice(1);

    if (!titles[id]) {
        id = "dashboard";
    }

    document.querySelectorAll(".view").forEach(v => {
        v.classList.toggle("active", v.id === "view-" + id);
    });

    document.querySelectorAll(".nav a[href^='#']").forEach(a => {
        const on = a.getAttribute("href") === "#" + id;
        a.classList.toggle("active", on);

        if (on) {
            a.setAttribute("aria-current", "page");
        } else {
            a.removeAttribute("aria-current");
        }
    });

    document.getElementById("pageTitle").textContent = titles[id];
    document.title = titles[id] + " | BridgeX";
    window.scrollTo(0, 0);

    animate(document.getElementById("view-" + id));
}


/* ==============================
   DATA LOAD & INITIALIZE
============================== */

async function loadAllData() {
    const [ov, mine, catList, qz, certs, prof, prefs] = await Promise.all([
        window.BX.api("GET", "/student/overview", undefined, reqOpts),
        window.BX.api("GET", "/student/courses/mine", undefined, reqOpts),
        window.BX.api("GET", "/student/courses/catalog", undefined, reqOpts),
        window.BX.api("GET", "/student/quizzes", undefined, reqOpts),
        window.BX.api("GET", "/student/certificates", undefined, reqOpts),
        window.BX.api("GET", "/student/profile", undefined, reqOpts),
        window.BX.api("GET", "/student/settings", undefined, reqOpts)
    ]);

    overview = ov;
    myCourses = mine;
    catalog = catList;
    quizzesList = qz;
    certificatesList = certs;
    profileData = prof;
    settingsData = prefs;

    hydrateDashboard();
    renderLearning();
    renderExplore();
    hydrateQuizzes();
    hydrateCertificates();
    hydrateProgress();
    hydrateProfile();
    hydrateSettings();
}

window.addEventListener("hashchange", () => {
    if (document.getElementById("view-dashboard")) route();
}, __sig);

if (_auth) {
    loadAllData()
        .then(() => route())
        .catch(err => {
            console.error(err);
            toast(err.message || "Unable to load student data.");
        });
}
})();


document.addEventListener("DOMContentLoaded", () => {
    if (!document.getElementById("coursesGrid")) return;

    // 1. Add animated background
    const bg = document.createElement("div");
    bg.className = "animated-bg";

    bg.innerHTML = `
        <div class="glow glow-one"></div>
        <div class="glow glow-two"></div>
        <div class="floating-shape shape-one"></div>
        <div class="floating-shape shape-two"></div>
        <div class="floating-shape shape-three"></div>
        <div class="floating-shape shape-four"></div>
    `;

    document.body.prepend(bg);


    // 2. Scroll reveal animation
    const revealElements = document.querySelectorAll(
        ".reveal, .reveal-left, .reveal-right"
    );

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("active");
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.15
    });

    revealElements.forEach(element => {
        observer.observe(element);
    });


    // 3. Course cards animation
    const cardObserver = new MutationObserver(() => {

        document.querySelectorAll(
            ".bx-course-card:not(.animated)"
        ).forEach((card, index) => {

            card.classList.add("animated");

            card.style.opacity = "0";
            card.style.transform = "translateY(35px)";

            card.style.transition =
                `opacity .7s ease ${index * 0.08}s,
                 transform .7s ease ${index * 0.08}s`;

            requestAnimationFrame(() => {
                card.style.opacity = "1";
                card.style.transform = "translateY(0)";
            });

        });

    });

    const grid = document.getElementById("coursesGrid");

    if (grid) {
        cardObserver.observe(grid, {
            childList: true,
            subtree: true
        });
    }


    // 4. Hero mouse movement effect
    const hero = document.querySelector(".bx-hero-banner");

    if (hero && window.matchMedia("(hover: hover)").matches) {
        hero.addEventListener("mousemove", (e) => {

            const rect = hero.getBoundingClientRect();

            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;

            hero.style.setProperty("--mouse-x", x * 15 + "px");
            hero.style.setProperty("--mouse-y", y * 15 + "px");

        });

        hero.addEventListener("mouseleave", () => {
            hero.style.setProperty("--mouse-x", "0px");
            hero.style.setProperty("--mouse-y", "0px");
        });
    }


    // 5. Button hover animation
    document.addEventListener("mouseover", (e) => {
        const button = e.target.closest(
            ".bx-course-btn, .bx-tab"
        );

        if (button) {
            button.style.transition = "all .3s ease";
        }
    });


    // 6. Smooth page entrance
    document.body.style.opacity = "0";

    requestAnimationFrame(() => {
        document.body.style.transition = "opacity .8s ease";
        document.body.style.opacity = "1";
    });


    // 7. Course catalog data & filters
    const countBadge = document.getElementById("courseCountBadge");
    const searchInput = document.getElementById("searchInput");
    const categoryFilter = document.getElementById("categoryFilter");
    const levelFilter = document.getElementById("levelFilter");
    const priceFilter = document.getElementById("priceFilter");
    const categoryPills = document.getElementById("categoryPills");

    const esc = (str) =>
        String(str ?? "").replace(/[&<>"']/g, (ch) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[ch]);

    const state = {
        q: "",
        category: "All",
        level: "All",
        price: "all",
        enrolledIds: new Set()
    };

    function renderPills(categories) {
        if (!categoryPills) return;
        const all = ["All", ...categories.map((c) => c.name)];
        categoryPills.innerHTML = all
            .map(
                (name) =>
                    `<button type="button" class="bx-tab ${
                        state.category === name ? "active" : ""
                    }" data-cat="${esc(name)}">${esc(name)}</button>`
            )
            .join("");
    }

    const FALLBACK_THUMB = `<div class="bx-course-thumb-fallback" style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(135deg,#172B3D,#3368A0);color:#ffffff;gap:6px;"><i class="fa-solid fa-graduation-cap" style="font-size:2rem;opacity:0.9;"></i><span style="font-size:12px;font-weight:700;letter-spacing:0.6px;opacity:0.85;">BRIDGEX COURSE</span></div>`;

    function renderCourses(items, total) {
        if (!grid) return;
        if (countBadge) {
            countBadge.textContent = `${total} Course${total === 1 ? "" : "s"} Available`;
        }
        if (!items.length) {
            grid.innerHTML = `
                <div class="bx-empty">
                    <i class="fa-solid fa-book-open"></i>
                    <p>No published courses match your filters right now.</p>
                </div>`;
            return;
        }
        const currentUser = window.BX?.auth?.getUser();
        grid.innerHTML = items
            .map((course) => {
                const priceLabel = course.price > 0 ? `$${course.price}` : "Free";
                const thumbHtml = course.thumbnail
                    ? `<img src="${esc(course.thumbnail)}" alt="${esc(course.title)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">${FALLBACK_THUMB.replace('display:flex;', 'display:none;')}`
                    : FALLBACK_THUMB;
                const isEnrolled = currentUser?.role === "student" && state.enrolledIds.has(course.id);
                const actionLabel = isEnrolled ? "Continue Learning" : "Enroll Now";
                const ratingHtml =
                    course.rating > 0
                        ? `<span><i class="fa-solid fa-star"></i>${course.rating} (${course.reviewCount || 0})</span>`
                        : `<span><i class="fa-regular fa-star"></i>New</span>`;

                return `
                    <article class="bx-course-card">
                        <a href="/courses/${esc(course.id)}" class="bx-course-image" style="display:block;text-decoration:none;">
                            ${thumbHtml}
                        </a>
                        <div class="bx-course-body">
                            <div class="bx-course-meta">
                                <span class="bx-badge bx-badge-mint" style="font-size:11px;padding:3px 9px;">${esc(course.category)}</span>
                                <span class="bx-level">${esc(course.level)}</span>
                                <span class="bx-price">${esc(priceLabel)}</span>
                            </div>
                            <h3><a href="/courses/${esc(course.id)}" style="color:inherit;text-decoration:none;">${esc(course.title)}</a></h3>
                            <p class="bx-course-description">${esc(course.description)}</p>
                            <div class="bx-course-details">
                                <span><i class="fa-solid fa-layer-group"></i>${course.lessons} Lessons</span>
                                <span><i class="fa-solid fa-users"></i>${course.enrollments} Enrolled</span>
                                ${ratingHtml}
                            </div>
                            <div class="bx-course-footer">
                                <span class="bx-instructor">By ${esc(course.instructor)}</span>
                                <div style="display:flex;gap:8px;align-items:center;">
                                    <a href="/courses/${esc(course.id)}" style="font-size:13px;font-weight:700;color:#3368A0;text-decoration:none;">Details</a>
                                    <button type="button" class="bx-course-btn" data-course-action="enroll" data-course-id="${esc(course.id)}" data-enrolled="${isEnrolled ? "1" : "0"}" style="border:none;cursor:pointer;">
                                        ${actionLabel} <i class="fa-solid fa-arrow-right"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </article>`;
            })
            .join("");
    }

    grid?.addEventListener("click", async (e) => {
        const btn = e.target.closest('[data-course-action="enroll"]');
        if (!btn) return;
        const courseId = btn.dataset.courseId;
        const isEnrolled = btn.dataset.enrolled === "1";
        const currentUser = window.BX?.auth?.getUser();
        const token = window.BX?.auth?.getToken();

        if (!currentUser || !token) {
            window.location.assign(
                `/login?role=student&redirect=${encodeURIComponent(`/courses/${courseId}`)}&enroll=${encodeURIComponent(courseId)}`
            );
            return;
        }
        if (currentUser.role !== "student") {
            window.alert("Please sign in with a Student account to enroll in courses.");
            return;
        }
        if (isEnrolled) {
            window.location.assign(`/learn/${encodeURIComponent(courseId)}`);
            return;
        }
        btn.disabled = true;
        try {
            await window.BX.api("POST", `/student/courses/${encodeURIComponent(courseId)}/enroll`);
            state.enrolledIds.add(courseId);
            window.location.assign(`/learn/${encodeURIComponent(courseId)}`);
        } catch (err) {
            if (String(err.message || "").toLowerCase().includes("already enrolled")) {
                window.location.assign(`/learn/${encodeURIComponent(courseId)}`);
                return;
            }
            window.alert(err.message || "Unable to complete enrollment.");
        } finally {
            btn.disabled = false;
        }
    });

    async function loadCourses() {
        if (!grid) return;
        try {
            const params = new URLSearchParams();
            if (state.q) params.set("q", state.q);
            if (state.category && state.category !== "All") params.set("category", state.category);
            if (state.level && state.level !== "All") params.set("level", state.level);
            if (state.price && state.price !== "all") params.set("price", state.price);
            params.set("limit", "50");

            const user = window.BX?.auth?.getUser();
            const token = window.BX?.auth?.getToken();
            const reqs = [
                window.BX.api("GET", `/courses?${params.toString()}`, undefined, { skipAuth: true })
            ];
            if (user?.role === "student" && token) {
                reqs.push(
                    window.BX.api("GET", "/student/courses/mine").catch(() => [])
                );
            }
            const [data, mine] = await Promise.all(reqs);
            if (Array.isArray(mine)) {
                state.enrolledIds = new Set(mine.map((m) => m.id));
            }
            renderCourses(data.items || [], data.total || 0);
        } catch (err) {
            if (countBadge) countBadge.textContent = "Courses unavailable";
            grid.innerHTML = `
                <div class="bx-empty">
                    <i class="fa-solid fa-circle-exclamation"></i>
                    <p>${esc(err.message || "Unable to load courses.")}</p>
                    <button type="button" class="bx-retry" id="bxRetryCourses">Try Again</button>
                </div>`;
            document.getElementById("bxRetryCourses")?.addEventListener("click", loadCourses);
        }
    }

    async function initCatalog() {
        let categories = [];
        try {
            categories = await window.BX.api("GET", "/categories", undefined, { skipAuth: true });
        } catch {
            categories = [];
        }
        if (categoryFilter) {
            categoryFilter.innerHTML =
                '<option value="All">All Categories</option>' +
                categories
                    .map((c) => `<option value="${esc(c.name)}">${esc(c.name)}</option>`)
                    .join("");
        }
        renderPills(categories);

        let searchTimer;
        searchInput?.addEventListener("input", () => {
            clearTimeout(searchTimer);
            searchTimer = setTimeout(() => {
                state.q = searchInput.value.trim();
                loadCourses();
            }, 250);
        });

        categoryFilter?.addEventListener("change", () => {
            state.category = categoryFilter.value;
            renderPills(categories);
            loadCourses();
        });

        levelFilter?.addEventListener("change", () => {
            state.level = levelFilter.value;
            loadCourses();
        });

        priceFilter?.addEventListener("change", () => {
            state.price = priceFilter.value;
            loadCourses();
        });

        categoryPills?.addEventListener("click", (e) => {
            const btn = e.target.closest(".bx-tab");
            if (!btn) return;
            state.category = btn.dataset.cat || "All";
            if (categoryFilter) categoryFilter.value = state.category;
            renderPills(categories);
            loadCourses();
        });

        loadCourses();
    }

    initCatalog();

}, { once: true });

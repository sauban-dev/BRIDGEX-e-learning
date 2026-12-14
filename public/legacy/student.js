
/* ==============================
   STUDENT INFORMATION
============================== */

const studentName = "Student Name";

const initials = studentName
    .split(" ")
    .map(w => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

document.querySelectorAll("[data-name]").forEach(e => {
    e.textContent = studentName;
});

document.querySelectorAll("[data-first]").forEach(e => {
    e.textContent = studentName.split(" ")[0];
});

document.querySelectorAll("[data-initials]").forEach(e => {
    e.textContent = initials;
});

document.getElementById("today").textContent =
    new Date().toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long"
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
            document.getElementById(mm).classList.remove("open");
            document.getElementById(bb).setAttribute("aria-expanded", "false");
        });

        menu.classList.toggle("open", open);
        btn.setAttribute("aria-expanded", open);
    };
});

document.addEventListener("click", () => {
    pairs.forEach(([bb, mm]) => {
        document.getElementById(mm).classList.remove("open");
        document.getElementById(bb).setAttribute("aria-expanded", "false");
    });
});


/* ==============================
   KEYBOARD SHORTCUTS
============================== */

document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
        toggleSb(false);
        document.body.click();
    }
});


/* ==============================
   WEEKLY LEARNING ACTIVITY
============================== */

const week = [
    ["Mon", 1.5],
    ["Tue", 2],
    ["Wed", 0.5],
    ["Thu", 2.5],
    ["Fri", 1],
    ["Sat", 1.5],
    ["Sun", 0.5]
];

const todayIdx = (new Date().getDay() + 6) % 7;

document.querySelectorAll(".chart").forEach(c => {
    week.forEach(([d, h], i) => {
        c.insertAdjacentHTML(
            "beforeend",
            `<div class="${i === todayIdx ? "today" : ""}" title="${h} hours">
                <i data-h="${h / 2.5 * 100}"></i>
                ${d}
            </div>`
        );
    });
});


/* ==============================
   TOAST NOTIFICATION
============================== */

function toast(msg) {
    const t = document.getElementById("toast");

    t.textContent = msg;
    t.classList.add("show");

    clearTimeout(t._t);

    t._t = setTimeout(() => {
        t.classList.remove("show");
    }, 2200);
}


/* ==============================
   COURSE COLORS
============================== */

const colors = [
    "linear-gradient(135deg,#3368A0,#66A3BF)",
    "linear-gradient(135deg,#66A3BF,#4f9a93)",
    "linear-gradient(135deg,#2a5686,#3368A0)",
    "linear-gradient(135deg,#4f9a93,#8fbfb7)"
];


/* ==============================
   MY ENROLLED COURSES
============================== */

const myCourses = [
    {
        t: "Python Foundations",
        p: 64,
        next: "Lesson 8: Functions and scope",
        tag: "</>"
    },
    {
        t: "Web Development Basics",
        p: 38,
        next: "Lesson 4: CSS layout with Flexbox",
        tag: "WEB"
    },
    {
        t: "Machine Learning Essentials",
        p: 12,
        next: "Lesson 2: What is a model?",
        tag: "AI"
    },
    {
        t: "Intro to Data Analysis",
        p: 100,
        next: "Completed 4 Nov 2026",
        tag: "DATA"
    }
];


/* ==============================
   COURSE CATALOG
============================== */

const catalog = [
    ["Python Foundations", "Programming", "Beginner", 12],
    ["Web Development Basics", "Web", "Beginner", 10],
    ["Intro to Data Analysis", "Data", "Beginner", 8],
    ["Machine Learning Essentials", "AI", "Intermediate", 14],
    ["JavaScript in Practice", "Web", "Intermediate", 12],
    ["React for Beginners", "Web", "Intermediate", 9],
    ["SQL and Databases", "Data", "Beginner", 7],
    ["Cybersecurity Basics", "Security", "Beginner", 8],
    ["Data Visualization", "Data", "Intermediate", 6],
    ["Git and GitHub", "Programming", "Beginner", 5],
    ["Intro to Cloud Computing", "Cloud", "Beginner", 8],
    ["Deep Learning Fundamentals", "AI", "Advanced", 16]
];

const enrolled = new Set(myCourses.map(c => c.t));

let cat = "All";
let q = "";
let tab = "progress";


/* ==============================
   RENDER MY LEARNING
============================== */

function renderLearning() {
    const list = myCourses.filter(c =>
        tab === "done" ? c.p === 100 : c.p < 100
    );

    document.getElementById("learnList").innerHTML =
        list.length
            ? list.map((c, i) => `
                <div class="card lcard">

                    <div class="thumb" style="background:${colors[i % 4]}">
                        ${c.tag}
                    </div>

                    <div>
                        <h3>${c.t}</h3>

                        <small style="color:var(--muted)">
                            ${c.next}
                        </small>

                        <div class="bar">
                            <i data-w="${c.p}"></i>
                        </div>

                        <span class="pct">
                            ${c.p === 100 ? "Completed" : c.p + "% complete"}
                        </span>
                    </div>

                    <button
                        class="btn btn-sm ${c.p === 100 ? "btn-line" : "btn-primary"}"
                        onclick="${c.p === 100
                            ? "location.hash='certificates'"
                            : "toast('Opening lesson...')"}">

                        ${c.p === 100 ? "View certificate" : "Continue"}

                    </button>

                </div>
            `).join("")
            : `
                <div class="card empty">
                    <b>No completed courses yet</b>
                    Finish a course to see it here.
                </div>
            `;
}


/* ==============================
   RENDER EXPLORE COURSES
============================== */

function renderExplore() {

    const cats = [
        "All",
        ...new Set(catalog.map(c => c[1]))
    ];

    document.getElementById("catChips").innerHTML =
        cats.map(c => `
            <button class="chip ${c === cat ? "on" : ""}" data-c="${c}">
                ${c}
            </button>
        `).join("");

    const l = catalog.filter(c =>
        (cat === "All" || c[1] === cat) &&
        (c[0] + " " + c[1]).toLowerCase().includes(q.toLowerCase())
    );

    document.getElementById("catalog").innerHTML =
        l.length
            ? l.map((c, i) => `
                <article class="course">

                    <div class="thumb" style="background:${colors[i % 4]}">
                        ${c[1].toUpperCase()}
                    </div>

                    <h4>${c[0]}</h4>

                    <small>
                        ${c[2]}, ${c[3]} modules
                    </small>

                    <div class="foot">

                        <span class="tag">
                            ${c[1]}
                        </span>

                        ${
                            enrolled.has(c[0])
                                ? '<span class="btn btn-sm btn-done">Enrolled</span>'
                                : `<button class="btn btn-sm btn-primary" data-e="${c[0]}">Enroll</button>`
                        }

                    </div>

                </article>
            `).join("")
            : `
                <div class="card empty" style="grid-column:1/-1">
                    <b>No courses match "${q.replace(/</g, "&lt;")}"</b>
                    Clear the search or choose another category.
                </div>
            `;
}


/* ==============================
   LEARNING TAB FILTERS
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


/* ==============================
   COURSE CATEGORY FILTERS
============================== */

document.getElementById("catChips").onclick = e => {
    const b = e.target.closest(".chip");

    if (!b) return;

    cat = b.dataset.c;

    renderExplore();
};


/* ==============================
   COURSE ENROLLMENT
============================== */

document.getElementById("catalog").onclick = e => {
    const b = e.target.closest("[data-e]");

    if (!b) return;

    enrolled.add(b.dataset.e);

    renderExplore();

    toast("Enrolled in " + b.dataset.e);
};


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

            const t = setInterval(() => {
                e.textContent = ++n;

                if (n >= to) {
                    clearInterval(t);
                }
            }, 70);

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
   INITIALIZE DASHBOARD
============================== */

renderLearning();

renderExplore();

window.addEventListener("hashchange", route);

route();

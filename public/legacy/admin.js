/* =========================================
   1. CONFIGURATION
========================================= */

const CONFIG = {
    baseUrl: "/api",
    tokenKey: "token",
    userKey: "user",
    signinUrl: "/login?role=admin",
    requiredRole: "admin",
    allowDemo: false
};

const token = localStorage.getItem(CONFIG.tokenKey);

let user = null;

try {
    user = JSON.parse(
        localStorage.getItem(CONFIG.userKey) || "null"
    );
} catch (e) {}

let demo = false;

if (!token || !user || user.role !== CONFIG.requiredRole) {
    if (CONFIG.allowDemo) {
        demo = true;

        user = {
            id: "a1",
            name: "Admin User",
            email: "admin@bridgex.com",
            role: "admin"
        };
    } else {
        location.replace(CONFIG.signinUrl);
    }
}


/* =========================================
   2. DEMO DATA
========================================= */

const days = n =>
    new Date(Date.now() - n * 864e5).toISOString();

const CATS = [
    "Web Development",
    "Data Science",
    "UI/UX Design",
    "Cloud & DevOps",
    "Business & Strategy",
    "AI & Machine Learning",
    "Cybersecurity",
    "Mobile Engineering"
];

const D = {};

(function () {

    const fn = [
        "Aisha", "Rohan", "Meera", "Arjun",
        "Fathima", "Kiran", "Sneha", "Hari",
        "Nadia", "Vishnu", "Anjali", "Imran",
        "Divya", "Jacob"
    ];

    const ln = [
        "Rahman", "Nair", "Thomas", "Das",
        "Noor", "Menon", "Pillai", "Krishnan"
    ];

    // Categories
    D.categories = CATS.map((name, i) => ({
        id: "k" + i,
        name
    }));

    // Instructors
    D.instructors = [
        "Dr. Priya Menon",
        "Arun Kumar",
        "Sara Thomas",
        "Vikram Rao",
        "Leena Joseph",
        "Faisal Ahmed",
        "Neha Kapoor",
        "Mathew Philip"
    ].map((name, i) => ({
        id: "i" + i,
        name,
        email: name
            .toLowerCase()
            .replace(/[^a-z ]/g, "")
            .replace(/ +/g, ".") + "@bridgex.com",
        active: i !== 6,
        canCreate: i !== 5,
        createdAt: days(330 - i * 35)
    }));

    // Students
    D.students = Array.from({ length: 28 }, (_, i) => {

        const name = fn[i % 14] + " " + ln[(i * 3) % 8];

        return {
            id: "s" + i,
            name,
            email: name
                .toLowerCase()
                .replace(" ", ".") +
                (i > 13 ? i : "") +
                "@example.com",
            active: i % 9 !== 4,
            createdAt: days(200 - i * 6)
        };
    });

    // Course information
    const T = [
        ["Python Foundations", 1],
        ["Responsive Web Design", 0],
        ["React for Beginners", 0],
        ["Machine Learning Essentials", 5],
        ["Figma UX Basics", 2],
        ["AWS Cloud Practitioner", 3],
        ["Ethical Hacking 101", 6],
        ["Android with Kotlin", 7],
        ["Business Analytics", 4],
        ["Deep Learning Basics", 5],
        ["Docker and Kubernetes", 3],
        ["SQL for Data Science", 1],
        ["Intro to Cybersecurity", 6],
        ["Product Strategy", 4]
    ];

    const st = [
        "published",
        "published",
        "published",
        "published",
        "pending",
        "published",
        "pending",
        "published",
        "draft",
        "published",
        "pending",
        "rejected",
        "published",
        "pending"
    ];

    // Courses
    D.courses = T.map((course, i) => ({
        id: "c" + i,
        title: course[0],
        description: "A practical, project-based course on " + course[0] + ".",
        categoryId: "k" + course[1],
        instructorId: "i" + (i % 8),
        level: ["Beginner", "Intermediate", "Advanced"][i % 3],
        status: st[i],
        submittedAt: days(5 + i * 8),
        thumbnail: "",
        rejectionReason: st[i] === "rejected"
            ? "The curriculum is missing lesson videos."
            : ""
    }));

    // Enrollments
    const pub = D.courses.filter(
        course => course.status === "published"
    );

    D.enrollments = [];

    D.students.forEach((student, i) => {

        [0, 1].forEach(k => {

            const course = pub[(i + k * 3) % pub.length];

            const progress = [
                100, 64, 38, 12, 88,
                100, 45, 72, 20, 100
            ][(i * 3 + k) % 10];

            D.enrollments.push({
                id: "e" + D.enrollments.length,
                studentId: student.id,
                courseId: course.id,
                progress,
                status: progress === 100
                    ? "completed"
                    : "in-progress",
                enrolledAt: days(3 + (i * 5 + k * 11) % 150)
            });
        });
    });

    // Quizzes
    D.quizzes = pub.slice(0, 6).map((course, i) => ({
        id: "q" + i,
        title: course.title + " Quiz",
        courseId: course.id,
        questions: 6 + i,
        passScore: 60
    }));

    // Quiz attempts
    D.attempts = [];

    D.quizzes.forEach((quiz, qi) => {

        D.students.slice(qi, qi + 7).forEach((student, k) => {

            D.attempts.push({
                quizId: quiz.id,
                studentId: student.id,
                score: [8, 5, 9, 4, 10, 6, 7][k],
                total: 10,
                createdAt: days(k * 4 + qi)
            });
        });
    });

    // Certificates
    D.certificates = D.enrollments
        .filter(enrollment => enrollment.status === "completed")
        .map((enrollment, i) => ({
            id: "BX-" + (20400 + i),
            studentId: enrollment.studentId,
            courseId: enrollment.courseId,
            issuedAt: days(2 + i * 5),
            status: "valid"
        }));

    // Reviews
    const cm = [
        "Clear explanations and great projects.",
        "Good pace but more examples would help.",
        "Excellent instructor, learned a lot!",
        "Some videos felt rushed.",
        "This is spam, buy cheap followers at example.biz",
        "Loved the live coding walkthroughs."
    ];

    D.reviews = D.enrollments
        .filter((enrollment, i) => i % 3 === 0)
        .slice(0, 18)
        .map((enrollment, i) => ({
            id: "r" + i,
            studentId: enrollment.studentId,
            courseId: enrollment.courseId,
            rating: [5, 4, 5, 3, 1, 5][i % 6],
            comment: cm[i % 6],
            createdAt: days(i * 4 + 1),
            hidden: false,
            audit: []
        }));

    // Inquiries
    D.inquiries = [
        ["Rahul Verma", "rahul@mail.com", "Course access issue", "I cannot open my enrolled course after payment."],
        ["Sofia Khan", "sofia@mail.com", "Partnership", "We would like to partner on corporate training."],
        ["Tom Lee", "tom@mail.com", "Certificate error", "My name is misspelled on my certificate."],
        ["Anita Roy", "anita@mail.com", "Become an instructor", "How can I apply to teach on BridgeX?"],
        ["Ben Carter", "ben@mail.com", "Refund", "Please share the refund policy."],
        ["Lina Park", "lina@mail.com", "Feedback", "Great platform, thank you!"],
        ["Omar Ali", "omar@mail.com", "Login problem", "Password reset email is not arriving."],
        ["Maya Das", "maya@mail.com", "Course suggestion", "Please add a Rust course."],
        ["Evan Wu", "evan@mail.com", "Bug report", "Quiz page freezes on mobile."]
    ].map((item, i) => ({
        id: "m" + i,
        name: item[0],
        email: item[1],
        subject: item[2],
        message: item[3],
        createdAt: days(i * 2),
        status: [
            "new", "new", "in-progress",
            "resolved", "new", "resolved",
            "in-progress", "new", "resolved"
        ][i]
    }));

    // Activity logs
    const ty = [
        "Student registration",
        "Enrollment",
        "Course submission",
        "Quiz submission",
        "Certificate generation",
        "Instructor registration",
        "Course approval",
        "Admin action"
    ];

    D.logs = Array.from({ length: 42 }, (_, i) => ({

        id: "l" + i,
        type: ty[i % 8],

        actor: i % 8 === 7 || i % 8 === 6
            ? "Admin User"
            : (
                i % 8 === 5 || i % 8 === 2
                    ? D.instructors[i % 8].name
                    : D.students[i % 28].name
            ),

        details: [
            "Registered a new account",
            "Enrolled in " + D.courses[i % 5].title,
            "Submitted " + D.courses[(i + 4) % 14].title + " for review",
            "Submitted quiz for " + D.courses[i % 5].title,
            "Certificate issued for " + D.courses[i % 5].title,
            "Registered as an instructor",
            "Approved " + D.courses[i % 5].title,
            "Updated platform settings"
        ][i % 8],

        createdAt: days(i * 1.5)
    }));

    // Platform settings
    D.settings = {
        allowRegistrations: true,
        requireApproval: true,
        emailNotifications: true,
        maintenanceMode: false
    };

})();


/* =========================================
   3. DATA HELPERS
========================================= */

const cName = id =>
    D.categories.find(c => c.id === id)?.name || "Uncategorised";

const iName = id =>
    D.instructors.find(i => i.id === id)?.name || "Unknown";

const sName = id =>
    D.students.find(s => s.id === id)?.name || "Unknown";

const cT = id =>
    D.courses.find(c => c.id === id)?.title || "Deleted course";

const avg = arr =>
    arr.length
        ? Math.round(arr.reduce((x, y) => x + y, 0) / arr.length)
        : 0;

const dlog = (type, details) => {

    D.logs.unshift({
        id: "l" + Date.now() + Math.random(),
        type,
        actor: user.name,
        details,
        createdAt: new Date().toISOString()
    });

};


/* =========================================
   4. DASHBOARD DATA VIEWS
========================================= */

const VIEWS = {

    students: () => D.students.map(student => {

        const enrollments = D.enrollments.filter(
            e => e.studentId === student.id
        );

        return {
            ...student,
            status: student.active ? "active" : "inactive",
            enrolled: enrollments.length,
            avgProgress: avg(
                enrollments.map(e => e.progress)
            )
        };
    }),

    instructors: () => D.instructors.map(instructor => {

        const courses = D.courses.filter(
            c => c.instructorId === instructor.id
        );

        return {
            ...instructor,
            status: instructor.active ? "active" : "inactive",
            courses: courses.length,
            students: D.enrollments.filter(
                e => courses.some(c => c.id === e.courseId)
            ).length
        };
    }),

    courses: () => D.courses.map(course => ({
        ...course,
        instructor: iName(course.instructorId),
        category: cName(course.categoryId),
        enrollments: D.enrollments.filter(
            e => e.courseId === course.id
        ).length
    })),

    enrollments: () => D.enrollments.map(enrollment => ({
        ...enrollment,
        student: sName(enrollment.studentId),
        course: cT(enrollment.courseId),
        instructor: iName(
            D.courses.find(c => c.id === enrollment.courseId)?.instructorId
        )
    })),

    quizzes: () => D.quizzes.map(quiz => {

        const attempts = D.attempts.filter(
            attempt => attempt.quizId === quiz.id
        );

        return {
            ...quiz,
            course: cT(quiz.courseId),
            instructor: iName(
                D.courses.find(c => c.id === quiz.courseId)?.instructorId
            ),
            attempts: attempts.length,

            avgScore: avg(
                attempts.map(a => a.score / a.total * 100)
            ),

            passRate: avg(
                attempts.map(a =>
                    a.score / a.total * 100 >= quiz.passScore ? 100 : 0
                )
            )
        };
    }),

    certificates: () => D.certificates.map(certificate => ({
        ...certificate,
        certId: certificate.id,
        student: sName(certificate.studentId),
        course: cT(certificate.courseId)
    })),

    reviews: () => D.reviews.map(review => ({
        ...review,
        student: sName(review.studentId),
        course: cT(review.courseId),
        status: review.hidden ? "hidden" : "visible"
    })),

    inquiries: () => D.inquiries,

    logs: () => D.logs,

    categories: () => D.categories.map(category => ({
        ...category,
        courses: D.courses.filter(
            course => course.categoryId === category.id
        ).length
    }))

};

/* =========================================
   5. DEMO API ROUTES
========================================= */

function demoRoute(m, p, b) {
    const [path, queryString] = p.split("?");

    const q = Object.fromEntries(
        new URLSearchParams(queryString || "")
    );

    const seg = path.replace("/admin/", "").split("/");
    const res = seg[0];
    const id = seg[1];
    const act = seg[2];

    const fail = msg => {
        throw new Error(msg);
    };

    if (res === "stats") {
        return {
            totalStudents: D.students.length,
            totalInstructors: D.instructors.length,
            totalCourses: D.courses.length,
            publishedCourses: D.courses.filter(c => c.status === "published").length,
            pendingApprovals: D.courses.filter(c => c.status === "pending").length,
            totalEnrollments: D.enrollments.length,
            certificatesIssued: D.certificates.length,
            totalReviews: D.reviews.length,
            newInquiries: D.inquiries.filter(i => i.status === "new").length
        };
    }

    if (res === "analytics") {
        const L = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

        const top = VIEWS.courses()
            .sort((a, b) => b.enrollments - a.enrollments)
            .slice(0, 6);

        return {
            studentGrowth: {
                labels: L,
                data: [40, 58, 77, 95, 112, D.students.length * 4]
            },

            instructorGrowth: {
                labels: L,
                data: [3, 4, 5, 6, 7, 8]
            },

            enrollmentsMonthly: {
                labels: L,
                data: [22, 35, 48, 61, 74, 88]
            },

            popular: {
                labels: top.map(c => c.title),
                data: top.map(c => c.enrollments)
            },

            completion: {
                labels: top.map(c => c.title),
                data: top.map(c =>
                    avg(
                        D.enrollments
                            .filter(e => e.courseId === c.id)
                            .map(e => e.status === "completed" ? 100 : 0)
                    )
                )
            },

            categories: {
                labels: CATS,
                data: CATS.map((_, i) =>
                    D.courses.filter(c => c.categoryId === "k" + i).length
                )
            },

            activity: {
                labels: L,
                data: [120, 168, 210, 244, 290, 336]
            }
        };
    }

    if (res === "profile") {
        if (id === "password") {
            if (!b.current || b.current.length < 4) {
                fail("Current password is incorrect.");
            }

            return { ok: true };
        }

        if (m === "PUT") {
            Object.assign(user, { name: b.name });
            dlog("Admin action", "Updated admin profile");
        }

        return user;
    }

    if (res === "settings") {
        if (m === "PUT") {
            Object.assign(D.settings, b);
            dlog("Admin action", "Updated platform settings");
        }

        return D.settings;
    }

    if (res === "users" && m === "GET") {
        const u =
            D.students.find(x => x.id === id) ||
            D.instructors.find(x => x.id === id);

        if (!u) fail("User not found.");

        const isS = id[0] === "s";

        const v = (isS ? VIEWS.students : VIEWS.instructors)
            ().find(x => x.id === id);

        return {
            user: {
                ...v,
                role: isS ? "student" : "instructor"
            },

            enrollments: isS
                ? VIEWS.enrollments().filter(e => e.studentId === id)
                : [],

            courses: isS
                ? []
                : VIEWS.courses().filter(c => c.instructorId === id),

            reviews: isS
                ? VIEWS.reviews().filter(r => r.studentId === id)
                : []
        };
    }

    if (res === "users" && act === "status") {
        const u =
            D.students.find(x => x.id === id) ||
            D.instructors.find(x => x.id === id);

        u.active = !!b.active;

        dlog(
            "Admin action",
            (b.active ? "Activated " : "Deactivated ") + u.name
        );

        return { ok: true };
    }

    if (res === "instructors" && act === "access") {
        const u = D.instructors.find(x => x.id === id);

        u.canCreate = !!b.canCreate;

        dlog(
            "Admin action",
            (b.canCreate ? "Granted" : "Revoked") +
            " course creation access for " + u.name
        );

        return { ok: true };
    }

    if (res === "students" && m === "POST") {
        if (
            D.students.concat(D.instructors)
                .some(s => s.email === b.email.toLowerCase())
        ) {
            fail("A user with this email already exists.");
        }

        const s = {
            id: "s" + Date.now(),
            name: b.name,
            email: b.email.toLowerCase(),
            active: true,
            createdAt: new Date().toISOString()
        };

        D.students.unshift(s);

        dlog("Student registration", "Admin registered " + s.name);

        return s;
    }

    if (res === "courses" && id) {
        const c = D.courses.find(x => x.id === id);

        if (!c) fail("Course not found.");

        if (m === "DELETE") {
            D.courses = D.courses.filter(x => x.id !== id);
            D.enrollments = D.enrollments.filter(e => e.courseId !== id);

            dlog("Admin action", "Deleted course " + c.title);

            return { ok: true };
        }

        if (m === "PUT") {
            if (!b.title || b.title.trim().length < 3) {
                fail("Title must be at least 3 characters.");
            }

            Object.assign(c, {
                title: b.title.trim(),
                description: b.description,
                level: b.level,
                categoryId: b.categoryId
            });

            dlog("Admin action", "Edited course " + c.title);

            return c;
        }

        if (act === "approve") {
            if (c.status !== "pending") {
                fail("Only pending courses can be approved.");
            }

            c.status = "published";
            c.rejectionReason = "";

            dlog("Course approval", "Approved " + c.title);
        }

        if (act === "reject") {
            if (c.status !== "pending") {
                fail("Only pending courses can be rejected.");
            }

            if (!b.reason || b.reason.trim().length < 10) {
                fail("Give a reason of at least 10 characters.");
            }

            c.status = "rejected";
            c.rejectionReason = b.reason.trim();

            dlog(
                "Course approval",
                "Rejected " + c.title + ": " + c.rejectionReason
            );
        }

        if (act === "publish") {
            if (c.status !== "draft") {
                fail("Only draft courses can be published.");
            }

            c.status = "published";

            dlog("Admin action", "Published " + c.title);
        }

        if (act === "unpublish") {
            if (c.status !== "published") {
                fail("Only published courses can be unpublished.");
            }

            c.status = "draft";

            dlog("Admin action", "Unpublished " + c.title);
        }

        return c;
    }

    if (res === "categories" && m !== "GET") {
        const nm = (b?.name || "").trim();

        if (m !== "DELETE") {
            if (nm.length < 2) {
                fail("Category name must be at least 2 characters.");
            }

            if (
                D.categories.some(
                    c => c.name.toLowerCase() === nm.toLowerCase() &&
                    c.id !== id
                )
            ) {
                fail("A category with this name already exists.");
            }
        }

        if (m === "POST") {
            D.categories.push({
                id: "k" + Date.now(),
                name: nm
            });

            dlog("Admin action", "Created category " + nm);
        } else {
            const c = D.categories.find(x => x.id === id);

            if (m === "PUT") {
                c.name = nm;

                dlog("Admin action", "Renamed category to " + nm);
            } else {
                if (D.courses.some(x => x.categoryId === id)) {
                    fail("This category has courses. Move or delete them first.");
                }

                D.categories = D.categories.filter(x => x.id !== id);

                dlog("Admin action", "Deleted category " + c.name);
            }
        }

        return { ok: true };
    }

    if (res === "quizzes" && act === "attempts") {
        return D.attempts
            .filter(a => a.quizId === id)
            .map(a => ({
                student: sName(a.studentId),
                score: a.score,
                total: a.total,
                passed:
                    a.score / a.total * 100 >=
                    D.quizzes.find(x => x.id === id).passScore,
                date: a.createdAt
            }));
    }

    if (res === "certificates" && act === "verify") {
        const c = VIEWS.certificates().find(x => x.id === id);

        return c
            ? { valid: c.status === "valid", certificate: c }
            : { valid: false };
    }

    if (res === "certificates" && act === "status") {
        const c = D.certificates.find(x => x.id === id);

        c.status = b.status;

        dlog(
            "Admin action",
            (b.status === "revoked" ? "Revoked" : "Restored") +
            " certificate " + id
        );

        return { ok: true };
    }

    if (res === "reviews" && act === "audit") {
        return D.reviews.find(r => r.id === id).audit;
    }

    if (res === "reviews" && act === "moderate") {
        const r = D.reviews.find(x => x.id === id);

        if (b.hidden && (!b.reason || b.reason.trim().length < 5)) {
            fail("Give a reason of at least 5 characters.");
        }

        r.hidden = !!b.hidden;

        r.audit.unshift({
            admin: user.name,
            action: b.hidden ? "Hidden" : "Restored",
            reason: b.reason || "",
            at: new Date().toISOString()
        });

        dlog(
            "Admin action",
            (b.hidden ? "Hid" : "Restored") +
            " a review on " + cT(r.courseId)
        );

        return { ok: true };
    }

    if (res === "inquiries" && m === "PATCH") {
        if (!["new", "in-progress", "resolved"].includes(b.status)) {
            fail("Invalid status.");
        }

        const i = D.inquiries.find(x => x.id === id);

        i.status = b.status;

        dlog(
            "Admin action",
            "Marked inquiry \"" + i.subject + "\" as " + b.status
        );

        return { ok: true };
    }

    if (m === "GET" && VIEWS[res]) {
        let rows = VIEWS[res]();

        if (q.q) {
            const k = q.q.toLowerCase();

            rows = rows.filter(r =>
                [
                    r.name,
                    r.email,
                    r.title,
                    r.student,
                    r.course,
                    r.instructor,
                    r.subject,
                    r.details,
                    r.certId,
                    r.actor,
                    r.comment,
                    r.message
                ].join(" ").toLowerCase().includes(k)
            );
        }

        ["status", "category", "rating", "type", "level"].forEach(f => {
            if (q[f]) {
                rows = rows.filter(r => String(r[f]) === q[f]);
            }
        });

        const dk = [
            "createdAt",
            "submittedAt",
            "enrolledAt",
            "issuedAt"
        ].find(k => rows[0] && rows[0][k]);

        if (dk) {
            rows = [...rows].sort(
                (a, b) => new Date(b[dk]) - new Date(a[dk])
            );
        }

        const l = +q.limit || 10;
        const pg = +q.page || 1;

        return {
            items: rows.slice((pg - 1) * l, pg * l),
            total: rows.length
        };
    }

    fail("Unknown endpoint " + p);
}


/* =========================================
   6. API FUNCTION
========================================= */

async function api(method, path, body) {
    if (demo) {
        await new Promise(r => setTimeout(r, 350));

        return demoRoute(method, path, body);
    }

    const r = await fetch(CONFIG.baseUrl + path, {
        method,

        headers: {
            Authorization: "Bearer " + token,
            ...(body ? { "Content-Type": "application/json" } : {})
        },

        body: body ? JSON.stringify(body) : undefined
    });

    if (r.status === 401 || r.status === 403) {
        location.replace(CONFIG.signinUrl);

        throw new Error("You are not authorised to view this page.");
    }

    if (!r.ok) {
        throw new Error(
            (await r.json().catch(() => ({}))).message ||
            "Request failed (" + r.status + ")"
        );
    }

    return r.status === 204 ? {} : r.json();
}


/* =========================================
   7. GENERAL UI HELPERS
========================================= */

const $ = s => document.querySelector(s);

const esc = s =>
    String(s ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[c]));

const ic = n =>
    `<svg class="i"><use href="#${n}"/></svg>`;

const stars = n => {
    n = Math.round(n || 0);

    return "★".repeat(n) + "☆".repeat(5 - n);
};

const fdate = d =>
    new Date(d).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

const ftime = d =>
    new Date(d).toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
    });

const inits = n =>
    String(n || "?")
        .split(" ")
        .map(w => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

const LABEL = {
    published: "Published",
    draft: "Draft",
    pending: "Pending",
    rejected: "Rejected",
    active: "Active",
    inactive: "Inactive",
    completed: "Completed",
    "in-progress": "In progress",
    new: "New",
    resolved: "Resolved",
    valid: "Valid",
    revoked: "Revoked",
    hidden: "Hidden",
    visible: "Visible",
    passed: "Passed",
    failed: "Failed"
};

const pill = s =>
    `<span class="st ${s}">${LABEL[s] || s}</span>`;

const who = (n, sub) =>
    `<div class="who">
        <span class="avatar">${esc(inits(n))}</span>
        <div>
            <b>${esc(n)}</b>
            ${sub ? `<small>${esc(sub)}</small>` : ""}
        </div>
    </div>`;

const bar = p =>
    `<div style="display:flex;align-items:center;gap:8px">
        <div class="bar" style="width:90px">
            <i style="width:${p}%"></i>
        </div>
        <small>${p}%</small>
    </div>`;

const thumb = c =>
    c.thumbnail
        ? `<img class="tn" src="${esc(c.thumbnail)}" alt="">`
        : `<span class="tn">${esc(inits(c.title))}</span>`;

const ib = (act, id, icon, label, cls = "", extra = "") =>
    `<button class="iconb ${cls}" data-act="${act}" data-id="${id}" ${extra}
        aria-label="${label}" title="${label}">
        ${ic(icon)}
    </button>`;

const tb = (act, id, label, extra = "") =>
    `<button class="btn btn-line btn-sm" data-act="${act}" data-id="${id}" ${extra}>
        ${label}
    </button>`;

function toast(msg, bad) {
    const t = $("#toast");

    t.textContent = msg;
    t.style.background = bad ? "#b3402f" : "";
    t.classList.add("show");

    clearTimeout(t._t);

    t._t = setTimeout(
        () => t.classList.remove("show"),
        2800
    );
}

const sk = (n, h) =>
    Array.from(
        { length: n },
        () => `<div class="skel" style="height:${h}px"></div>`
    ).join("");

const empty = (t, s) =>
    `<div class="empty"><b>${t}</b>${s}</div>`;

const head = (t, s, act = "") =>
    `<div class="pg-head">
        <div>
            <h1>${t}</h1>
            <p>${s}</p>
        </div>
        ${act}
    </div>`;

function modal(html, wide) {
    const bg = document.createElement("div");

    bg.className = "modal-bg";

    bg.innerHTML = `
        <div class="modal ${wide ? "wide" : ""}"
            role="dialog"
            aria-modal="true">
            ${html}
        </div>`;

    bg.addEventListener("click", e => {
        if (
            e.target === bg ||
            e.target.closest("[data-close]")
        ) {
            bg.remove();
        }
    });

    document.body.appendChild(bg);

    return bg;
}

function confirmDlg(title, text, ok, danger = true) {
    return new Promise(res => {
        const m = modal(`
            <h2>${title}</h2>
            <p class="sub" style="margin:8px 0 0">${text}</p>

            <div class="acts" style="justify-content:flex-end;margin-top:22px">
                <button class="btn btn-line btn-sm" data-close>
                    Cancel
                </button>

                <button class="btn btn-sm ${danger ? "btn-danger" : "btn-primary"}"
                    id="okb">
                    ${ok}
                </button>
            </div>
        `);

        const ob = new MutationObserver(() => {
            if (!m.isConnected) {
                ob.disconnect();
                res(false);
            }
        });

        m.querySelector("#okb").onclick = () => {
            ob.disconnect();
            m.remove();
            res(true);
        };

        ob.observe(document.body, { childList: true });
    });
}

function promptDlg(title, text, label, min, ok) {
    return new Promise(res => {
        const m = modal(`
            <h2>${title}</h2>
            <p class="sub" style="margin:8px 0 14px">${text}</p>

            <label class="lab" for="pv">${label}</label>

            <textarea class="input" id="pv"></textarea>

            <div class="err" id="pe"></div>

            <div class="acts" style="justify-content:flex-end;margin-top:18px">
                <button class="btn btn-line btn-sm" data-close>
                    Cancel
                </button>

                <button class="btn btn-danger btn-sm" id="pok">
                    ${ok}
                </button>
            </div>
        `);

        const ob = new MutationObserver(() => {
            if (!m.isConnected) {
                ob.disconnect();
                res(null);
            }
        });

        m.querySelector("#pok").onclick = () => {
            const v = m.querySelector("#pv").value.trim();

            if (v.length < min) {
                m.querySelector("#pe").textContent =
                    `Enter at least ${min} characters.`;

                return;
            }

            ob.disconnect();
            m.remove();
            res(v);
        };

        ob.observe(document.body, { childList: true });
    });
}


/* =========================================
   8. CHARTS AND UTILITIES
========================================= */

let charts = [];

function chart(id, type, d, o = {}) {
    const el = document.getElementById(id);

    if (!el) return;

    if (!window.Chart) {
        el.parentNode.innerHTML =
            '<div class="empty">Charts could not load. Check your internet connection.</div>';

        return;
    }

    const line = type === "line";
    const dn = type === "doughnut";

    const pal = [
        "#3368A0",
        "#66A3BF",
        "#C8DFDB",
        "#2a5686",
        "#8fbfb7",
        "#4f9a93",
        "#a9c6dd",
        "#1d4a54"
    ];

    charts.push(
        new Chart(el, {
            type,

            data: {
                labels: d.labels,

                datasets: [{
                    data: d.data,

                    backgroundColor: dn
                        ? pal
                        : line
                            ? "rgba(102,163,191,.25)"
                            : (o.bg || "#66A3BF"),

                    borderColor: "#3368A0",
                    borderWidth: line ? 3 : 0,
                    borderRadius: 8,
                    tension: 0.35,
                    fill: line,
                    pointRadius: 4,
                    pointBackgroundColor: "#3368A0"
                }]
            },

            options: {
                indexAxis: o.h ? "y" : "x",
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: dn,
                        position: "bottom"
                    }
                },

                scales: dn
                    ? {}
                    : {
                        y: {
                            beginAtZero: true,
                            max: o.max,
                            grid: { color: "#eee8da" }
                        },

                        x: {
                            grid: { display: false }
                        }
                    }
            }
        })
    );
}

function countUp() {
    document.querySelectorAll("[data-count]").forEach(e => {
        const to = +e.dataset.count;

        let n = 0;

        const step = Math.max(1, Math.ceil(to / 25));

        const t = setInterval(() => {
            n = Math.min(to, n + step);

            e.textContent = n;

            if (n >= to) {
                clearInterval(t);
            }
        }, 35);
    });
}

const qs = o =>
    new URLSearchParams(
        Object.fromEntries(
            Object.entries(o).filter(
                ([k, v]) => v !== "" && v != null && v !== "all"
            )
        )
    ).toString();

let CATLIST = [];
let COURSELIST = [];


/* =========================================
   9. MANAGED LIST PAGES
========================================= */

const ST = [
    ["all", "All statuses"],
    ["active", "Active"],
    ["inactive", "Inactive"]
];

const CST = [
    ["all", "All statuses"],
    ["pending", "Pending"],
    ["published", "Published"],
    ["draft", "Draft"],
    ["rejected", "Rejected"]
];

const courseRow = c =>
    `<tr>
        <td>
            <div class="who">
                ${thumb(c)}
                <div><b>${esc(c.title)}</b></div>
            </div>
        </td>

        <td>${esc(c.instructor)}</td>
        <td>${esc(c.category)}</td>
        <td>${esc(c.level)}</td>
        <td>${c.enrollments}</td>
        <td>${fdate(c.submittedAt)}</td>
        <td>${pill(c.status)}</td>

        <td>
            <div class="acts">
                ${ib("cview", c.id, "eye", "View course")}
                ${ib("cedit", c.id, "edit", "Edit course")}

                ${c.status === "pending"
                    ? tb("capprove", c.id, "Approve") +
                      tb("creject", c.id, "Reject")
                    : ""}

                ${c.status === "published"
                    ? tb("cunpub", c.id, "Unpublish")
                    : ""}

                ${c.status === "draft"
                    ? tb("cpub", c.id, "Publish")
                    : ""}

                ${ib("cdel", c.id, "trash", "Delete course", "del")}
            </div>
        </td>
    </tr>`;

const PAGES = {

    students: {
        title: "Student Management",
        sub: "All registered students.",
        ep: "/admin/students",

        btn: `<button class="btn btn-primary" data-act="regstudent">
            ${ic("plus")}Register student
        </button>`,

        f: [["status", ST]],

        cols: [
            "Student", "Email", "Courses",
            "Avg progress", "Joined", "Status", "Actions"
        ],

        row: s => `
            <tr>
                <td>${who(s.name)}</td>
                <td>${esc(s.email)}</td>
                <td>${s.enrolled}</td>
                <td>${bar(s.avgProgress)}</td>
                <td>${fdate(s.createdAt)}</td>
                <td>${pill(s.status)}</td>
                <td>
                    <div class="acts">
                        ${ib("uview", s.id, "eye", "View profile")}
                        ${tb(
                            "utoggle",
                            s.id,
                            s.active ? "Deactivate" : "Activate",
                            `data-to="${s.active ? 0 : 1}" data-name="${esc(s.name)}"`
                        )}
                        ${ib(
                            "ustudel",
                            s.id,
                            "trash",
                            "Delete student",
                            "del",
                            `data-name="${esc(s.name)}" data-email="${esc(s.email)}"`
                        )}
                    </div>
                </td>
            </tr>`,

        empty: [
            "No students found",
            "Try a different search or filter."
        ]
    },

    instructors: {
        title: "Instructor Management",
        sub: "All instructors and their access.",
        ep: "/admin/instructors",
        f: [["status", ST]],

        cols: [
            "Instructor", "Email", "Courses",
            "Students", "Course creation", "Status", "Actions"
        ],

        row: i => `
            <tr>
                <td>${who(i.name)}</td>
                <td>${esc(i.email)}</td>
                <td>${i.courses}</td>
                <td>${i.students}</td>

                <td>
                    ${tb(
                        "uaccess",
                        i.id,
                        i.canCreate ? "Allowed" : "Blocked",
                        `data-to="${i.canCreate ? 0 : 1}" data-name="${esc(i.name)}"`
                    )}
                </td>

                <td>${pill(i.status)}</td>

                <td>
                    <div class="acts">
                        ${ib("uview", i.id, "eye", "View profile")}

                        ${tb(
                            "utoggle",
                            i.id,
                            i.active ? "Deactivate" : "Activate",
                            `data-to="${i.active ? 0 : 1}" data-name="${esc(i.name)}"`
                        )}

                        ${ib(
                            "uinstdel",
                            i.id,
                            "trash",
                            "Delete instructor",
                            "del",
                            `data-name="${esc(i.name)}" data-email="${esc(i.email)}"`
                        )}
                    </div>
                </td>
            </tr>`,

        empty: [
            "No instructors found",
            "Try a different search or filter."
        ]
    },

    courses: {
        title: "Course Management",
        sub: "Review, edit and publish every course.",
        ep: "/admin/courses",
        f: [["status", CST], ["category", "CAT"]],

        cols: [
            "Course", "Instructor", "Category",
            "Level", "Enrolled", "Submitted", "Status", "Actions"
        ],

        row: courseRow,

        empty: [
            "No courses found",
            "Try a different search or filter."
        ]
    },

    approvals: {
        title: "Course Approvals",
        sub: "Courses waiting for your decision.",
        ep: "/admin/courses",
        fixed: { status: "pending" },
        f: [["category", "CAT"]],

        cols: [
            "Course", "Instructor", "Category",
            "Level", "Enrolled", "Submitted", "Status", "Actions"
        ],

        row: courseRow,

        empty: [
            "Nothing to approve",
            "All submitted courses have been reviewed."
        ]
    },

    categories: {
        title: "Categories Management",
        sub: "Organise courses into categories.",
        ep: "/admin/categories",
        limit: 50,

        btn: `<button class="btn btn-primary" data-act="catnew">
            ${ic("plus")}New category
        </button>`,

        cols: ["Category", "Courses", "Actions"],

        row: c => `
            <tr>
                <td><b>${esc(c.name)}</b></td>
                <td>${c.courses}</td>
                <td>
                    <div class="acts">
                        ${ib(
                            "catedit", c.id, "edit", "Edit category",
                            "", `data-name="${esc(c.name)}"`
                        )}

                        ${ib(
                            "catdel", c.id, "trash", "Delete category",
                            "del", `data-name="${esc(c.name)}"`
                        )}
                    </div>
                </td>
            </tr>`,

        empty: [
            "No categories",
            "Create your first category."
        ]
    },

    enrollments: {
        title: "Enrollment Management",
        sub: "Who is learning what.",
        ep: "/admin/enrollments",

        f: [[
            "status",
            [
                ["all", "All statuses"],
                ["in-progress", "In progress"],
                ["completed", "Completed"]
            ]
        ]],

        cols: [
            "Student", "Course", "Instructor",
            "Enrolled", "Progress", "Status"
        ],

        row: e => `
            <tr>
                <td>${who(e.student)}</td>
                <td>${esc(e.course)}</td>
                <td>${esc(e.instructor)}</td>
                <td>${fdate(e.enrolledAt)}</td>
                <td>${bar(e.progress)}</td>
                <td>${pill(e.status)}</td>
            </tr>`,

        empty: [
            "No enrollments found",
            "Try a different search or filter."
        ]
    },

    quizzes: {
        title: "Quiz Management",
        sub: "Quizzes, attempts and pass rates.",
        ep: "/admin/quizzes",

        cols: [
            "Quiz", "Course", "Instructor", "Questions",
            "Attempts", "Avg score", "Pass rate", "Actions"
        ],

        row: z => `
            <tr>
                <td><b>${esc(z.title)}</b></td>
                <td>${esc(z.course)}</td>
                <td>${esc(z.instructor)}</td>
                <td>${z.questions}</td>
                <td>${z.attempts}</td>
                <td>${z.avgScore}%</td>
                <td>${z.passRate}%</td>
                <td>
                    ${tb(
                        "qview",
                        z.id,
                        "Results",
                        `data-title="${esc(z.title)}"`
                    )}
                </td>
            </tr>`,

        empty: [
            "No quizzes found",
            "Quizzes created by instructors appear here."
        ]
    },

    certificates: {
        title: "Certificate Management",
        sub: "Issued certificates. Search by student, course or ID.",
        ep: "/admin/certificates",

        f: [[
            "status",
            [
                ["all", "All statuses"],
                ["valid", "Valid"],
                ["revoked", "Revoked"]
            ]
        ]],

        cols: [
            "Certificate ID", "Student", "Course",
            "Issued", "Status", "Actions"
        ],

        row: c => `
            <tr>
                <td>${esc(c.certId)}</td>
                <td>${who(c.student)}</td>
                <td>${esc(c.course)}</td>
                <td>${fdate(c.issuedAt)}</td>
                <td>${pill(c.status)}</td>
                <td>
                    <div class="acts">
                        ${tb("certverify", c.certId, "Verify")}

                        ${tb(
                            "certstatus",
                            c.certId,
                            c.status === "valid" ? "Revoke" : "Restore",
                            `data-to="${c.status === "valid" ? "revoked" : "valid"}"`
                        )}
                    </div>
                </td>
            </tr>`,

        empty: [
            "No certificates found",
            "Try a different search."
        ]
    },

    reviews: {
        title: "Reviews & Feedback",
        sub: "Student reviews, with moderation and an audit trail.",
        ep: "/admin/reviews",

        f: [
            ["course", "COURSE"],
            [
                "rating",
                [
                    ["all", "All ratings"],
                    ...[5, 4, 3, 2, 1].map(n => [String(n), n + " stars"])
                ]
            ],

            [
                "status",
                [
                    ["all", "All visibility"],
                    ["visible", "Visible"],
                    ["hidden", "Hidden"]
                ]
            ]
        ],

        cols: [
            "Student", "Course", "Rating",
            "Review", "Date", "Status", "Actions"
        ],

        row: r => `
            <tr>
                <td>${who(r.student)}</td>
                <td>${esc(r.course)}</td>
                <td><span class="stars">${stars(r.rating)}</span></td>
                <td>
                    <div class="trunc" title="${esc(r.comment)}">
                        ${esc(r.comment)}
                    </div>
                </td>
                <td>${fdate(r.createdAt)}</td>
                <td>${pill(r.status)}</td>
                <td>
                    <div class="acts">
                        ${r.hidden
                            ? tb("revrestore", r.id, "Restore")
                            : tb("revhide", r.id, "Hide")}

                        ${ib("revaudit", r.id, "list", "View audit trail")}
                    </div>
                </td>
            </tr>`,

        empty: [
            "No reviews found",
            "Try a different filter."
        ]
    },

    inquiries: {
        title: "Contact Inquiries",
        sub: "Messages from the Contact Us page.",
        ep: "/admin/inquiries",

        f: [
            [
                "status",
                [
                    ["all", "All statuses"],
                    ["new", "New"],
                    ["in-progress", "In progress"],
                    ["resolved", "Resolved"]
                ]
            ],
            [
                "read",
                [
                    ["all", "All messages"],
                    ["unread", "Unread only"],
                    ["read", "Read only"]
                ]
            ]
        ],

        cols: [
            "Name", "Email", "Subject",
            "Message", "Date", "Status", "Actions"
        ],

        row: i => `
            <tr style="${!i.isRead ? "background:rgba(51,104,160,0.05);" : ""}">
                <td>
                    <b>${esc(i.name)}</b>
                    ${!i.isRead ? '<span class="st pending" style="margin-left:6px;font-size:10px;padding:2px 6px">Unread</span>' : ""}
                </td>
                <td>${esc(i.email)}</td>
                <td>${esc(i.subject)}</td>

                <td>
                    <div class="trunc" title="${esc(i.message)}">
                        ${esc(i.message)}
                    </div>
                </td>

                <td>${fdate(i.createdAt)}</td>

                <td>
                    <select class="mini"
                        data-inq="${i.id}"
                        aria-label="Status for ${esc(i.subject)}">

                        ${["new", "in-progress", "resolved"].map(s =>
                            `<option value="${s}" ${i.status === s ? "selected" : ""}>
                                ${LABEL[s]}
                            </option>`
                        ).join("")}
                    </select>
                </td>

                <td>
                    <div class="acts">
                        ${ib("inqview", i.id, "eye", "Open message")}
                        ${tb("inqread", i.id, i.isRead ? "Unread" : "Mark read", `data-to="${i.isRead ? 0 : 1}"`)}
                        ${ib("inqdel", i.id, "trash", "Delete message", "del", `data-name="${esc(i.subject)}"`)}
                    </div>
                </td>
            </tr>`,

        empty: [
            "No inquiries found",
            "Messages from the Contact Us page appear here."
        ]
    },

    logs: {
        title: "Activity Logs",
        sub: "A record of platform and administrator activity.",
        ep: "/admin/logs",

        f: [[
            "type",
            [
                ["all", "All activity"],
                ...[
                    "Student registration",
                    "Instructor registration",
                    "Course submission",
                    "Course approval",
                    "Enrollment",
                    "Quiz submission",
                    "Certificate generation",
                    "Admin action"
                ].map(t => [t, t])
            ]
        ]],

        cols: ["Time", "Activity", "By", "Details"],

        row: l => `
            <tr>
                <td style="white-space:nowrap">${ftime(l.createdAt)}</td>
                <td>${esc(l.type)}</td>
                <td>${esc(l.actor)}</td>
                <td>${esc(l.details)}</td>
            </tr>`,

        empty: [
            "No activity found",
            "Try a different filter."
        ]
    }

};


/* =========================================
   10. LIST MANAGEMENT
========================================= */

let S = {
    page: 1,
    q: "",
    f: {},
    limit: 10
};

let PG = null;
let seq = 0;

async function pList(key) {
    PG = PAGES[key];

    S = {
        page: 1,
        q: "",
        f: {},
        limit: PG.limit || 10
    };

    document.querySelectorAll("[data-q]").forEach(i => {
        i.value = "";
    });

    if (
        PG.f &&
        PG.f.some(f => f[1] === "CAT") &&
        !CATLIST.length
    ) {
        CATLIST = (
            await api("GET", "/admin/categories?limit=100")
        ).items;
    }

    if (
        PG.f &&
        PG.f.some(f => f[1] === "COURSE") &&
        !COURSELIST.length
    ) {
        COURSELIST = (
            await api("GET", "/admin/courses?limit=100")
        ).items;
    }

    const filt = (PG.f || [])
        .map(([k, o]) => {
            const op = o === "CAT"
                ? [
                    ["all", "All categories"],
                    ...CATLIST.map(c => [c.name, c.name])
                ]
                : o === "COURSE"
                    ? [
                        ["all", "All courses"],
                        ...COURSELIST.map(c => [c.id, c.title])
                    ]
                    : o;

            return `
                <select class="input" data-f="${k}" aria-label="${k}">
                    ${op.map(x =>
                        `<option value="${esc(x[0])}">
                            ${esc(x[1])}
                        </option>`
                    ).join("")}
                </select>`;
        })
        .join("");

    $("#app").innerHTML = `
        <div class="pg">
            ${head(PG.title.replace("&", "&amp;"), PG.sub, PG.btn || "")}

            <div class="toolbar">
                <input class="input"
                    type="search"
                    data-q
                    placeholder="Search"
                    aria-label="Search">

                ${filt}
            </div>

            <div class="card">
                <div id="tbl"></div>
            </div>
        </div>`;

    await load();
}

async function load() {
    const my = ++seq;
    const el = $("#tbl");

    if (!el) return;

    el.innerHTML = sk(6, 48).replace(
        /class="skel"/g,
        'class="skel" style="margin-bottom:10px"'
    );

    try {
        const r = await api(
            "GET",
            PG.ep + "?" + qs({
                page: S.page,
                limit: S.limit,
                q: S.q,
                ...(PG.fixed || {}),
                ...S.f
            })
        );

        if (my !== seq) return;

        if (!r.items.length && S.page > 1 && r.total) {
            S.page = Math.ceil(r.total / S.limit);
            return load();
        }

        const pages = Math.ceil(r.total / S.limit);
        const from = (S.page - 1) * S.limit + 1;
        const to = Math.min(r.total, S.page * S.limit);

        const pn = [];

        for (let p = 1; p <= pages; p++) {
            if (
                p === 1 ||
                p === pages ||
                Math.abs(p - S.page) <= 1
            ) {
                pn.push(p);
            }
        }

        el.innerHTML = r.items.length
            ? `
                <div class="tw">
                    <table>
                        <thead>
                            <tr>
                                ${PG.cols.map(c => `<th>${c}</th>`).join("")}
                            </tr>
                        </thead>

                        <tbody>
                            ${r.items.map(PG.row).join("")}
                        </tbody>
                    </table>
                </div>

                ${pages > 1 ? `
                    <div class="pager">
                        <span>Showing ${from}-${to} of ${r.total}</span>

                        <div class="pgs">
                            <button data-act="pg"
                                data-p="${S.page - 1}"
                                ${S.page < 2 ? "disabled" : ""}
                                aria-label="Previous page">
                                &lsaquo;
                            </button>

                            ${pn.map((p, i) =>
                                (i && p - pn[i - 1] > 1
                                    ? "<span>...</span>"
                                    : "") +
                                `<button class="${p === S.page ? "on" : ""}"
                                    data-act="pg"
                                    data-p="${p}">
                                    ${p}
                                </button>`
                            ).join("")}

                            <button data-act="pg"
                                data-p="${S.page + 1}"
                                ${S.page >= pages ? "disabled" : ""}
                                aria-label="Next page">
                                &rsaquo;
                            </button>
                        </div>
                    </div>
                ` : ""}
            `
            : empty(...PG.empty);

    } catch (e) {
        if (my === seq) {
            el.innerHTML = `
                ${empty("Could not load data", esc(e.message))}

                <div style="text-align:center">
                    <button class="btn btn-primary btn-sm" data-act="retry">
                        Try again
                    </button>
                </div>`;
        }
    }
}


/* =========================================
   11. DASHBOARD OVERVIEW
========================================= */

async function pOverview() {
    const [st, an, lg, pd] = await Promise.all([
        api("GET", "/admin/stats"),
        api("GET", "/admin/analytics"),
        api("GET", "/admin/logs?limit=6"),
        api("GET", "/admin/courses?status=pending&limit=4")
    ]);

    paintBell(st);

    const t = [
        ["users", "Total Students", st.totalStudents],
        ["cap", "Total Instructors", st.totalInstructors],
        ["layers", "Total Courses", st.totalCourses],
        ["check", "Published Courses", st.publishedCourses],
        ["clock", "Pending Approvals", st.pendingApprovals],
        ["book", "Total Enrollments", st.totalEnrollments],
        ["cert", "Certificates Issued", st.certificatesIssued],
        ["star", "Total Reviews", st.totalReviews]
    ];

    $("#app").innerHTML = `
        <div class="pg">
            ${head(
                "Administration Overview",
                "The health of the BridgeX platform at a glance."
            )}

            <div class="stats8">
                ${t.map(x => `
                    <div class="card stat">
                        <span class="ic">${ic(x[0])}</span>

                        <div>
                            <b data-count="${x[2]}">0</b>
                            <span>${x[1]}</span>
                        </div>
                    </div>
                `).join("")}
            </div>

            <div class="grid2">
                <div class="card">
                    <h2>Student growth</h2>
                    <p class="sub">Registered students over time</p>

                    <div class="chartbox">
                        <canvas id="o1"></canvas>
                    </div>
                </div>

                <div class="card">
                    <h2>Category distribution</h2>
                    <p class="sub">Courses per category</p>

                    <div class="chartbox">
                        <canvas id="o2"></canvas>
                    </div>
                </div>
            </div>

            <div class="grid2">
                <div class="card">
                    <div class="card-head">
                        <h2>Pending approvals</h2>
                        <a class="link" href="#approvals">Review all</a>
                    </div>

                    <p class="sub">${st.pendingApprovals} courses waiting.</p>

                    ${pd.items.length
                        ? `<div class="list">
                            ${pd.items.map(c => `
                                <div class="row">
                                    ${thumb(c)}

                                    <div>
                                        <b>${esc(c.title)}</b>
                                        <small>
                                            ${esc(c.instructor)},
                                            ${fdate(c.submittedAt)}
                                        </small>
                                    </div>

                                    <span class="end">${pill(c.status)}</span>
                                </div>
                            `).join("")}
                        </div>`
                        : empty(
                            "All caught up",
                            "No courses are waiting for approval."
                        )
                    }
                </div>

                <div class="card">
                    <div class="card-head">
                        <h2>Recent activity</h2>
                        <a class="link" href="#logs">All logs</a>
                    </div>

                    <p class="sub">Latest events on the platform.</p>

                    <div class="list">
                        ${lg.items.map(l => `
                            <div class="row">
                                <div>
                                    <b>${esc(l.type)}</b>
                                    <small>
                                        ${esc(l.actor)}:
                                        ${esc(l.details)}
                                    </small>
                                </div>

                                <span class="end">${ftime(l.createdAt)}</span>
                            </div>
                        `).join("")}
                    </div>
                </div>
            </div>
        </div>`;

    chart("o1", "line", an.studentGrowth);
    chart("o2", "doughnut", an.categories);

    countUp();
}


/* =========================================
   12. REPORTS AND ANALYTICS
========================================= */

async function pReports() {
    const an = await api("GET", "/admin/analytics");

    const bx = (id, t, s) => `
        <div class="card">
            <h2>${t}</h2>
            <p class="sub">${s}</p>

            <div class="chartbox">
                <canvas id="${id}"></canvas>
            </div>
        </div>`;

    $("#app").innerHTML = `
        <div class="pg">
            ${head(
                "Reports &amp; Analytics",
                "Interactive charts. Hover or tap for exact values."
            )}

            <div class="grid2">
                ${bx("r1", "Student growth", "Registered students")}
                ${bx("r2", "Instructor growth", "Registered instructors")}
            </div>

            <div class="grid2">
                ${bx("r3", "Course enrollments", "New enrollments per month")}
                ${bx("r4", "Popular courses", "Enrollments per course")}
            </div>

            <div class="g3">
                ${bx("r5", "Completion rates", "% completed per course")}
                ${bx("r6", "Category distribution", "Courses per category")}
                ${bx("r7", "Monthly platform activity", "Logged events")}
            </div>
        </div>`;

    chart("r1", "line", an.studentGrowth);
    chart("r2", "line", an.instructorGrowth);
    chart("r3", "bar", an.enrollmentsMonthly, { bg: "#3368A0" });
    chart("r4", "bar", an.popular, { h: true });
    chart("r5", "bar", an.completion, {
        h: true,
        max: 100,
        bg: "#3368A0"
    });
    chart("r6", "doughnut", an.categories);
    chart("r7", "bar", an.activity);
}


/* =========================================
   13. ADMIN PROFILE
========================================= */

async function pProfile() {
    const u = await api("GET", "/admin/profile");

    $("#app").innerHTML = `
        <div class="pg">
            ${head("Admin Profile", "Your administrator account.")}

            <div class="grid2">
                <form class="card" id="pform">
                    <div class="who" style="margin-bottom:18px">
                        <span class="avatar"
                            style="width:64px;height:64px;font-size:1.3rem">
                            ${esc(inits(u.name))}
                        </span>

                        <div>
                            <b style="font-size:1.2rem">${esc(u.name)}</b>
                            <small>Administrator</small>
                        </div>
                    </div>

                    <div class="fld">
                        <label for="pn">Full name</label>
                        <input class="input"
                            id="pn"
                            name="name"
                            value="${esc(u.name)}">
                    </div>

                    <div class="fld" style="margin-top:14px">
                        <label for="pe">Email</label>
                        <input class="input"
                            id="pe"
                            value="${esc(u.email)}"
                            readonly>
                    </div>

                    <div class="err" id="perr"></div>

                    <button class="btn btn-primary" style="margin-top:16px">
                        Save profile
                    </button>
                </form>

                <form class="card" id="wform">
                    <h2>Change password</h2>
                    <p class="sub">Use at least 8 characters.</p>

                    <div class="fld">
                        <label for="w1">Current password</label>
                        <input class="input"
                            id="w1"
                            name="cur"
                            type="password"
                            autocomplete="current-password">
                    </div>

                    <div class="fld" style="margin-top:14px">
                        <label for="w2">New password</label>
                        <input class="input"
                            id="w2"
                            name="nw"
                            type="password"
                            autocomplete="new-password">
                    </div>

                    <div class="fld" style="margin-top:14px">
                        <label for="w3">Confirm new password</label>
                        <input class="input"
                            id="w3"
                            name="cf"
                            type="password"
                            autocomplete="new-password">
                    </div>

                    <div class="err" id="werr"></div>

                    <button class="btn btn-primary" style="margin-top:16px">
                        Update password
                    </button>
                </form>
            </div>
        </div>`;

    $("#pform").onsubmit = async e => {
        e.preventDefault();

        const n = e.target.name.value.trim();

        if (n.length < 2) {
            $("#perr").textContent = "Enter your name.";
            return;
        }

        $("#perr").textContent = "";

        try {
            await api("PUT", "/admin/profile", { name: n });

            user.name = n;

            paintUser();

            toast("Profile saved.");
        } catch (x) {
            toast(x.message, true);
        }
    };

    $("#wform").onsubmit = async e => {
        e.preventDefault();

        const f = e.target;
        const er = $("#werr");

        er.textContent = "";

        if (!f.cur.value) {
            return er.textContent = "Enter your current password.";
        }

        if (f.nw.value.length < 8) {
            return er.textContent =
                "New password must be at least 8 characters.";
        }

        if (f.nw.value !== f.cf.value) {
            return er.textContent = "Passwords do not match.";
        }

        try {
            await api("PUT", "/admin/profile/password", {
                current: f.cur.value,
                password: f.nw.value
            });

            f.reset();

            toast("Password updated.");
        } catch (x) {
            er.textContent = x.message;
        }
    };
}


/* =========================================
   14. PLATFORM SETTINGS
========================================= */

async function pSettings() {
    const s = await api("GET", "/admin/settings");
    const sig = s.certificateSignatories || {};

    const rows = [
        [
            "allowRegistrations",
            "Open registrations",
            "Allow new students and instructors to sign up."
        ],
        [
            "requireApproval",
            "Require course approval",
            "Instructor courses must be approved before publishing."
        ],
        [
            "emailNotifications",
            "Email notifications",
            "Send platform emails to users."
        ],
        [
            "maintenanceMode",
            "Maintenance mode",
            "Show a maintenance page to non-admin users."
        ]
    ];

    $("#app").innerHTML = `
        <div class="pg">
            ${head("Settings", "Platform-wide options and certificate signatories.")}

            <form class="card" id="sform" style="max-width:720px">
                ${rows.map(r => `
                    <div class="setrow">
                        <div>
                            <b>${r[1]}</b>
                            <small>${r[2]}</small>
                        </div>

                        <label class="switch">
                            <input type="checkbox"
                                name="${r[0]}"
                                ${s[r[0]] ? "checked" : ""}
                                aria-label="${r[1]}">

                            <i></i>
                        </label>
                    </div>
                `).join("")}

                <div style="margin-top:20px;padding-top:18px;border-top:1px solid var(--line)">
                    <h2 style="font-size:1.05rem;margin-bottom:4px">Certificate Signatories &amp; Branding</h2>
                    <p class="sub" style="margin-bottom:14px">Printed on issued BridgeX completion certificates.</p>

                    <div class="grid2" style="gap:12px">
                        <div class="fld">
                            <label for="sigLeftName">Left Signatory Name</label>
                            <input class="input" id="sigLeftName" name="leftName" value="${esc(sig.leftName || "Shyamjith")}">
                        </div>
                        <div class="fld">
                            <label for="sigLeftTitle">Left Signatory Role</label>
                            <input class="input" id="sigLeftTitle" name="leftTitle" value="${esc(sig.leftTitle || "Chief Executive Officer")}">
                        </div>
                        <div class="fld">
                            <label for="sigRightName">Right Signatory Name</label>
                            <input class="input" id="sigRightName" name="rightName" value="${esc(sig.rightName || "Muhammed Souban")}">
                        </div>
                        <div class="fld">
                            <label for="sigRightTitle">Right Signatory Role</label>
                            <input class="input" id="sigRightTitle" name="rightTitle" value="${esc(sig.rightTitle || "Managing Director")}">
                        </div>
                        <div class="fld">
                            <label for="sigOrgName">Organization Name</label>
                            <input class="input" id="sigOrgName" name="organizationName" value="${esc(sig.organizationName || "BridgeX Learning")}">
                        </div>
                        <div class="fld">
                            <label for="sigWebsite">Website Label</label>
                            <input class="input" id="sigWebsite" name="websiteUrl" value="${esc(sig.websiteUrl || "bridgex.com")}">
                        </div>
                    </div>
                </div>

                <button class="btn btn-primary" style="margin-top:16px">
                    Save changes
                </button>
            </form>
        </div>`;

    $("#sform").onsubmit = async e => {
        e.preventDefault();

        const b = {};

        rows.forEach(r => {
            b[r[0]] = e.target[r[0]].checked;
        });

        b.certificateSignatories = {
            leftName: e.target.leftName.value.trim(),
            leftTitle: e.target.leftTitle.value.trim(),
            rightName: e.target.rightName.value.trim(),
            rightTitle: e.target.rightTitle.value.trim(),
            organizationName: e.target.organizationName.value.trim(),
            websiteUrl: e.target.websiteUrl.value.trim()
        };

        try {
            await api("PUT", "/admin/settings", b);

            toast("Settings saved.");
        } catch (x) {
            toast(x.message, true);
        }
    };
}


/* =========================================
   15. ROUTER
========================================= */

const R = {
    overview: ["Dashboard Overview", pOverview, "stats"],
    reports: ["Reports & Analytics", pReports, "stats"],
    profile: ["Admin Profile", pProfile, "form"],
    settings: ["Settings", pSettings, "form"]
};

Object.keys(PAGES).forEach(k => {
    R[k] = [
        PAGES[k].title,
        () => pList(k),
        "table"
    ];
});

let rid = 0;

async function route() {
    let id = location.hash.slice(1);

    if (!R[id]) {
        id = "overview";
    }

    const my = ++rid;

    charts.forEach(c => c.destroy());

    charts = [];
    PG = null;

    document.querySelectorAll(".nav a[href^='#']").forEach(a => {
        const on = a.getAttribute("href") === "#" + id;

        a.classList.toggle("active", on);

        if (on) {
            a.setAttribute("aria-current", "page");
        } else {
            a.removeAttribute("aria-current");
        }
    });

    $("#pageTitle").textContent = R[id][0];

    document.title = R[id][0] + " | BridgeX Admin";

    window.scrollTo(0, 0);

    $("#app").innerHTML = `
        <div class="pg">
            ${
                R[id][2] === "stats"
                    ? `
                        <div class="stats8">${sk(8, 92)}</div>
                        <div class="grid2">${sk(2, 320)}</div>
                    `
                    : R[id][2] === "form"
                        ? sk(3, 200)
                        : `
                            <div class="skel"
                                style="height:44px;width:320px">
                            </div>

                            <div class="list">
                                ${sk(7, 56)}
                            </div>
                        `
            }
        </div>`;

    try {
        await R[id][1]();
    } catch (e) {
        if (my !== rid) return;

        $("#app").innerHTML = `
            <div class="card empty">
                <b>Something went wrong</b>
                ${esc(e.message)}

                <div style="margin-top:14px">
                    <button class="btn btn-primary btn-sm"
                        onclick="route()">
                        Try again
                    </button>
                </div>
            </div>`;
    }
}


/* =========================================
   16. ACTION HANDLERS
========================================= */

const done = async msg => {
    toast(msg);

    if (PG) {
        await load();
    }

    refreshBell();
};

const fail = e => toast(e.message, true);

async function profileModal(id) {
    const m = modal(
        `<div class="list">${sk(4, 48)}</div>`,
        true
    );

    try {
        const r = await api("GET", "/admin/users/" + id);

        const u = r.user;
        const isS = u.role === "student";

        m.querySelector(".modal").innerHTML = `
            <div class="card-head">
                <div class="who">
                    ${who(u.name, u.email)}
                </div>

                <button class="iconb"
                    data-close
                    aria-label="Close">
                    ${ic("x")}
                </button>
            </div>

            <div class="kv">
                <div>
                    <small>Role</small>
                    ${isS ? "Student" : "Instructor"}
                </div>

                <div>
                    <small>Status</small>
                    ${pill(u.status)}
                </div>

                <div>
                    <small>Joined</small>
                    ${fdate(u.createdAt)}
                </div>

                <div>
                    <small>
                        ${isS ? "Courses enrolled" : "Courses created"}
                    </small>

                    ${isS ? u.enrolled : u.courses}
                </div>
            </div>

            ${
                isS
                    ? `
                        <h3>Enrolled courses</h3>

                        ${
                            r.enrollments.length
                                ? `
                                    <div class="tw">
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>Course</th>
                                                    <th>Progress</th>
                                                    <th>Status</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                ${r.enrollments.map(e => `
                                                    <tr>
                                                        <td>${esc(e.course)}</td>
                                                        <td>${bar(e.progress)}</td>
                                                        <td>${pill(e.status)}</td>
                                                    </tr>
                                                `).join("")}
                                            </tbody>
                                        </table>
                                    </div>
                                `
                                : empty(
                                    "Not enrolled yet",
                                    "This student has no enrollments."
                                )
                        }

                        <h3 style="margin-top:18px">Student feedback</h3>

                        ${
                            r.reviews.length
                                ? r.reviews.map(v => `
                                    <div class="audit">
                                        <span class="stars">
                                            ${stars(v.rating)}
                                        </span>

                                        on ${esc(v.course)}
                                        <br>
                                        ${esc(v.comment)}
                                    </div>
                                `).join("")
                                : empty(
                                    "No feedback",
                                    "This student has not left reviews."
                                )
                        }
                    `
                    : `
                        <h3>Created courses</h3>

                        ${
                            r.courses.length
                                ? `
                                    <div class="tw">
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>Course</th>
                                                    <th>Enrolled students</th>
                                                    <th>Status</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                ${r.courses.map(c => `
                                                    <tr>
                                                        <td>${esc(c.title)}</td>
                                                        <td>${c.enrollments}</td>
                                                        <td>${pill(c.status)}</td>
                                                    </tr>
                                                `).join("")}
                                            </tbody>
                                        </table>
                                    </div>
                                `
                                : empty(
                                    "No courses",
                                    "This instructor has not created courses."
                                )
                        }

                        <p class="sub" style="margin-top:12px">
                            ${u.students} students enrolled across their courses.
                        </p>
                    `
            }`;

    } catch (e) {
        m.remove();
        fail(e);
    }
}

async function courseModal(id, edit) {
    const c = (
        await api("GET", "/admin/courses?" + qs({
            q: "",
            limit: 100
        }))
    ).items.find(x => x.id === id);

    if (!c) {
        return toast("Course not found.", true);
    }

    if (!CATLIST.length) {
        CATLIST = (
            await api("GET", "/admin/categories?limit=100")
        ).items;
    }

    if (!edit) {
        return modal(`
            <div class="card-head">
                <h2>${esc(c.title)}</h2>

                <button class="iconb" data-close aria-label="Close">
                    ${ic("x")}
                </button>
            </div>

            <p style="color:var(--muted);margin:8px 0">
                ${esc(c.description || "No description.")}
            </p>

            <div class="kv">
                <div><small>Instructor</small>${esc(c.instructor)}</div>
                <div><small>Category</small>${esc(c.category)}</div>
                <div><small>Level</small>${esc(c.level)}</div>
                <div><small>Enrolled</small>${c.enrollments}</div>
                <div><small>Submitted</small>${fdate(c.submittedAt)}</div>
                <div><small>Status</small>${pill(c.status)}</div>
            </div>

            ${
                c.rejectionReason
                    ? `
                        <div class="vbox no">
                            <b>Rejection reason</b>
                            <br>
                            ${esc(c.rejectionReason)}
                        </div>
                    `
                    : ""
            }
        `);
    }

    const m = modal(`
        <h2>Edit course</h2>

        <div class="fgrid" style="margin-top:14px">
            <div class="fld full">
                <label for="e1">Title</label>
                <input class="input"
                    id="e1"
                    value="${esc(c.title)}">
            </div>

            <div class="fld full">
                <label for="e2">Description</label>
                <textarea class="input" id="e2">${esc(c.description || "")}</textarea>
            </div>

            <div class="fld">
                <label for="e3">Category</label>

                <select class="input" id="e3">
                    ${CATLIST.map(k => `
                        <option value="${k.id}"
                            ${k.name === c.category ? "selected" : ""}>
                            ${esc(k.name)}
                        </option>
                    `).join("")}
                </select>
            </div>

            <div class="fld">
                <label for="e4">Level</label>

                <select class="input" id="e4">
                    ${["Beginner", "Intermediate", "Advanced"].map(l => `
                        <option ${l === c.level ? "selected" : ""}>
                            ${l}
                        </option>
                    `).join("")}
                </select>
            </div>
        </div>

        <div class="err" id="ee"></div>

        <div class="acts" style="justify-content:flex-end;margin-top:18px">
            <button class="btn btn-line btn-sm" data-close>
                Cancel
            </button>

            <button class="btn btn-primary btn-sm" id="es">
                Save changes
            </button>
        </div>
    `);

    m.querySelector("#es").onclick = async () => {
        const t = m.querySelector("#e1").value.trim();

        if (t.length < 3) {
            m.querySelector("#ee").textContent =
                "Title must be at least 3 characters.";

            return;
        }

        try {
            await api("PUT", "/admin/courses/" + id, {
                title: t,
                description: m.querySelector("#e2").value,
                categoryId: m.querySelector("#e3").value,
                level: m.querySelector("#e4").value
            });

            m.remove();

            done("Course updated.");
        } catch (e) {
            m.querySelector("#ee").textContent = e.message;
        }
    };
}


/* =========================================
   17. FORM MODAL
========================================= */

function formModal(title, fields, okLabel, submit) {
    const m = modal(`
        <h2>${title}</h2>

        <div style="margin-top:14px;display:grid;gap:12px">
            ${fields.map(f => `
                <div class="fld">
                    <label for="f_${f.k}">${f.l}</label>

                    <input class="input"
                        id="f_${f.k}"
                        type="${f.t || "text"}"
                        value="${esc(f.v || "")}"
                        autocomplete="off">
                </div>
            `).join("")}
        </div>

        <div class="err" id="fe"></div>

        <div class="acts" style="justify-content:flex-end;margin-top:18px">
            <button class="btn btn-line btn-sm" data-close>
                Cancel
            </button>

            <button class="btn btn-primary btn-sm" id="fs">
                ${okLabel}
            </button>
        </div>
    `);

    m.querySelector("#fs").onclick = async () => {
        const v = {};

        fields.forEach(f => {
            v[f.k] = m.querySelector("#f_" + f.k).value.trim();
        });

        const er = fields
            .map(f => f.check && f.check(v[f.k]))
            .find(Boolean);

        if (er) {
            m.querySelector("#fe").textContent = er;
            return;
        }

        try {
            await submit(v);
            m.remove();
        } catch (e) {
            m.querySelector("#fe").textContent = e.message;
        }
    };
}


/* =========================================
   18. CLICK EVENT HANDLERS
========================================= */

document.addEventListener("click", async e => {
    const t = e.target.closest("[data-act]");

    if (!t) return;

    const a = t.dataset.act;
    const id = t.dataset.id;
    const d = t.dataset;

    try {
        if (a === "logout") {
            e.preventDefault();

            if (
                await confirmDlg(
                    "Log out?",
                    "You will need to sign in again to administer BridgeX.",
                    "Log out",
                    false
                )
            ) {
                try {
                    window.google?.accounts?.id?.disableAutoSelect?.();
                } catch {}
                localStorage.removeItem(CONFIG.tokenKey);
                localStorage.removeItem(CONFIG.userKey);

                location.href = CONFIG.signinUrl;
            }

            return;
        }

        if (a === "pg") {
            S.page = +d.p;
            return load();
        }

        if (a === "retry") {
            return load();
        }

        if (a === "regstudent") {
            return formModal(
                "Register student",
                [
                    {
                        k: "name",
                        l: "Full name",
                        check: v =>
                            v.length < 2 && "Enter the student's name."
                    },
                    {
                        k: "email",
                        l: "Email",
                        t: "email",
                        check: v =>
                            !/^\S+@\S+\.\S+$/.test(v) &&
                            "Enter a valid email address."
                    },
                    {
                        k: "password",
                        l: "Temporary password",
                        t: "password",
                        check: v =>
                            v.length < 8 &&
                            "Password must be at least 8 characters."
                    }
                ],
                "Register",
                async v => {
                    await api("POST", "/admin/students", v);
                    done("Student registered.");
                }
            );
        }

        if (a === "uview") {
            return profileModal(id);
        }

        if (a === "utoggle") {
            const on = d.to === "1";

            if (
                await confirmDlg(
                    on ? "Activate account?" : "Deactivate account?",
                    on
                        ? `${esc(d.name)} will be able to sign in again.`
                        : `${esc(d.name)} will no longer be able to sign in.`,
                    on ? "Activate" : "Deactivate",
                    !on
                )
            ) {
                await api("PATCH", "/admin/users/" + id + "/status", {
                    active: on
                });

                done(on ? "Account activated." : "Account deactivated.");
            }

            return;
        }

        if (a === "uaccess") {
            const on = d.to === "1";

            if (
                await confirmDlg(
                    on ? "Allow course creation?" : "Block course creation?",
                    `${esc(d.name)} ${
                        on
                            ? "will be able to create and submit courses."
                            : "will no longer be able to create courses."
                    }`,
                    on ? "Allow" : "Block",
                    !on
                )
            ) {
                await api("PATCH", "/admin/instructors/" + id + "/access", {
                    canCreate: on
                });

                done("Instructor access updated.");
            }

            return;
        }

        if (a === "ustudel") {
            if (
                await confirmDlg(
                    "Delete student account?",
                    `Permanently remove student <b>${esc(d.name)}</b> (${esc(d.email)})? Historical issued certificates are preserved for verification.`,
                    "Delete Student"
                )
            ) {
                await api("DELETE", "/admin/students/" + id);
                done("Student account deleted.");
            }
            return;
        }

        if (a === "uinstdel") {
            if (
                await confirmDlg(
                    "Delete instructor account?",
                    `Delete instructor <b>${esc(d.name)}</b> (${esc(d.email)})? Courses with existing student enrollments will be archived so students retain access.`,
                    "Delete Instructor"
                )
            ) {
                await api("DELETE", "/admin/instructors/" + id);
                done("Instructor account deleted.");
            }
            return;
        }

        if (a === "cview") {
            return courseModal(id, false);
        }

        if (a === "cedit") {
            return courseModal(id, true);
        }

        if (a === "capprove") {
            if (
                await confirmDlg(
                    "Approve this course?",
                    "It will be published and visible to students.",
                    "Approve",
                    false
                )
            ) {
                await api("POST", "/admin/courses/" + id + "/approve");

                done("Course approved and published.");
            }

            return;
        }

        if (a === "creject") {
            const r = await promptDlg(
                "Reject course",
                "The instructor will see this reason.",
                "Reason for rejection",
                10,
                "Reject course"
            );

            if (r) {
                await api("POST", "/admin/courses/" + id + "/reject", {
                    reason: r
                });

                done("Course rejected.");
            }

            return;
        }

        if (a === "cpub") {
            await api("POST", "/admin/courses/" + id + "/publish");

            return done("Course published.");
        }

        if (a === "cunpub") {
            if (
                await confirmDlg(
                    "Unpublish this course?",
                    "It will be hidden from students and moved to drafts.",
                    "Unpublish"
                )
            ) {
                await api("POST", "/admin/courses/" + id + "/unpublish");

                done("Course unpublished.");
            }

            return;
        }

        if (a === "cdel") {
            if (
                await confirmDlg(
                    "Delete this course?",
                    "The course and its enrollments will be removed. This cannot be undone.",
                    "Delete"
                )
            ) {
                await api("DELETE", "/admin/courses/" + id);

                CATLIST = [];

                done("Course deleted.");
            }

            return;
        }

        if (a === "catnew") {
            return formModal(
                "New category",
                [{
                    k: "name",
                    l: "Category name",
                    check: v =>
                        v.length < 2 && "Enter at least 2 characters."
                }],
                "Create",
                async v => {
                    await api("POST", "/admin/categories", v);

                    CATLIST = [];

                    done("Category created.");
                }
            );
        }

        if (a === "catedit") {
            return formModal(
                "Edit category",
                [{
                    k: "name",
                    l: "Category name",
                    v: d.name,
                    check: v =>
                        v.length < 2 && "Enter at least 2 characters."
                }],
                "Save",
                async v => {
                    await api("PUT", "/admin/categories/" + id, v);

                    CATLIST = [];

                    done("Category updated.");
                }
            );
        }

        if (a === "catdel") {
            if (
                await confirmDlg(
                    "Delete category?",
                    `"${esc(d.name)}" will be removed. Categories that still have courses cannot be deleted.`,
                    "Delete"
                )
            ) {
                await api("DELETE", "/admin/categories/" + id);

                CATLIST = [];

                done("Category deleted.");
            }

            return;
        }

        if (a === "qview") {
            const m = modal(`
                <h2>${esc(d.title)}</h2>
                <div class="list" style="margin-top:14px">
                    ${sk(4, 44)}
                </div>
            `, true);

            try {
                const at = await api(
                    "GET",
                    "/admin/quizzes/" + id + "/attempts"
                );

                const p = at.filter(x => x.passed).length;

                m.querySelector(".modal").innerHTML = `
                    <div class="card-head">
                        <h2>${esc(d.title)}</h2>

                        <button class="iconb" data-close aria-label="Close">
                            ${ic("x")}
                        </button>
                    </div>

                    <p class="sub">
                        ${at.length} attempts,
                        ${at.length ? Math.round(p / at.length * 100) : 0}% passed.
                    </p>

                    ${
                        at.length
                            ? `
                                <div class="tw">
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>Student</th>
                                                <th>Score</th>
                                                <th>Result</th>
                                                <th>Date</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            ${at.map(x => `
                                                <tr>
                                                    <td>${who(x.student)}</td>

                                                    <td>
                                                        ${x.score}/${x.total}
                                                        (${Math.round(x.score / x.total * 100)}%)
                                                    </td>

                                                    <td>
                                                        ${pill(x.passed ? "passed" : "failed")}
                                                    </td>

                                                    <td>${fdate(x.date)}</td>
                                                </tr>
                                            `).join("")}
                                        </tbody>
                                    </table>
                                </div>
                            `
                            : empty(
                                "No attempts yet",
                                "Results appear once students take this quiz."
                            )
                    }
                `;
            } catch (x) {
                m.remove();
                fail(x);
            }

            return;
        }

        if (a === "certverify") {
            const r = await api(
                "GET",
                "/admin/certificates/" + encodeURIComponent(id) + "/verify"
            );

            const c = r.certificate;

            return modal(`
                <div class="card-head">
                    <h2>Certificate ${esc(id)}</h2>

                    <button class="iconb" data-close aria-label="Close">
                        ${ic("x")}
                    </button>
                </div>

                ${
                    c
                        ? `
                            <div class="kv">
                                <div><small>Student</small>${esc(c.student)}</div>
                                <div><small>Course</small>${esc(c.course)}</div>
                                <div><small>Issued</small>${fdate(c.issuedAt)}</div>
                                <div><small>Status</small>${pill(c.status)}</div>
                            </div>
                        `
                        : ""
                }

                <div class="vbox ${r.valid ? "ok" : "no"}">
                    <b>${r.valid ? "Verified" : "Not valid"}</b>
                    <br>

                    ${
                        r.valid
                            ? "This certificate exists in the BridgeX records and has not been revoked."
                            : c
                                ? "This certificate has been revoked."
                                : "No certificate with this ID was found."
                    }
                </div>
            `);
        }

        if (a === "certstatus") {
            const rv = d.to === "revoked";

            if (
                await confirmDlg(
                    rv ? "Revoke certificate?" : "Restore certificate?",
                    rv
                        ? "It will no longer verify as valid."
                        : "It will verify as valid again.",
                    rv ? "Revoke" : "Restore",
                    rv
                )
            ) {
                await api(
                    "PATCH",
                    "/admin/certificates/" + encodeURIComponent(id) + "/status",
                    { status: d.to }
                );

                done("Certificate updated.");
            }

            return;
        }

        if (a === "revhide") {
            const r = await promptDlg(
                "Hide review",
                "The reason is saved in the audit trail.",
                "Reason for moderation",
                5,
                "Hide review"
            );

            if (r) {
                await api("PATCH", "/admin/reviews/" + id + "/moderate", {
                    hidden: true,
                    reason: r
                });

                done("Review hidden.");
            }

            return;
        }

        if (a === "revrestore") {
            await api("PATCH", "/admin/reviews/" + id + "/moderate", {
                hidden: false,
                reason: "Restored by administrator"
            });

            return done("Review restored.");
        }

        if (a === "inqview") {
            const item = await api("GET", "/admin/inquiries/" + id);
            refreshBell();
            if (PG) load();
            return modal(`
                <div class="card-head">
                    <h2>${esc(item.subject)}</h2>
                    <button class="iconb" data-close aria-label="Close">
                        ${ic("x")}
                    </button>
                </div>
                <div class="kv">
                    <div><small>From</small>${esc(item.name)}</div>
                    <div><small>Email</small>${esc(item.email)}</div>
                    <div><small>Phone</small>${esc(item.phone || "Not provided")}</div>
                    <div><small>Received</small>${ftime(item.createdAt)}</div>
                    <div><small>Status</small>${pill(item.status)}</div>
                    <div><small>Read</small>${item.isRead ? "Read" : "Unread"}</div>
                </div>
                <div style="margin-top:14px;padding:14px;border-radius:12px;background:#f8fafc;border:1px solid var(--line);white-space:pre-line;line-height:1.55">
                    ${esc(item.message)}
                </div>
            `);
        }

        if (a === "inqread") {
            const markRead = d.to === "1";
            await api("PATCH", "/admin/inquiries/" + id, { isRead: markRead });
            return done(markRead ? "Marked as read." : "Marked as unread.");
        }

        if (a === "inqdel") {
            if (
                await confirmDlg(
                    "Delete contact message?",
                    `Delete inquiry "${esc(d.name)}"? This cannot be undone.`,
                    "Delete"
                )
            ) {
                await api("DELETE", "/admin/inquiries/" + id);
                done("Contact message deleted.");
            }
            return;
        }

        if (a === "revaudit") {
            const au = await api(
                "GET",
                "/admin/reviews/" + id + "/audit"
            );

            return modal(`
                <div class="card-head">
                    <h2>Moderation audit trail</h2>

                    <button class="iconb" data-close aria-label="Close">
                        ${ic("x")}
                    </button>
                </div>

                ${
                    au.length
                        ? au.map(x => `
                            <div class="audit">
                                <b>${esc(x.action)}</b>
                                by ${esc(x.admin)}
                                on ${ftime(x.at)}

                                ${
                                    x.reason
                                        ? `<br>Reason: ${esc(x.reason)}`
                                        : ""
                                }
                            </div>
                        `).join("")
                        : empty(
                            "No moderation history",
                            "This review has never been moderated."
                        )
                }
            `);
        }

    } catch (x) {
        fail(x);
    }
});


/* =========================================
   19. SEARCH AND FILTER EVENTS
========================================= */

let dbt;

document.addEventListener("input", e => {
    const t = e.target;

    if (t.matches("[data-q]")) {
        document.querySelectorAll("[data-q]").forEach(i => {
            if (i !== t) {
                i.value = t.value;
            }
        });

        if (!PG) return;

        clearTimeout(dbt);

        dbt = setTimeout(() => {
            S.q = t.value.trim();
            S.page = 1;

            load();
        }, 300);
    }
});

document.addEventListener("change", async e => {
    const t = e.target;

    if (t.dataset.f && PG) {
        S.f[t.dataset.f] = t.value;
        S.page = 1;

        load();

        return;
    }

    if (t.dataset.inq) {
        try {
            await api(
                "PATCH",
                "/admin/inquiries/" + t.dataset.inq,
                { status: t.value }
            );

            done("Inquiry status updated.");
        } catch (x) {
            fail(x);
            load();
        }
    }
});


/* =========================================
   20. SIDEBAR AND MENU
========================================= */

document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
        document.querySelectorAll(".modal-bg").forEach((m, i, all) => {
            if (i === all.length - 1) {
                m.remove();
            }
        });

        tsb(false);
    }
});

const sb = $("#sidebar");
const scrim = $("#scrim");

const tsb = o => {
    sb.classList.toggle("open", o);
    scrim.classList.toggle("show", o);
};

$("#menuBtn").onclick = () => tsb(true);

scrim.onclick = () => tsb(false);

sb.querySelectorAll("a").forEach(a => {
    a.addEventListener("click", () => tsb(false));
});


/* =========================================
   21. PROFILE AND NOTIFICATION MENUS
========================================= */

const pb = $("#profBtn");
const pm = $("#profMenu");

const bb = $("#bellBtn");
const bp = $("#bellPanel");

const closeMenus = () => {
    [[pm, pb], [bp, bb]].forEach(([m, b]) => {
        m.classList.remove("open");
        b.setAttribute("aria-expanded", "false");
    });
};

[[pm, pb], [bp, bb]].forEach(([m, b]) => {
    b.onclick = e => {
        e.stopPropagation();

        const o = !m.classList.contains("open");

        closeMenus();

        m.classList.toggle("open", o);

        b.setAttribute("aria-expanded", o);
    };
});

document.addEventListener("click", closeMenus);


/* =========================================
   22. NOTIFICATION REFRESH
========================================= */

function paintBell(s) {
    if (!s) return;
    const unreadMsgs = s.unreadInquiries ?? s.newInquiries ?? 0;
    $("#bellDot").hidden = !(
        s.pendingApprovals || unreadMsgs
    );

    bp.innerHTML = `
        <p>
            <a href="#approvals">
                <b>${s.pendingApprovals} pending approvals</b>
                <small>Courses waiting for review</small>
            </a>
        </p>

        <p>
            <a href="#inquiries">
                <b>${unreadMsgs} unread contact messages</b>
                <small>${s.newInquiries || 0} unresolved inquiries</small>
            </a>
        </p>
    `;
}

async function refreshBell() {
    try {
        const s = await api("GET", "/admin/stats");
        paintBell(s);
    } catch (e) {}
}


/* =========================================
   23. USER DISPLAY
========================================= */

function paintUser() {
    $("#uName").textContent =
        $("#uName2").textContent = user.name;

    $("#uAv").textContent = inits(user.name);
}


/* =========================================
   24. INITIALIZATION
========================================= */

if (token && user && user.role === CONFIG.requiredRole) {
    paintUser();

    $("#today").textContent = new Date().toLocaleDateString(
        undefined,
        {
            weekday: "long",
            day: "numeric",
            month: "long"
        }
    );

    if (demo) {
        document.body.insertAdjacentHTML(
            "afterbegin",
            '<div class="banner" style="margin:0;border-radius:0;text-align:center">Demo mode: showing sample data. Sign in as an administrator to manage real data.</div>'
        );

        $(".sidebar").style.top = "38px";
        $(".topbar").style.top = "38px";
    }

    if (location.hash && location.hash !== "#overview") {
        refreshBell();
    }

    window.addEventListener("hashchange", route);

    route();
}
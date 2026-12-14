const me = {
    name: "Amara Nair",
    role: "instructor"
};

const levels = ["Beginner", "Intermediate", "Advanced"];

const categories = [
    "Web Development",
    "Data Science",
    "Cybersecurity",
    "Cloud",
    "AI & ML"
];

let courses = [
    {
        id: 1,
        title: "Full-Stack React",
        description: "Learn modern frontend and backend development using React.",
        cat: "Web Development",
        level: "Intermediate",
        students: 148,
        status: "published",
        rating: 4.7
    },
    {
        id: 2,
        title: "Python for Data Analysis",
        description: "Learn Python, Pandas and data visualization.",
        cat: "Data Science",
        level: "Beginner",
        students: 212,
        status: "published",
        rating: 4.8
    },
    {
        id: 3,
        title: "Ethical Hacking Basics",
        description: "Introduction to cybersecurity and ethical hacking.",
        cat: "Cybersecurity",
        level: "Beginner",
        students: 96,
        status: "published",
        rating: 4.5
    },
    {
        id: 4,
        title: "AWS Cloud Practitioner",
        description: "Understand cloud computing and AWS fundamentals.",
        cat: "Cloud",
        level: "Beginner",
        students: 131,
        status: "published",
        rating: 4.6
    },
    {
        id: 5,
        title: "Machine Learning in Practice",
        description: "Explore machine learning concepts and practical projects.",
        cat: "AI & ML",
        level: "Advanced",
        students: 74,
        status: "pending",
        rating: 0
    },
    {
        id: 6,
        title: "Docker and Kubernetes",
        description: "Learn containerization and deployment.",
        cat: "Cloud",
        level: "Intermediate",
        students: 0,
        status: "draft",
        rating: 0
    }
];

const studentNames = [
    "Riya Menon",
    "Arjun Das",
    "Fatima Noor",
    "Liam Chen",
    "Sana Iqbal",
    "Noah Park",
    "Meera Pillai",
    "Omar Haddad",
    "Lucia Rossi",
    "Dev Patel",
    "Hana Sato",
    "Zoe Adams"
];

const students = studentNames.map((name, index) => ({
    id: index + 1,
    name,
    email: name.toLowerCase().replace(" ", ".") + "@mail.com",
    course: courses[index % 5].title,
    date: `2026-0${1 + index % 9}-${10 + index}`,
    progress: [100, 64, 88, 12, 100, 45, 73, 100, 30, 91, 55, 100][index],
    score: [92, 71, 85, 48, 96, 62, 78, 89, 54, 83, 67, 94][index]
}));

let reviews = [
    {
        stars: 5,
        student: "Riya Menon",
        course: courses[0].title,
        text: "Clear lessons and great projects."
    },
    {
        stars: 4,
        student: "Liam Chen",
        course: courses[1].title,
        text: "Pacing is good; wanted more datasets."
    },
    {
        stars: 5,
        student: "Fatima Noor",
        course: courses[2].title,
        text: "Labs felt like real work."
    },
    {
        stars: 3,
        student: "Omar Haddad",
        course: courses[3].title,
        text: "Needs more practice exercises."
    },
    {
        stars: 5,
        student: "Hana Sato",
        course: courses[1].title,
        text: "Best data course I have taken."
    }
];

let quizzes = [
    {
        id: 1,
        title: "React Fundamentals Check",
        course: courses[0].title,
        pass: 60,
        questions: [
            {
                q: "Which hook stores state?",
                o: ["useState", "useRef", "useMemo", "useId"],
                a: 0,
                m: 5
            }
        ]
    },
    {
        id: 2,
        title: "Pandas Midterm",
        course: courses[1].title,
        pass: 70,
        questions: [
            {
                q: "Method to drop null rows?",
                o: ["dropna", "fillna", "isna", "drop"],
                a: 0,
                m: 5
            }
        ]
    }
];

let charts = [];

let currentQuizQuestions = [];

const $ = selector => document.querySelector(selector);

const $$ = selector => [...document.querySelectorAll(selector)];

const wait = value => new Promise(resolve => {
    setTimeout(() => resolve(value), 150);
});

const api = {
    getCourses: () => wait(courses),

    getStudents: () => wait(students),

    getReviews: () => wait(reviews),

    getQuizzes: () => wait(quizzes),

    saveCourse: course => {
        const newCourse = {
            id: Date.now(),
            students: 0,
            rating: 0,
            ...course
        };

        courses.push(newCourse);

        return wait(newCourse);
    },

    deleteCourse: id => {
        courses = courses.filter(course => course.id !== Number(id));

        return wait(true);
    },

    saveQuiz: quiz => {
        const newQuiz = {
            id: Date.now(),
            ...quiz
        };

        quizzes.push(newQuiz);

        return wait(newQuiz);
    }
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
    }, 3000);
}

function ask(message) {
    return Promise.resolve(window.confirm(message));
}

function empty(title, description) {
    return `
        <div class="empty">
            <h3>${escapeHTML(title)}</h3>
            <p>${escapeHTML(description)}</p>
        </div>
    `;
}

function loading() {
    return `
        <div class="card">
            <div class="loading"></div>
            <div class="loading"></div>
            <div class="loading"></div>
        </div>
    `;
}

function stars(number) {
    const rating = Math.max(0, Math.min(5, Math.round(Number(number) || 0)));

    return `
        <span class="stars">
            ${"★".repeat(rating)}${"☆".repeat(5 - rating)}
        </span>
    `;
}

function statusPill(status) {
    const labels = {
        published: "Published",
        draft: "Draft",
        pending: "Pending approval"
    };

    return `
        <span class="pill ${escapeHTML(status)}">
            ${labels[status] || escapeHTML(status)}
        </span>
    `;
}

function courseInitial(title) {
    const letters = String(title)
        .split(" ")
        .map(word => word[0])
        .slice(0, 2)
        .join("");

    return `
        <div class="th">
            ${escapeHTML(letters)}
        </div>
    `;
}

function updateNavigation(page) {
    $$(".sidebar .nav a").forEach(link => {
        link.classList.toggle(
            "active",
            link.getAttribute("href") === `#${page}`
        );

        link.classList.toggle(
            "on",
            link.getAttribute("href") === `#${page}`
        );
    });
}

function destroyCharts() {
    charts.forEach(chart => chart.destroy());
    charts = [];
}

function createChart(selector, config) {
    const canvas = $(selector);

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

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
            <input
                type="search"
                id="tableSearch"
                placeholder="${escapeHTML(placeholder)}"
            >

            ${filterOptions.length ? `
                <select id="tableFilter">
                    <option value="">All</option>
                    ${filterOptions.map(option => `
                        <option value="${escapeHTML(option.value)}">
                            ${escapeHTML(option.label)}
                        </option>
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
        const search = searchInput
            ? searchInput.value.toLowerCase()
            : "";

        const filter = filterInput
            ? filterInput.value
            : "";

        const filtered = data.filter(item => {
            const matchesSearch = JSON.stringify(item)
                .toLowerCase()
                .includes(search);

            const matchesFilter = !filter ||
                item[filterKey] === filter;

            return matchesSearch && matchesFilter;
        });

        output.innerHTML = filtered.length
            ? render(filtered)
            : empty("No results found", "Try another search or filter.");
    }

    if (searchInput) {
        searchInput.addEventListener("input", draw);
    }

    if (filterInput) {
        filterInput.addEventListener("change", draw);
    }

    draw();
}

const pages = {

    async dashboard() {
        const [courseData, studentData, reviewData] = await Promise.all([
            api.getCourses(),
            api.getStudents(),
            api.getReviews()
        ]);

        const ratedCourses = courseData.filter(course => course.rating > 0);

        const averageRating = ratedCourses.length
            ? (
                ratedCourses.reduce((sum, course) => sum + course.rating, 0) /
                ratedCourses.length
            ).toFixed(1)
            : "0.0";

        const totalStudents = courseData.reduce(
            (sum, course) => sum + course.students,
            0
        );

        const completed = studentData.filter(
            student => student.progress === 100
        ).length;

        const stats = [
            ["Total Courses", courseData.length],
            ["Published Courses", courseData.filter(c => c.status === "published").length],
            ["Total Students", totalStudents],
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
                    `).join("")}
                </div>

                <div class="card">
                    <div class="card-head">
                        <h3>Students Needing Attention</h3>
                        <a href="#students">View students</a>
                    </div>

                    ${studentData.filter(student => student.progress < 30).map(student => `
                        <div class="student-item">
                            <h4>${escapeHTML(student.name)}</h4>
                            <p>${escapeHTML(student.course)}</p>
                            <p>Progress: ${student.progress}%</p>
                        </div>
                    `).join("") || empty(
                        "All caught up",
                        "No students are currently falling behind."
                    )}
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
                            ${courseInitial(course.title)}
                            <div>
                                <h4>${escapeHTML(course.title)}</h4>
                                <p>${escapeHTML(course.cat)}</p>
                            </div>
                            ${statusPill(course.status)}
                        </div>
                    `).join("")}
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
                    <a href="#create" class="btn">Create Course</a>
                </div>

                ${searchBar("Search courses", [
                    { value: "published", label: "Published" },
                    { value: "draft", label: "Draft" },
                    { value: "pending", label: "Pending" }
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
                                        ${courseInitial(course.title)}
                                        <b>${escapeHTML(course.title)}</b>
                                    </div>
                                </td>
                                <td>${escapeHTML(course.cat)}</td>
                                <td>${escapeHTML(course.level)}</td>
                                <td>${course.students}</td>
                                <td>${statusPill(course.status)}</td>
                                <td>
                                    ${course.rating
                                        ? `${stars(course.rating)} ${course.rating}`
                                        : "-"
                                    }
                                </td>
                                <td>
                                    <button class="btn alt sm"
                                        data-action="view"
                                        data-id="${course.id}">
                                        View
                                    </button>

                                    <button class="btn del sm"
                                        data-action="delete-course"
                                        data-id="${course.id}">
                                        Delete
                                    </button>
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
        $("#app").innerHTML = `
            <form id="courseForm">

                <div class="card">
                    <h3>Course Information</h3>

                    <label for="courseTitle">Course Title</label>
                    <input
                        id="courseTitle"
                        type="text"
                        placeholder="Enter course title"
                        required
                    >

                    <label for="courseDescription">Course Description</label>
                    <textarea
                        id="courseDescription"
                        rows="4"
                        placeholder="Describe your course"
                        required
                    ></textarea>

                    <div class="row">
                        <div>
                            <label for="courseCategory">Category</label>
                            <select id="courseCategory">
                                ${categories.map(category => `
                                    <option value="${escapeHTML(category)}">
                                        ${escapeHTML(category)}
                                    </option>
                                `).join("")}
                            </select>
                        </div>

                        <div>
                            <label for="courseLevel">Difficulty Level</label>
                            <select id="courseLevel">
                                ${levels.map(level => `
                                    <option value="${level}">
                                        ${level}
                                    </option>
                                `).join("")}
                            </select>
                        </div>
                    </div>

                    <label for="courseThumbnail">Course Thumbnail</label>
                    <input
                        type="file"
                        id="courseThumbnail"
                        accept="image/*"
                    >

                    <img
                        id="thumbnailPreview"
                        hidden
                        alt="Thumbnail preview"
                        style="max-width:220px;margin-top:15px;border-radius:12px"
                    >
                </div>

                <div class="card">
                    <h3>Learning Objectives</h3>
                    <textarea
                        id="courseObjectives"
                        rows="4"
                        placeholder="Enter one objective per line"
                    ></textarea>

                    <h3>Requirements</h3>
                    <textarea
                        id="courseRequirements"
                        rows="4"
                        placeholder="Enter one requirement per line"
                    ></textarea>
                </div>

                <div class="card">
                    <div class="card-head">
                        <h3>Course Lessons</h3>
                        <button type="button" class="btn alt" id="addLesson">
                            + Add Lesson
                        </button>
                    </div>

                    <div id="lessonContainer"></div>
                </div>

                <div class="card">
                    <h3>Course Quiz</h3>

                    <label for="passingScore">Passing Score (%)</label>
                    <input
                        id="passingScore"
                        type="number"
                        min="1"
                        max="100"
                        value="60"
                    >

                    <div id="questionContainer"></div>

                    <button type="button" class="btn alt" id="addCourseQuestion">
                        + Add Question
                    </button>
                </div>

                <div class="form-actions">
                    <button type="button" class="btn alt"
                        data-action="save-draft">
                        Save as Draft
                    </button>

                    <button type="button" class="btn"
                        data-action="submit-course">
                        Submit for Approval
                    </button>
                </div>

            </form>
        `;

        addLesson();
        addCourseQuestion();

        $("#addLesson").addEventListener("click", addLesson);
        $("#addCourseQuestion").addEventListener("click", addCourseQuestion);

        $("#courseThumbnail").addEventListener("change", event => {
            const file = event.target.files[0];

            if (!file) return;

            if (!file.type.startsWith("image/")) {
                toast("Please select an image file.", true);
                return;
            }

            const reader = new FileReader();

            reader.onload = () => {
                $("#thumbnailPreview").src = reader.result;
                $("#thumbnailPreview").hidden = false;
            };

            reader.readAsDataURL(file);
        });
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
                                    <div class="prog">
                                        <i style="width:${student.progress}%"></i>
                                    </div>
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
        const [quizData, courseData] = await Promise.all([
            api.getQuizzes(),
            api.getCourses()
        ]);

        currentQuizQuestions = [];

        $("#app").innerHTML = `
            <div class="card">
                <h3>Create New Quiz</h3>

                <label for="quizTitle">Quiz Title</label>
                <input id="quizTitle" placeholder="Enter quiz title">

                <div class="row">
                    <div>
                        <label for="quizCourse">Select Course</label>
                        <select id="quizCourse">
                            ${courseData.map(course => `
                                <option value="${escapeHTML(course.title)}">
                                    ${escapeHTML(course.title)}
                                </option>
                            `).join("")}
                        </select>
                    </div>

                    <div>
                        <label for="quizPass">Passing Score (%)</label>
                        <input id="quizPass" type="number" value="60" min="1" max="100">
                    </div>
                </div>

                <div class="item">
                    <label for="quizQuestion">Question</label>
                    <input id="quizQuestion" placeholder="Enter question">

                    <div class="row">
                        ${[1, 2, 3, 4].map(number => `
                            <input class="quiz-option"
                                placeholder="Option ${number}">
                        `).join("")}
                    </div>

                    <div class="row">
                        <div>
                            <label for="quizAnswer">Correct Answer</label>
                            <select id="quizAnswer">
                                ${[1, 2, 3, 4].map((number, index) => `
                                    <option value="${index}">
                                        Option ${number}
                                    </option>
                                `).join("")}
                            </select>
                        </div>

                        <div>
                            <label for="quizMarks">Marks</label>
                            <input id="quizMarks" type="number" value="5" min="1">
                        </div>
                    </div>

                    <button class="btn alt" type="button"
                        data-action="add-quiz-question">
                        Add Question
                    </button>
                </div>

                <p id="questionCount">0 questions added.</p>

                <button class="btn" type="button"
                    data-action="save-quiz">
                    Save Quiz
                </button>
            </div>

            <div class="card">
                <h3>Existing Quizzes</h3>

                ${quizData.length ? quizData.map(quiz => `
                    <div class="quiz-item">
                        <h4>${escapeHTML(quiz.title)}</h4>
                        <p>Course: ${escapeHTML(quiz.course)}</p>
                        <p>Passing Score: ${quiz.pass}%</p>
                        <p>Questions: ${quiz.questions.length}</p>
                    </div>
                `).join("") : empty(
                    "No quizzes found",
                    "Create your first quiz."
                )}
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
                            ${students.map(student => `
                                <tr>
                                    <td>${escapeHTML(student.name)}</td>
                                    <td>${escapeHTML(student.course)}</td>
                                    <td>${student.score}%</td>
                                    <td>
                                        ${student.score >= 60 ? "Passed" : "Failed"}
                                    </td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    },

    async performance() {
        $("#app").innerHTML = `
            <div class="grid2">
                <div class="card">
                    <h3>Student Enrollments</h3>
                    <div class="chart-container">
                        <canvas id="enrollmentChart"></canvas>
                    </div>
                </div>

                <div class="card">
                    <h3>Course Completion</h3>
                    <div class="chart-container">
                        <canvas id="completionChart"></canvas>
                    </div>
                </div>

                <div class="card">
                    <h3>Quiz Performance</h3>
                    <div class="chart-container">
                        <canvas id="quizChart"></canvas>
                    </div>
                </div>

                <div class="card">
                    <h3>Weekly Learning Activity</h3>
                    <div class="chart-container">
                        <canvas id="activityChart"></canvas>
                    </div>
                </div>

                <div class="card">
                    <h3>Course Ratings</h3>
                    <div class="chart-container">
                        <canvas id="ratingChart"></canvas>
                    </div>
                </div>
            </div>
        `;

        createChart("#enrollmentChart", {
            type: "line",
            data: {
                labels: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
                datasets: [{
                    label: "Enrollments",
                    data: [34, 52, 81, 96, 120, 88],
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
                labels: courses.slice(0, 5).map(course => course.title),
                datasets: [{
                    label: "Completion (%)",
                    data: [62, 71, 48, 66, 80],
                    backgroundColor: "#3368A0"
                }]
            }
        });

        createChart("#quizChart", {
            type: "bar",
            data: {
                labels: ["React", "Python", "Security", "Cloud", "AI"],
                datasets: [{
                    label: "Average Score",
                    data: [78, 84, 69, 75, 88],
                    backgroundColor: "#66A3BF"
                }]
            }
        });

        createChart("#activityChart", {
            type: "bar",
            data: {
                labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
                datasets: [{
                    label: "Learning Hours",
                    data: [42, 55, 61, 48, 39, 70, 52],
                    backgroundColor: "#3368A0"
                }]
            }
        });

        createChart("#ratingChart", {
            type: "doughnut",
            data: {
                labels: ["5 Stars", "4 Stars", "3 Stars", "2 Stars", "1 Star"],
                datasets: [{
                    data: [58, 27, 9, 4, 2],
                    backgroundColor: [
                        "#3368A0",
                        "#66A3BF",
                        "#C8DFDB",
                        "#e2c27a",
                        "#b3433b"
                    ]
                }]
            }
        });
    },

    async reviews() {
        const data = await api.getReviews();

        $("#app").innerHTML = `
            <div class="card">
                <h3>Reviews & Feedback</h3>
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

        const completed = data.filter(
            student => student.progress === 100
        );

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
                                        <td>
                                            <span class="pill published">Completed</span>
                                        </td>
                                    </tr>
                                `).join("")}
                            </tbody>
                        </table>
                    </div>
                ` : empty(
                    "No certificates available",
                    "Certificates will appear when students complete courses."
                )}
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
                    <h4>Course Management</h4>
                    <p>You can create and manage your courses here.</p>
                </div>

                <div class="notification-item">
                    <h4>Student Updates</h4>
                    <p>Student activity and feedback will appear here.</p>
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

                <button class="btn" data-action="save-profile">
                    Save Profile
                </button>
            </div>
        `;
    },

    async settings() {
        $("#app").innerHTML = `
            <div class="card">
                <h3>Account Settings</h3>

                <label class="setting-option">
                    <input type="checkbox" id="reviewNotifications" checked>
                    Email me about new reviews
                </label>

                <label class="setting-option">
                    <input type="checkbox" id="approvalNotifications" checked>
                    Email me about course approval
                </label>

                <label class="setting-option">
                    <input type="checkbox" id="studentNotifications" checked>
                    Email me about new student enrollments
                </label>

                <button class="btn" data-action="save-settings">
                    Save Settings
                </button>
            </div>
        `;
    },

    async logout() {
        $("#app").innerHTML = `
            <div class="card">
                <h3>Logout</h3>
                <p>Are you sure you want to leave your instructor dashboard?</p>

                <button class="btn" data-action="confirm-logout">
                    Logout
                </button>

                <button class="btn alt" data-action="cancel-logout">
                    Cancel
                </button>
            </div>
        `;
    }
};

function addLesson() {
    const container = $("#lessonContainer");

    if (!container) return;

    const item = document.createElement("div");

    item.className = "item lesson-item";

    item.innerHTML = `
        <label>Lesson Title</label>
        <input class="lesson-title" placeholder="Enter lesson title">

        <label>Video URL</label>
        <input class="lesson-url" type="url" placeholder="Enter video URL">

        <button type="button" class="btn del sm remove-lesson">
            Remove Lesson
        </button>
    `;

    item.querySelector(".remove-lesson").addEventListener("click", () => {
        item.remove();
    });

    container.appendChild(item);
}

function addCourseQuestion() {
    const container = $("#questionContainer");

    if (!container) return;

    const item = document.createElement("div");

    item.className = "item course-question";

    item.innerHTML = `
        <label>Question</label>
        <input class="question-title" placeholder="Enter question">

        <div class="row">
            ${[1, 2, 3, 4].map(number => `
                <input class="question-option" placeholder="Option ${number}">
            `).join("")}
        </div>

        <label>Correct Answer</label>
        <select class="question-answer">
            ${[1, 2, 3, 4].map((number, index) => `
                <option value="${index}">Option ${number}</option>
            `).join("")}
        </select>

        <label>Marks</label>
        <input class="question-marks" type="number" min="1" value="5">

        <button type="button" class="btn del sm remove-question">
            Remove Question
        </button>
    `;

    item.querySelector(".remove-question").addEventListener("click", () => {
        item.remove();
    });

    container.appendChild(item);
}

async function saveCourse(action) {
    const title = $("#courseTitle");
    const description = $("#courseDescription");

    if (!title.value.trim() || !description.value.trim()) {
        toast("Course title and description are required.", true);
        return;
    }

    const passingScore = Number($("#passingScore").value);

    if (passingScore < 1 || passingScore > 100) {
        toast("Passing score must be between 1 and 100.", true);
        return;
    }

    const lessons = $$(".lesson-item").map(item => ({
        title: item.querySelector(".lesson-title").value.trim(),
        video: item.querySelector(".lesson-url").value.trim()
    })).filter(lesson => lesson.title);

    if (action === "submit-course" && lessons.length === 0) {
        toast("Add at least one lesson before submitting.", true);
        return;
    }

    const questions = $$(".course-question").map(item => ({
        q: item.querySelector(".question-title").value.trim(),
        o: [...item.querySelectorAll(".question-option")]
            .map(option => option.value.trim()),
        a: Number(item.querySelector(".question-answer").value),
        m: Number(item.querySelector(".question-marks").value)
    })).filter(question => question.q);

    const file = $("#courseThumbnail").files[0];

    let thumbnail = "";

    if (file) {
        thumbnail = await new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error("Unable to read thumbnail."));

            reader.readAsDataURL(file);
        });
    }

    await api.saveCourse({
        title: title.value.trim(),
        description: description.value.trim(),
        cat: $("#courseCategory").value,
        level: $("#courseLevel").value,
        thumbnail,
        objectives: $("#courseObjectives").value
            .split("\n")
            .map(item => item.trim())
            .filter(Boolean),
        requirements: $("#courseRequirements").value
            .split("\n")
            .map(item => item.trim())
            .filter(Boolean),
        lessons,
        quiz: {
            pass: passingScore,
            questions
        },
        status: action === "save-draft" ? "draft" : "pending"
    });

    toast(
        action === "save-draft"
            ? "Course saved as draft."
            : "Course submitted for admin approval."
    );

    location.hash = "#manage";
}

function addQuizQuestion() {
    const question = $("#quizQuestion").value.trim();

    const options = $$(".quiz-option").map(input =>
        input.value.trim()
    );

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

    currentQuizQuestions.push({
        q: question,
        o: options,
        a: answer,
        m: marks
    });

    $("#questionCount").textContent =
        `${currentQuizQuestions.length} question(s) added.`;

    $("#quizQuestion").value = "";

    $$(".quiz-option").forEach(input => {
        input.value = "";
    });

    toast("Question added successfully.");
}

async function saveNewQuiz() {
    const title = $("#quizTitle").value.trim();
    const course = $("#quizCourse").value;
    const pass = Number($("#quizPass").value);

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

    await api.saveQuiz({
        title,
        course,
        pass,
        questions: [...currentQuizQuestions]
    });

    currentQuizQuestions = [];

    toast("Quiz saved successfully.");

    await route();
}

async function route() {
    destroyCharts();

    let page = (location.hash || "#dashboard").slice(1);

    const allowedPages = [
        "dashboard",
        "courses",
        "create",
        "manage",
        "students",
        "quizzes",
        "performance",
        "reviews",
        "certificates",
        "notifications",
        "profile",
        "settings",
        "logout"
    ];

    if (!allowedPages.includes(page)) {
        page = "dashboard";
    }

    const navLink = $(`.sidebar .nav a[href="#${page}"]`);

    if (!navLink) {
        page = "dashboard";
    }

    if (me.role !== "instructor") {
        $("#app").innerHTML = empty(
            "Access denied",
            "This area is available only to instructors."
        );

        return;
    }

    const activeLink = $(`.sidebar .nav a[href="#${page}"]`);

    $("#pageTitle").textContent = activeLink
        ? activeLink.textContent.trim()
        : "Dashboard";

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

        $("#app").innerHTML = empty(
            "Unable to load page",
            error.message || "Something went wrong."
        );

        toast("Page loading failed.", true);
    }
}

document.addEventListener("click", async event => {
    const actionButton = event.target.closest("[data-action]");

    if (!actionButton) return;

    const action = actionButton.dataset.action;
    const id = actionButton.dataset.id;

    try {
        if (action === "delete-course") {
            const confirmed = await ask(
                "Are you sure you want to delete this course?"
            );

            if (!confirmed) return;

            await api.deleteCourse(id);

            toast("Course deleted successfully.");

            await route();
        }

        else if (action === "view") {
            const course = courses.find(item => item.id === Number(id));

            if (!course) return;

            alert(
                "Course: " + course.title +
                "\nCategory: " + course.cat +
                "\nLevel: " + course.level +
                "\nStudents: " + course.students +
                "\nStatus: " + course.status
            );
        }

        else if (action === "save-draft" || action === "submit-course") {
            await saveCourse(action);
        }

        else if (action === "add-quiz-question") {
            addQuizQuestion();
        }

        else if (action === "save-quiz") {
            await saveNewQuiz();
        }

        else if (action === "save-profile") {
            const name = $("#profileName").value.trim();

            if (!name) {
                toast("Please enter your name.", true);
                return;
            }

            me.name = name;

            $("#uName").textContent = me.name;
            $("#uAv").textContent = initials(me.name);

            toast("Profile updated successfully.");

            await route();
        }

        else if (action === "save-settings") {
            toast("Settings saved successfully.");
        }

        else if (action === "confirm-logout") {
            const confirmed = await ask("Are you sure you want to log out?");

            if (confirmed) {
                window.location.href = "../index.html";
            }
        }

        else if (action === "cancel-logout") {
            location.hash = "#dashboard";
        }
    } catch (error) {
        console.error("Action error:", error);
        toast(error.message || "Something went wrong.", true);
    }
});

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
    if (!event.target.closest(".menu-wrap")) {
        $("#profMenu").classList.remove("show");
        $("#profBtn").setAttribute("aria-expanded", "false");
    }
});

const globalSearch = $('[data-filter="q"]');

if (globalSearch) {
    globalSearch.addEventListener("input", event => {
        const search = event.target.value.toLowerCase();

        const content = $("#app");

        if (!content) return;

        content.querySelectorAll(
            "table tbody tr, .review-item, .notification-item, .course-item"
        ).forEach(item => {
            item.style.display = item.textContent.toLowerCase().includes(search)
                ? ""
                : "none";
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

window.addEventListener("hashchange", route);

route();
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { connectDB, disconnectDB } from "../config/db.js";
import {
  ActivityLog,
  Category,
  Certificate,
  Course,
  Enrollment,
  Inquiry,
  Quiz,
  QuizAttempt,
  Review,
  Settings,
  User
} from "../models/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const daysAgo = (n) => new Date(Date.now() - n * 86400000);

const DEMO_CATEGORIES = [
  "Web Development",
  "Data Science",
  "UI/UX Design",
  "Cloud & DevOps",
  "Business & Strategy",
  "AI & Machine Learning",
  "Cybersecurity",
  "Mobile Engineering"
];

const DEMO_INSTRUCTORS = [
  "Dr. Priya Menon",
  "Arun Kumar",
  "Sara Thomas",
  "Vikram Rao",
  "Leena Joseph",
  "Faisal Ahmed",
  "Neha Kapoor",
  "Mathew Philip"
];

const DEMO_FIRST_NAMES = [
  "Aisha",
  "Rohan",
  "Meera",
  "Arjun",
  "Fathima",
  "Kiran",
  "Sneha",
  "Hari",
  "Nadia",
  "Vishnu",
  "Anjali",
  "Imran",
  "Divya",
  "Jacob"
];

const DEMO_LAST_NAMES = [
  "Rahman",
  "Nair",
  "Thomas",
  "Das",
  "Noor",
  "Menon",
  "Pillai",
  "Krishnan"
];

const DEMO_COURSES = [
  ["Python Foundations", 1, "published", 0],
  ["Responsive Web Design", 0, "published", 0],
  ["React for Beginners", 0, "published", 49],
  ["Machine Learning Essentials", 5, "published", 79],
  ["Figma UX Basics", 2, "pending", 0],
  ["AWS Cloud Practitioner", 3, "published", 59],
  ["Ethical Hacking 101", 6, "pending", 39],
  ["Android with Kotlin", 7, "published", 49],
  ["Business Analytics", 4, "draft", 29],
  ["Deep Learning Basics", 5, "published", 99],
  ["Docker and Kubernetes", 3, "pending", 69],
  ["SQL for Data Science", 1, "rejected", 0],
  ["Intro to Cybersecurity", 6, "published", 0],
  ["Product Strategy", 4, "pending", 49]
];

export async function seedDatabase({
  adminEmail = process.env.SEED_ADMIN_EMAIL,
  adminPassword = process.env.SEED_ADMIN_PASSWORD,
  demo = false,
  demoPassword = "Password123!"
} = {}) {
  if (!adminEmail || !adminPassword) {
    throw new Error(
      "SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set in backend/.env before seeding."
    );
  }

  await Settings.getPlatformSettings();

  const normalizedAdminEmail = adminEmail.trim().toLowerCase();
  const existingAdmin = await User.findOne({ email: normalizedAdminEmail });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await User.create({
      name: "Admin User",
      email: normalizedAdminEmail,
      passwordHash,
      role: "admin",
      active: true
    });
  }

  if (!demo) {
    return { adminCreated: !existingAdmin, demoSeeded: false };
  }

  // Upsert demo categories idempotently
  const catDocs = [];
  for (const name of DEMO_CATEGORIES) {
    const existingCat = await Category.findOne({ nameLower: name.toLowerCase() });
    if (existingCat) {
      catDocs.push(existingCat);
    } else {
      catDocs.push(await Category.create({ name }));
    }
  }

  const sharedDemoHash = await bcrypt.hash(demoPassword, 10);

  // Upsert demo instructors
  const instDocs = [];
  for (let i = 0; i < DEMO_INSTRUCTORS.length; i += 1) {
    const name = DEMO_INSTRUCTORS[i];
    const email =
      name
        .toLowerCase()
        .replace(/[^a-z ]/g, "")
        .replace(/ +/g, ".") + "@bridgex.com";

    let doc = await User.findOne({ email });
    if (!doc) {
      doc = await User.create({
        name,
        email,
        phone: `98000001${String(i).padStart(2, "0")}`,
        passwordHash: sharedDemoHash,
        role: "instructor",
        active: i !== 6,
        canCreate: i !== 5,
        createdAt: daysAgo(150 - i * 15)
      });
    }
    instDocs.push(doc);
  }

  // Upsert demo students
  const studentDocs = [];
  for (let i = 0; i < 20; i += 1) {
    const name = `${DEMO_FIRST_NAMES[i % 14]} ${DEMO_LAST_NAMES[(i * 3) % 8]}`;
    const email =
      name.toLowerCase().replace(" ", ".") + (i > 13 ? i : "") + "@example.com";
    let doc = await User.findOne({ email });
    if (!doc) {
      doc = await User.create({
        name,
        email,
        phone: `97000002${String(i).padStart(2, "0")}`,
        passwordHash: sharedDemoHash,
        role: "student",
        active: i % 9 !== 4,
        createdAt: daysAgo(140 - i * 5)
      });
    }
    studentDocs.push(doc);
  }

  // Upsert demo courses
  const courseDocs = [];
  const levels = ["Beginner", "Intermediate", "Advanced"];
  for (let i = 0; i < DEMO_COURSES.length; i += 1) {
    const [title, catIdx, status, price] = DEMO_COURSES[i];
    const instructor = instDocs[i % instDocs.length];
    let doc = await Course.findOne({ title, instructor: instructor._id });
    if (!doc) {
      doc = await Course.create({
        title,
        description: `A practical, project-based course on ${title}.`,
        category: catDocs[catIdx]._id,
        instructor: instructor._id,
        level: levels[i % 3],
        status,
        submittedAt: daysAgo(5 + i * 7),
        rejectionReason:
          status === "rejected" ? "The curriculum is missing lesson videos." : "",
        objectives: [
          `Understand core concepts of ${title}`,
          `Build real-world projects with ${title}`
        ],
        requirements: ["Basic computer literacy", "Enthusiasm to learn"],
        lessons: [
          { title: `Introduction to ${title}`, video: "https://example.com/lesson-1" },
          { title: `${title} Core Patterns`, video: "https://example.com/lesson-2" },
          { title: `${title} Capstone Project`, video: "https://example.com/lesson-3" }
        ],
        price
      });
    }
    courseDocs.push(doc);
  }

  const publishedCourses = courseDocs.filter((c) => c.status === "published");

  // Enrollments & Certificates
  const progresses = [100, 64, 38, 12, 88, 100, 45, 72, 20, 100];
  let certCounter = 20400;
  const enrollmentsCreated = [];

  for (let i = 0; i < studentDocs.length; i += 1) {
    const student = studentDocs[i];
    for (let k = 0; k < 2; k += 1) {
      const course = publishedCourses[(i + k * 3) % publishedCourses.length];
      const progress = progresses[(i * 3 + k) % progresses.length];
      let enr = await Enrollment.findOne({ student: student._id, course: course._id });
      if (!enr) {
        enr = await Enrollment.create({
          student: student._id,
          course: course._id,
          progress,
          status: progress === 100 ? "completed" : "in-progress",
          enrolledAt: daysAgo(3 + ((i * 5 + k * 11) % 120))
        });
      }
      enrollmentsCreated.push(enr);

      if (enr.status === "completed") {
        const existingCert = await Certificate.findOne({
          student: student._id,
          course: course._id
        });
        if (!existingCert) {
          const certId = `BX-${certCounter}`;
          certCounter += 1;
          const dup = await Certificate.findOne({ certId });
          if (!dup) {
            await Certificate.create({
              certId,
              student: student._id,
              course: course._id,
              issuedAt: daysAgo(2 + i * 3),
              status: "valid"
            });
          }
        }
      }
    }
  }

  // Quizzes & Attempts
  for (let i = 0; i < Math.min(6, publishedCourses.length); i += 1) {
    const course = publishedCourses[i];
    let quiz = await Quiz.findOne({ course: course._id });
    if (!quiz) {
      quiz = await Quiz.create({
        course: course._id,
        title: `${course.title} Quiz`,
        passScore: 60,
        questions: [
          {
            q: `Which statement best describes ${course.title}?`,
            o: [
              "Hands-on foundational practice",
              "Unrelated topic",
              "Deprecated workflow",
              "None of the above"
            ],
            a: 0,
            m: 5
          },
          {
            q: `What is the recommended workflow in ${course.title}?`,
            o: [
              "Skip testing",
              "Iterative build and verify",
              "Hardcode credentials",
              "Ignore requirements"
            ],
            a: 1,
            m: 5
          }
        ]
      });

      const sampleScores = [10, 5, 10, 0, 10, 5];
      for (let k = 0; k < 5; k += 1) {
        const student = studentDocs[(i + k) % studentDocs.length];
        await QuizAttempt.create({
          quiz: quiz._id,
          student: student._id,
          score: sampleScores[k],
          total: 10,
          createdAt: daysAgo(k * 4 + i)
        });
      }
    }
  }

  // Reviews
  const existingReviewCount = await Review.countDocuments();
  if (existingReviewCount === 0) {
    const comments = [
      "Clear explanations and great projects.",
      "Good pace but more examples would help.",
      "Excellent instructor, learned a lot!",
      "Some videos felt rushed.",
      "This is spam, buy cheap followers at example.biz",
      "Loved the live coding walkthroughs."
    ];
    const ratings = [5, 4, 5, 3, 1, 5];
    for (let i = 0; i < Math.min(12, enrollmentsCreated.length); i += 1) {
      const enr = enrollmentsCreated[i * 2] || enrollmentsCreated[i];
      await Review.create({
        student: enr.student,
        course: enr.course,
        rating: ratings[i % 6],
        comment: comments[i % 6],
        hidden: false,
        createdAt: daysAgo(i * 4 + 1)
      });
    }
  }

  // Inquiries
  const existingInqCount = await Inquiry.countDocuments();
  if (existingInqCount === 0) {
    const sampleInq = [
      ["Rahul Verma", "rahul@mail.com", "Course Enquiry", "I want details on full-stack cohorts.", "new"],
      ["Sofia Khan", "sofia@mail.com", "Partnership", "Corporate training partnership inquiry.", "new"],
      ["Tom Lee", "tom@mail.com", "Technical Support", "My name is misspelled on my certificate.", "in-progress"],
      ["Anita Roy", "anita@mail.com", "General Enquiry", "How can I apply to teach on BridgeX?", "resolved"]
    ];
    for (let i = 0; i < sampleInq.length; i += 1) {
      const [name, email, subject, message, status] = sampleInq[i];
      await Inquiry.create({ name, email, subject, message, status, createdAt: daysAgo(i * 2) });
    }
  }

  // Activity logs
  const existingLogs = await ActivityLog.countDocuments();
  if (existingLogs === 0) {
    const sampleLogs = [
      ["Student registration", studentDocs[0].name, "Registered a new account", 1],
      ["Instructor registration", instDocs[0].name, "Registered as an instructor", 3],
      ["Course submission", instDocs[1].name, `Submitted ${courseDocs[4].title} for review`, 5],
      ["Course approval", "Admin User", `Approved ${courseDocs[0].title}`, 6],
      ["Enrollment", studentDocs[0].name, `Enrolled in ${courseDocs[0].title}`, 8],
      ["Quiz submission", studentDocs[1].name, `Submitted quiz for ${courseDocs[1].title}`, 10],
      ["Certificate generation", studentDocs[0].name, `Certificate BX-20400 issued for ${courseDocs[0].title}`, 12],
      ["Admin action", "Admin User", "Updated platform settings", 15]
    ];
    for (const [type, actor, details, d] of sampleLogs) {
      await ActivityLog.create({ type, actor, details, createdAt: daysAgo(d) });
    }
  }

  return { adminCreated: !existingAdmin, demoSeeded: true };
}

async function runCli() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const demo = args.includes("--demo");

  if (process.env.NODE_ENV === "production" && !force) {
    console.error("Refusing to run seed in production without --force flag.");
    process.exit(1);
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is required to run the seed script.");
    process.exit(1);
  }

  await connectDB(uri);
  const result = await seedDatabase({ demo });
  console.log("Seed completed:", JSON.stringify(result));
  await disconnectDB();
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  runCli().catch(async (err) => {
    console.error("Seed failed:", err.message);
    await disconnectDB();
    process.exit(1);
  });
}

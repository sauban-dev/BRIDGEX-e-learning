import request from "supertest";
import bcrypt from "bcryptjs";
import { createApp } from "../src/app.js";
import { Category, Course, Inquiry, Lead, Settings, User } from "../src/models/index.js";
import { clearTestDB, setupTestDB, teardownTestDB } from "./setup.js";

const app = createApp({ serveFrontend: false });

beforeAll(async () => {
  await setupTestDB();
});

beforeEach(async () => {
  await clearTestDB();
  await Settings.getPlatformSettings();
});

afterAll(async () => {
  await teardownTestDB();
});

describe("Public API", () => {
  test("lists categories and filters published courses safely", async () => {
    const catWeb = await Category.create({ name: "Web Development" });
    const catAi = await Category.create({ name: "AI & ML" });
    const hash = await bcrypt.hash("Pass1234!", 10);
    const instructor = await User.create({
      name: "Dr. Priya",
      email: "priya@bridgex.com",
      passwordHash: hash,
      role: "instructor"
    });

    await Course.create([
      {
        title: "C++ & React Basics",
        description: "Learn frontend",
        category: catWeb._id,
        instructor: instructor._id,
        level: "Beginner",
        status: "published",
        price: 0,
        lessons: [{ title: "Intro", video: "" }]
      },
      {
        title: "Advanced ML",
        description: "Deep nets",
        category: catAi._id,
        instructor: instructor._id,
        level: "Advanced",
        status: "published",
        price: 99,
        lessons: [{ title: "Intro", video: "" }, { title: "CNN", video: "" }]
      },
      {
        title: "Secret Draft",
        description: "Unpublished",
        category: catWeb._id,
        instructor: instructor._id,
        level: "Beginner",
        status: "draft",
        price: 0
      }
    ]);

    const catsRes = await request(app).get("/api/categories");
    expect(catsRes.status).toBe(200);
    expect(catsRes.body).toHaveLength(2);

    const allPub = await request(app).get("/api/courses");
    expect(allPub.status).toBe(200);
    expect(allPub.body.total).toBe(2);

    // Search with regex metacharacters (C++) must not throw
    const searchRes = await request(app).get("/api/courses").query({ q: "C++" });
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.total).toBe(1);
    expect(searchRes.body.items[0].title).toBe("C++ & React Basics");

    const paidRes = await request(app).get("/api/courses").query({ price: "paid", level: "Advanced" });
    expect(paidRes.status).toBe(200);
    expect(paidRes.body.total).toBe(1);
    expect(paidRes.body.items[0].category).toBe("AI & ML");
  });

  test("saves contact inquiries and consultation leads", async () => {
    const inqRes = await request(app).post("/api/inquiries").send({
      name: "Rahul",
      email: "rahul@example.com",
      phone: "9876543210",
      subject: "Course Enquiry",
      message: "Need syllabus details."
    });
    expect(inqRes.status).toBe(201);
    expect(inqRes.body).toEqual({ ok: true });
    expect(await Inquiry.countDocuments()).toBe(1);

    const leadRes = await request(app).post("/api/leads").send({
      name: "Anya",
      phone: "9876543210",
      countryCode: "🇮🇳 +91",
      email: "anya@school.edu",
      audience: "school",
      interest: "UI/UX Design"
    });
    expect(leadRes.status).toBe(201);
    expect(leadRes.body).toEqual({ ok: true });
    expect(await Lead.countDocuments()).toBe(1);

    // Duplicate identical inquiry within 60s returns 429
    const dupInq = await request(app).post("/api/inquiries").send({
      name: "Rahul",
      email: "rahul@example.com",
      phone: "9876543210",
      subject: "Course Enquiry",
      message: "Need syllabus details."
    });
    expect(dupInq.status).toBe(429);
  });

  test("returns course detail with curriculum, notes count, and visible reviews only", async () => {
    const cat = await Category.create({ name: "Web Dev" });
    const hash = await bcrypt.hash("Pass1234!", 10);
    const instructor = await User.create({
      name: "Inst One",
      email: "inst@bridgex.com",
      passwordHash: hash,
      role: "instructor"
    });
    const course = await Course.create({
      title: "Fullstack React",
      description: "Build apps",
      category: cat._id,
      instructor: instructor._id,
      level: "Intermediate",
      status: "published",
      price: 49,
      modules: [
        {
          title: "Foundations",
          lessons: [{ title: "JSX", contentType: "text", description: "Intro" }]
        }
      ],
      notes: [
        {
          title: "Cheat Sheet",
          fileName: "cheat.pdf",
          originalName: "cheat.pdf",
          url: "/api/media/notes/cheat.pdf",
          scope: "course"
        }
      ]
    });

    const detail = await request(app).get(`/api/courses/${course.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.title).toBe("Fullstack React");
    expect(detail.body.notesCount).toBe(1);
    expect(detail.body.modules).toHaveLength(1);
    expect(detail.body.reviews).toEqual([]);
  });
});

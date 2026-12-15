import request from "supertest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app.js";
import { Category, Certificate, Course, Quiz, Settings, User } from "../src/models/index.js";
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

describe("Student API", () => {
  test("enroll, progress to 100 issues certificate, revoked cert stays revoked, server-side quiz grading", async () => {
    const hash = await bcrypt.hash("Pass1234!", 10);
    const [student, instructor] = await Promise.all([
      User.create({
        name: "Riya Menon",
        email: "riya@example.com",
        passwordHash: hash,
        role: "student"
      }),
      User.create({
        name: "Dr. Priya",
        email: "priya@bridgex.com",
        passwordHash: hash,
        role: "instructor"
      })
    ]);

    const token = jwt.sign({ sub: student.id, role: "student" }, process.env.JWT_SECRET, {
      expiresIn: "1d"
    });

    const cat = await Category.create({ name: "Web Development" });
    const course = await Course.create({
      title: "React Basics",
      description: "Learn React",
      category: cat._id,
      instructor: instructor._id,
      status: "published",
      lessons: [{ title: "JSX", video: "" }, { title: "Hooks", video: "" }]
    });

    const quiz = await Quiz.create({
      course: course._id,
      title: "React Checkpoint",
      passScore: 60,
      questions: [
        { q: "What is JSX?", o: ["Syntax", "DB", "OS", "CSS"], a: 0, m: 5 },
        { q: "State hook?", o: ["useRef", "useState", "useId", "useMemo"], a: 1, m: 5 }
      ]
    });

    const enrollRes = await request(app)
      .post(`/api/student/courses/${course.id}/enroll`)
      .set("Authorization", `Bearer ${token}`);
    expect(enrollRes.status).toBe(201);

    // Duplicate enroll returns 409
    const dupEnroll = await request(app)
      .post(`/api/student/courses/${course.id}/enroll`)
      .set("Authorization", `Bearer ${token}`);
    expect(dupEnroll.status).toBe(409);

    // Update progress to 100 auto-issues Certificate
    const progRes = await request(app)
      .patch(`/api/student/courses/${course.id}/progress`)
      .set("Authorization", `Bearer ${token}`)
      .send({ progress: 100 });
    expect(progRes.status).toBe(200);
    expect(progRes.body.status).toBe("completed");
    expect(progRes.body.certificateId).toMatch(/^BX-\d+$/);

    // Revoke certificate and ensure updating progress to 100 again does not restore it
    await Certificate.updateOne({ certId: progRes.body.certificateId }, { status: "revoked" });
    await request(app)
      .patch(`/api/student/courses/${course.id}/progress`)
      .set("Authorization", `Bearer ${token}`)
      .send({ progress: 100 });
    const certDoc = await Certificate.findOne({ certId: progRes.body.certificateId });
    expect(certDoc.status).toBe("revoked");

    // GET quizzes must not expose correct answers `a`
    const quizzesRes = await request(app)
      .get("/api/student/quizzes")
      .set("Authorization", `Bearer ${token}`);
    expect(quizzesRes.status).toBe(200);
    expect(quizzesRes.body).toHaveLength(1);
    expect(quizzesRes.body[0].questions[0].a).toBeUndefined();

    // Attempt quiz
    const attemptRes = await request(app)
      .post(`/api/student/quizzes/${quiz.id}/attempt`)
      .set("Authorization", `Bearer ${token}`)
      .send({ answers: [0, 1] });
    expect(attemptRes.status).toBe(201);
    expect(attemptRes.body).toEqual({ score: 10, total: 10, passed: true });

    const overviewRes = await request(app)
      .get("/api/student/overview")
      .set("Authorization", `Bearer ${token}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.coursesEnrolled).toBe(1);
    expect(overviewRes.body.quizzesCompleted).toBe(1);
    expect(overviewRes.body.avgQuizScore).toBe(100);
  });
});

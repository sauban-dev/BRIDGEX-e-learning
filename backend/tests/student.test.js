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
  test("enroll, learn lessons, genuine progress calculation, quiz completion gate, PDF certificate & public verify", async () => {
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
      modules: [
        {
          title: "Module 1",
          order: 0,
          lessons: [
            { title: "JSX", videoUrl: "https://example.com/jsx.mp4", description: "Intro JSX" },
            { title: "Hooks", videoUrl: "https://example.com/hooks.mp4", description: "State hooks" }
          ]
        }
      ],
      completionRules: { requireAllLessons: true, requireQuizPass: true }
    });

    const quiz = await Quiz.create({
      course: course._id,
      title: "React Checkpoint",
      passScore: 60,
      allowRetakes: true,
      maxAttempts: 2,
      questions: [
        { q: "What is JSX?", o: ["Syntax", "DB", "OS", "CSS"], a: 0, m: 5 },
        { q: "State hook?", o: ["useRef", "useState", "useId", "useMemo"], a: 1, m: 5 }
      ]
    });

    // Unenrolled student cannot access learning content
    const blockedLearn = await request(app)
      .get(`/api/student/courses/${course.id}/learn`)
      .set("Authorization", `Bearer ${token}`);
    expect(blockedLearn.status).toBe(403);

    const enrollRes = await request(app)
      .post(`/api/student/courses/${course.id}/enroll`)
      .set("Authorization", `Bearer ${token}`);
    expect(enrollRes.status).toBe(201);

    // Duplicate enroll returns 409
    const dupEnroll = await request(app)
      .post(`/api/student/courses/${course.id}/enroll`)
      .set("Authorization", `Bearer ${token}`);
    expect(dupEnroll.status).toBe(409);

    const learnRes = await request(app)
      .get(`/api/student/courses/${course.id}/learn`)
      .set("Authorization", `Bearer ${token}`);
    expect(learnRes.status).toBe(200);
    expect(learnRes.body.enrollment.progress).toBe(0);
    const lessonIds = learnRes.body.course.modules[0].lessons.map((l) => l.id);
    expect(lessonIds).toHaveLength(2);

    // Viewing learning content / bookmarking last lesson must NOT increase course progress
    await request(app)
      .patch(`/api/student/courses/${course.id}/last-lesson`)
      .set("Authorization", `Bearer ${token}`)
      .send({ lessonId: lessonIds[0] });
    const afterBookmark = await request(app)
      .get(`/api/student/courses/${course.id}/learn`)
      .set("Authorization", `Bearer ${token}`);
    expect(afterBookmark.body.enrollment.progress).toBe(0);

    // Complete lesson 1 -> progress 50%
    const comp1 = await request(app)
      .post(`/api/student/courses/${course.id}/lessons/${lessonIds[0]}/complete`)
      .set("Authorization", `Bearer ${token}`);
    expect(comp1.status).toBe(200);
    expect(comp1.body.progress).toBe(50);

    // Completing lesson 1 again is idempotent (still 50%)
    const comp1Dup = await request(app)
      .post(`/api/student/courses/${course.id}/lessons/${lessonIds[0]}/complete`)
      .set("Authorization", `Bearer ${token}`);
    expect(comp1Dup.body.progress).toBe(50);

    // Complete lesson 2 -> progress 100%, but certificate waits until required quiz is passed
    const comp2 = await request(app)
      .post(`/api/student/courses/${course.id}/lessons/${lessonIds[1]}/complete`)
      .set("Authorization", `Bearer ${token}`);
    expect(comp2.status).toBe(200);
    expect(comp2.body.progress).toBe(100);
    expect(comp2.body.certificateIssued).toBe(false);
    expect(comp2.body.certificateBlockedReason).toContain("Pass");

    // GET quizzes must not expose correct answers `a`
    const quizzesRes = await request(app)
      .get("/api/student/quizzes")
      .set("Authorization", `Bearer ${token}`);
    expect(quizzesRes.status).toBe(200);
    expect(quizzesRes.body).toHaveLength(1);
    expect(quizzesRes.body[0].questions[0].a).toBeUndefined();

    // Failing attempt (unanswered / wrong) does NOT issue certificate
    const failAttempt = await request(app)
      .post(`/api/student/quizzes/${quiz.id}/attempt`)
      .set("Authorization", `Bearer ${token}`)
      .send({ answers: [-1, 0] });
    expect(failAttempt.status).toBe(201);
    expect(failAttempt.body.passed).toBe(false);
    expect(failAttempt.body.certificateIssued).toBe(false);

    // Passing attempt issues certificate automatically
    const passAttempt = await request(app)
      .post(`/api/student/quizzes/${quiz.id}/attempt`)
      .set("Authorization", `Bearer ${token}`)
      .send({ answers: [0, 1] });
    expect(passAttempt.status).toBe(201);
    expect(passAttempt.body.passed).toBe(true);
    expect(passAttempt.body.certificateIssued).toBe(true);
    expect(passAttempt.body.certificateId).toMatch(/^BX-\d+$/);

    // Max attempts (2) enforced
    const overLimit = await request(app)
      .post(`/api/student/quizzes/${quiz.id}/attempt`)
      .set("Authorization", `Bearer ${token}`)
      .send({ answers: [0, 1] });
    expect(overLimit.status).toBe(400);

    // Download PDF certificate
    const pdfRes = await request(app)
      .get(`/api/student/certificates/${passAttempt.body.certificateId}/pdf`)
      .set("Authorization", `Bearer ${token}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers["content-type"]).toContain("application/pdf");

    // Public verification works without leaking email
    const pubVerify = await request(app).get(
      `/api/certificates/${passAttempt.body.certificateId}/verify`
    );
    expect(pubVerify.status).toBe(200);
    expect(pubVerify.body.valid).toBe(true);
    expect(pubVerify.body.certificate.student).toBe("Riya Menon");
    expect(pubVerify.body.certificate.email).toBeUndefined();

    // Revoked certificate stays revoked and cannot be downloaded
    await Certificate.updateOne(
      { certId: passAttempt.body.certificateId },
      { status: "revoked" }
    );
    const revokedPdf = await request(app)
      .get(`/api/student/certificates/${passAttempt.body.certificateId}/pdf`)
      .set("Authorization", `Bearer ${token}`);
    expect(revokedPdf.status).toBe(403);

    // Course review create, update, delete
    const revRes = await request(app)
      .post(`/api/student/courses/${course.id}/review`)
      .set("Authorization", `Bearer ${token}`)
      .send({ rating: 5, comment: "Clear and helpful lessons!" });
    expect(revRes.status).toBe(201);

    const delRev = await request(app)
      .delete(`/api/student/courses/${course.id}/review`)
      .set("Authorization", `Bearer ${token}`);
    expect(delRev.status).toBe(200);

    const overviewRes = await request(app)
      .get("/api/student/overview")
      .set("Authorization", `Bearer ${token}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.coursesEnrolled).toBe(1);
    expect(overviewRes.body.lessonsCompleted).toBe(2);
    expect(overviewRes.body.quizzesCompleted).toBe(2);
  });
});

import request from "supertest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app.js";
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
} from "../src/models/index.js";
import { clearTestDB, setupTestDB, teardownTestDB } from "./setup.js";

const app = createApp({ serveFrontend: false });

async function createAdminAndToken() {
  const hash = await bcrypt.hash("AdminPass123!", 10);
  const admin = await User.create({
    name: "Admin User",
    email: "admin@bridgex.com",
    passwordHash: hash,
    role: "admin",
    active: true
  });
  const token = jwt.sign({ sub: admin.id, role: "admin" }, process.env.JWT_SECRET, {
    expiresIn: "1d"
  });
  return { admin, token };
}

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

describe("Admin API", () => {
  test("enforces course approval state machine and cascade delete", async () => {
    const { token } = await createAdminAndToken();
    const hash = await bcrypt.hash("Pass1234!", 10);
    const instructor = await User.create({
      name: "Prof. Rao",
      email: "rao@bridgex.com",
      passwordHash: hash,
      role: "instructor"
    });
    const student = await User.create({
      name: "Student A",
      email: "sa@example.com",
      passwordHash: hash,
      role: "student"
    });
    const cat = await Category.create({ name: "Cloud & DevOps" });
    const course = await Course.create({
      title: "Docker 101",
      description: "Containers",
      category: cat._id,
      instructor: instructor._id,
      level: "Beginner",
      status: "pending"
    });

    // Cannot unpublish a pending course
    const badUnpub = await request(app)
      .post(`/api/admin/courses/${course.id}/unpublish`)
      .set("Authorization", `Bearer ${token}`);
    expect(badUnpub.status).toBe(400);

    // Reject requires >= 10 chars
    const shortReject = await request(app)
      .post(`/api/admin/courses/${course.id}/reject`)
      .set("Authorization", `Bearer ${token}`)
      .send({ reason: "too short" });
    expect(shortReject.status).toBe(400);

    // Approve pending -> published
    const approveRes = await request(app)
      .post(`/api/admin/courses/${course.id}/approve`)
      .set("Authorization", `Bearer ${token}`);
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.status).toBe("published");

    // Unpublish -> draft, then publish -> published
    const unpubRes = await request(app)
      .post(`/api/admin/courses/${course.id}/unpublish`)
      .set("Authorization", `Bearer ${token}`);
    expect(unpubRes.status).toBe(200);
    expect(unpubRes.body.status).toBe("draft");

    const pubRes = await request(app)
      .post(`/api/admin/courses/${course.id}/publish`)
      .set("Authorization", `Bearer ${token}`);
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.status).toBe("published");

    // Create dependent records and verify cascade delete
    await Enrollment.create({ student: student._id, course: course._id, progress: 50 });
    const quiz = await Quiz.create({
      course: course._id,
      title: "Docker Quiz",
      passScore: 60,
      questions: [{ q: "Q?", o: ["A", "B", "C", "D"], a: 0, m: 5 }]
    });
    await QuizAttempt.create({ quiz: quiz._id, student: student._id, score: 5, total: 5 });
    await Review.create({ student: student._id, course: course._id, rating: 5, comment: "Nice" });

    const delRes = await request(app)
      .delete(`/api/admin/courses/${course.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(delRes.status).toBe(200);
    expect(await Enrollment.countDocuments()).toBe(0);
    expect(await Quiz.countDocuments()).toBe(0);
    expect(await QuizAttempt.countDocuments()).toBe(0);
    expect(await Review.countDocuments()).toBe(0);
  });

  test("blocks deleting category that has courses and checks case-insensitive uniqueness", async () => {
    const { token } = await createAdminAndToken();
    const hash = await bcrypt.hash("Pass1234!", 10);
    const instructor = await User.create({
      name: "Prof. Lee",
      email: "lee@bridgex.com",
      passwordHash: hash,
      role: "instructor"
    });

    const catRes = await request(app)
      .post("/api/admin/categories")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Web Development" });
    expect(catRes.status).toBe(201);

    const dupRes = await request(app)
      .post("/api/admin/categories")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "web development" });
    expect(dupRes.status).toBe(409);

    const catId = catRes.body.category.id;
    const course = await Course.create({
      title: "HTML Basics",
      description: "Web",
      category: catId,
      instructor: instructor._id,
      status: "draft"
    });

    const blockedDel = await request(app)
      .delete(`/api/admin/categories/${catId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(blockedDel.status).toBe(400);
    expect(blockedDel.body.message).toBe(
      "This category has courses. Move or delete them first."
    );

    await Course.deleteOne({ _id: course._id });
    const okDel = await request(app)
      .delete(`/api/admin/categories/${catId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(okDel.status).toBe(200);
  });

  test("review moderation records audit trail, certificates verify/revoke, stats & analytics", async () => {
    const { admin, token } = await createAdminAndToken();
    const hash = await bcrypt.hash("Pass1234!", 10);
    const instructor = await User.create({
      name: "Inst One",
      email: "i1@bridgex.com",
      passwordHash: hash,
      role: "instructor"
    });
    const student = await User.create({
      name: "Stu One",
      email: "s1@example.com",
      passwordHash: hash,
      role: "student"
    });
    const cat = await Category.create({ name: "Data Science" });
    const course = await Course.create({
      title: "SQL Course",
      description: "SQL",
      category: cat._id,
      instructor: instructor._id,
      status: "published"
    });
    const review = await Review.create({
      student: student._id,
      course: course._id,
      rating: 1,
      comment: "Spam link"
    });
    await Certificate.create({
      certId: "BX-20401",
      student: student._id,
      course: course._id,
      status: "valid"
    });
    const inquiry = await Inquiry.create({
      name: "Sam",
      email: "sam@mail.com",
      subject: "Question",
      message: "Hello"
    });

    const hideRes = await request(app)
      .patch(`/api/admin/reviews/${review.id}/moderate`)
      .set("Authorization", `Bearer ${token}`)
      .send({ hidden: true, reason: "Contains spam link" });
    expect(hideRes.status).toBe(200);

    const auditRes = await request(app)
      .get(`/api/admin/reviews/${review.id}/audit`)
      .set("Authorization", `Bearer ${token}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body).toHaveLength(1);
    expect(auditRes.body[0].action).toBe("Hidden");
    expect(auditRes.body[0].admin).toBe(admin.name);

    const verifyValid = await request(app)
      .get("/api/admin/certificates/BX-20401/verify")
      .set("Authorization", `Bearer ${token}`);
    expect(verifyValid.body.valid).toBe(true);

    await request(app)
      .patch("/api/admin/certificates/BX-20401/status")
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "revoked" });

    const verifyRevoked = await request(app)
      .get("/api/admin/certificates/BX-20401/verify")
      .set("Authorization", `Bearer ${token}`);
    expect(verifyRevoked.body.valid).toBe(false);

    const inqPatch = await request(app)
      .patch(`/api/admin/inquiries/${inquiry.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "resolved" });
    expect(inqPatch.status).toBe(200);

    // Self deactivation blocked
    const selfDeactivate = await request(app)
      .patch(`/api/admin/users/${admin.id}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ active: false });
    expect(selfDeactivate.status).toBe(400);

    const statsRes = await request(app)
      .get("/api/admin/stats")
      .set("Authorization", `Bearer ${token}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.totalStudents).toBe(1);
    expect(statsRes.body.newInquiries).toBe(0);

    const analyticsRes = await request(app)
      .get("/api/admin/analytics")
      .set("Authorization", `Bearer ${token}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.studentGrowth.labels).toHaveLength(6);
    expect(await ActivityLog.countDocuments()).toBeGreaterThan(0);

    // Phase 2: Inquiry view marks read, filter by read status, and delete
    const inqDetail = await request(app)
      .get(`/api/admin/inquiries/${inquiry.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(inqDetail.status).toBe(200);
    expect(inqDetail.body.isRead).toBe(true);

    const unreadPatch = await request(app)
      .patch(`/api/admin/inquiries/${inquiry.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ isRead: false });
    expect(unreadPatch.status).toBe(200);

    const inqDelete = await request(app)
      .delete(`/api/admin/inquiries/${inquiry.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(inqDelete.status).toBe(200);
    expect(await Inquiry.countDocuments()).toBe(0);

    // Phase 2: Filter reviews by course
    const revByCourse = await request(app)
      .get(`/api/admin/reviews?course=${course.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(revByCourse.status).toBe(200);
    expect(revByCourse.body.total).toBe(1);

    // Phase 2: Delete student preserves issued certificate and deletes instructor cleanly
    const delStudent = await request(app)
      .delete(`/api/admin/students/${student.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(delStudent.status).toBe(200);
    expect(await Certificate.countDocuments({ certId: "BX-20401" })).toBe(1);

    const delInstructor = await request(app)
      .delete(`/api/admin/instructors/${instructor.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(delInstructor.status).toBe(200);

    // Admin list excludes soft-deleted users
    const studentsAfter = await request(app)
      .get("/api/admin/students")
      .set("Authorization", `Bearer ${token}`);
    expect(studentsAfter.body.total).toBe(0);
  });
});

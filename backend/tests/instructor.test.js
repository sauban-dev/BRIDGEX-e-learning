import request from "supertest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app.js";
import { Category, Course, Quiz, Review, Settings, User } from "../src/models/index.js";
import { clearTestDB, setupTestDB, teardownTestDB } from "./setup.js";

const app = createApp({ serveFrontend: false });

async function makeInstructor(overrides = {}) {
  const hash = await bcrypt.hash("Pass1234!", 10);
  const inst = await User.create({
    name: overrides.name || "Amara Nair",
    email: overrides.email || "amara@bridgex.com",
    passwordHash: hash,
    role: "instructor",
    active: true,
    canCreate: overrides.canCreate ?? true
  });
  const token = jwt.sign({ sub: inst.id, role: "instructor" }, process.env.JWT_SECRET, {
    expiresIn: "1d"
  });
  return { inst, token };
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

describe("Instructor API", () => {
  test("creates course with embedded quiz, enforces canCreate & requireApproval", async () => {
    await Category.create({ name: "Web Development" });
    const { inst, token } = await makeInstructor();

    // Pending without lessons is rejected
    const noLessons = await request(app)
      .post("/api/instructor/courses")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Full-Stack React",
        description: "Learn React",
        cat: "Web Development",
        level: "Intermediate",
        lessons: [],
        status: "pending"
      });
    expect(noLessons.status).toBe(400);

    const created = await request(app)
      .post("/api/instructor/courses")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Full-Stack React",
        description: "Learn React",
        cat: "Web Development",
        level: "Intermediate",
        lessons: [{ title: "Intro", video: "https://example.com/v1" }],
        quiz: {
          pass: 70,
          questions: [{ q: "Hook?", o: ["useState", "a", "b", "c"], a: 0, m: 5 }]
        },
        status: "pending"
      });
    expect(created.status).toBe(201);
    expect(created.body.status).toBe("pending");
    expect(await Quiz.countDocuments()).toBe(1);

    // When requireApproval is false, pending publishes directly
    const settings = await Settings.getPlatformSettings();
    settings.requireApproval = false;
    await settings.save();

    const autoPub = await request(app)
      .post("/api/instructor/courses")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Node Mastery",
        description: "Learn Node",
        cat: "Web Development",
        level: "Advanced",
        lessons: [{ title: "Event Loop", video: "" }],
        status: "pending"
      });
    expect(autoPub.status).toBe(201);
    expect(autoPub.body.status).toBe("published");

    // Disabled canCreate blocks creation
    inst.canCreate = false;
    await inst.save();
    const blocked = await request(app)
      .post("/api/instructor/courses")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Blocked Course",
        description: "Blocked",
        cat: "Web Development",
        level: "Beginner",
        status: "draft"
      });
    expect(blocked.status).toBe(403);
  });

  test("scopes courses, reviews (excludes hidden), profile & settings", async () => {
    const cat = await Category.create({ name: "Data Science" });
    const { inst, token } = await makeInstructor();
    const { inst: other } = await makeInstructor({ email: "other@bridgex.com", name: "Other" });

    const myCourse = await Course.create({
      title: "Python Data",
      description: "Data",
      category: cat._id,
      instructor: inst._id,
      status: "published"
    });
    const otherCourse = await Course.create({
      title: "Other Course",
      description: "Other",
      category: cat._id,
      instructor: other._id,
      status: "published"
    });

    await Review.create([
      { student: other._id, course: myCourse._id, rating: 5, comment: "Visible", hidden: false },
      { student: other._id, course: myCourse._id, rating: 1, comment: "Hidden", hidden: true }
    ]);

    const listRes = await request(app)
      .get("/api/instructor/courses")
      .set("Authorization", `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0].title).toBe("Python Data");

    const revRes = await request(app)
      .get("/api/instructor/reviews")
      .set("Authorization", `Bearer ${token}`);
    expect(revRes.status).toBe(200);
    expect(revRes.body).toHaveLength(1);
    expect(revRes.body[0].text).toBe("Visible");

    // Cannot delete another instructor's course
    const forbiddenDel = await request(app)
      .delete(`/api/instructor/courses/${otherCourse.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(forbiddenDel.status).toBe(404);

    const setRes = await request(app)
      .put("/api/instructor/settings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        reviewNotifications: false,
        approvalNotifications: true,
        studentNotifications: false
      });
    expect(setRes.status).toBe(200);
    expect(setRes.body.reviewNotifications).toBe(false);

    // Instructor quiz create -> update -> delete
    const qCreate = await request(app)
      .post("/api/instructor/quizzes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Data Quiz",
        course: "Python Data",
        pass: 70,
        allowRetakes: false,
        maxAttempts: 1,
        questions: [{ q: "Lib?", o: ["Pandas", "A", "B", "C"], a: 0, m: 5 }]
      });
    expect(qCreate.status).toBe(201);

    const qEdit = await request(app)
      .put(`/api/instructor/quizzes/${qCreate.body.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Data Quiz Updated",
        pass: 80,
        allowRetakes: true,
        maxAttempts: 3,
        questions: [{ q: "Lib?", o: ["Pandas", "A", "B", "C"], a: 0, m: 5 }]
      });
    expect(qEdit.status).toBe(200);
    expect(qEdit.body.title).toBe("Data Quiz Updated");

    const qDel = await request(app)
      .delete(`/api/instructor/quizzes/${qCreate.body.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(qDel.status).toBe(200);
  });
});

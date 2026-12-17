import request from "supertest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app.js";
import { Category, Course, Quiz, Review, Settings, User } from "../src/models/index.js";
import { deleteStoredFile } from "../src/services/storageService.js";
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

    // Phase 2: Upload thumbnail, PDF note & video, attach to course, and test protected media streaming
    const pngTiny = Buffer.from(
      "89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c49444154789c63f80f000101010018dd8d520000000049454e44ae426082",
      "hex"
    );
    const thumbUp = await request(app)
      .post("/api/instructor/media/thumbnail")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", pngTiny, { filename: "thumb.png", contentType: "image/png" });
    expect(thumbUp.status).toBe(201);
    expect(thumbUp.body.url).toContain("/api/media/thumbnails/");

    const pdfSample = Buffer.from("%PDF-1.4\n1 0 obj <<>> endobj\ntrailer <<>>\n%%EOF\n");
    const pdfUp = await request(app)
      .post("/api/instructor/media/pdf")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", pdfSample, { filename: "syllabus.pdf", contentType: "application/pdf" });
    expect(pdfUp.status).toBe(201);
    expect(pdfUp.body.url).toContain("/api/media/notes/");

    const videoSample = Buffer.from("00000018667479706d703432000000006d70343269736f6d", "hex");
    const vidUp = await request(app)
      .post("/api/instructor/media/video")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", videoSample, { filename: "lesson1.mp4", contentType: "video/mp4" });
    expect(vidUp.status).toBe(201);
    expect(vidUp.body.url).toContain("/api/media/videos/");

    // PDF / Study Material must be rejected as a lesson contentType
    const invalidLesson = await request(app)
      .put(`/api/instructor/courses/${myCourse.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Python Data",
        description: "Updated desc",
        cat: "Data Science",
        level: "Intermediate",
        modules: [
          {
            title: "Module 1",
            lessons: [{ title: "Bad Lesson", contentType: "pdf_note" }]
          }
        ]
      });
    expect(invalidLesson.status).toBe(400);

    // Update course with recorded video + URL video + separate Study Material associated by index
    const updCourse = await request(app)
      .put(`/api/instructor/courses/${myCourse.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Python Data",
        description: "Updated desc",
        cat: "Data Science",
        level: "Intermediate",
        thumbnail: thumbUp.body.url,
        modules: [
          {
            title: "Module 1",
            lessons: [
              {
                title: "Recorded Video Lesson",
                contentType: "recorded_video",
                videoFile: {
                  fileName: vidUp.body.fileName,
                  originalName: vidUp.body.originalName,
                  mimeType: vidUp.body.mimeType,
                  size: vidUp.body.size,
                  url: vidUp.body.url
                }
              },
              {
                title: "External URL Lesson",
                contentType: "external_url",
                videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
              }
            ]
          }
        ],
        notes: [
          {
            title: "Syllabus PDF",
            description: "Overview",
            scope: "lesson",
            moduleIndex: 0,
            lessonIndex: 0,
            fileName: pdfUp.body.fileName,
            originalName: pdfUp.body.originalName,
            mimeType: pdfUp.body.mimeType,
            size: pdfUp.body.size,
            url: pdfUp.body.url
          }
        ]
      });
    expect(updCourse.status).toBe(200);
    expect(updCourse.body.notes).toHaveLength(1);
    expect(updCourse.body.notes[0].lessonId).toBe(updCourse.body.modules[0].lessons[0].id);
    expect(updCourse.body.notes[0].moduleId).toBe(updCourse.body.modules[0].id);

    const pubThumb = await request(app).get(thumbUp.body.url);
    expect(pubThumb.status).toBe(200);

    const unauthPdf = await request(app).get(pdfUp.body.url);
    expect(unauthPdf.status).toBe(401);

    const instPdf = await request(app).get(`${pdfUp.body.url}?token=${token}`);
    expect(instPdf.status).toBe(200);
    expect(instPdf.headers["content-type"]).toContain("application/pdf");

    const rangeVid = await request(app)
      .get(`${vidUp.body.url}?token=${token}`)
      .set("Range", "bytes=0-10");
    expect(rangeVid.status).toBe(206);

    deleteStoredFile("thumbnails", thumbUp.body.fileName);
    deleteStoredFile("notes", pdfUp.body.fileName);
    deleteStoredFile("videos", vidUp.body.fileName);
  });
});

import express from "express";
import mongoose from "mongoose";
import {
  Category,
  Certificate,
  Course,
  Enrollment,
  Quiz,
  QuizAttempt,
  Review,
  Settings
} from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { invalidateCachePrefix } from "../utils/cache.js";
import {
  countCourseLessons,
  normalizeCourseModules,
  normalizeCourseNotes
} from "../utils/courseModules.js";
import { recordLog } from "../services/logService.js";
import { getInstructorAnalytics } from "../services/statsService.js";
import { deleteStoredFile } from "../services/storageService.js";

function toObjectIdOrNew(id) {
  if (id && mongoose.Types.ObjectId.isValid(id)) {
    return new mongoose.Types.ObjectId(id);
  }
  return new mongoose.Types.ObjectId();
}

function buildModulesPayload(body) {
  if (Array.isArray(body.modules) && body.modules.length > 0) {
    return body.modules.map((mod, mIdx) => ({
      _id: toObjectIdOrNew(mod.id),
      title: mod.title,
      description: mod.description || "",
      order: mod.order ?? mIdx,
      lessons: (mod.lessons || []).map((les) => {
        const videoFile = les.videoFile?.fileName ? les.videoFile : undefined;
        const videoUrl = les.videoUrl || les.video || "";
        const contentType = videoFile ? "recorded_video" : "external_url";

        return {
          _id: toObjectIdOrNew(les.id),
          title: les.title,
          contentType,
          videoUrl,
          videoFile,
          description: les.description || "",
          duration: les.duration || "",
          resources: les.resources || []
        };
      })
    }));
  }

  if (Array.isArray(body.lessons) && body.lessons.length > 0) {
    return [
      {
        _id: new mongoose.Types.ObjectId(),
        title: "Course Curriculum",
        description: "",
        order: 0,
        lessons: body.lessons.map((l) => ({
          _id: new mongoose.Types.ObjectId(),
          title: l.title,
          contentType: "external_url",
          videoUrl: l.video || "",
          description: "",
          duration: "",
          resources: []
        }))
      }
    ];
  }

  return [];
}

function buildNotesPayload(body, modulesPayload) {
  return (body.notes || []).map((note) => {
    let resolvedModuleId = note.moduleId || "";
    let resolvedLessonId = note.lessonId || "";

    if (
      !resolvedModuleId &&
      Number.isInteger(note.moduleIndex) &&
      note.moduleIndex >= 0 &&
      modulesPayload[note.moduleIndex]
    ) {
      const targetMod = modulesPayload[note.moduleIndex];
      resolvedModuleId = String(targetMod._id);
      if (
        !resolvedLessonId &&
        Number.isInteger(note.lessonIndex) &&
        note.lessonIndex >= 0 &&
        targetMod.lessons?.[note.lessonIndex]
      ) {
        resolvedLessonId = String(targetMod.lessons[note.lessonIndex]._id);
      }
    }

    return {
      _id: toObjectIdOrNew(note.id),
      title: note.title,
      description: note.description || "",
      scope: note.scope || (resolvedLessonId ? "lesson" : resolvedModuleId ? "module" : "course"),
      moduleId: resolvedModuleId,
      lessonId: resolvedLessonId,
      fileName: note.fileName,
      originalName: note.originalName || note.fileName,
      mimeType: note.mimeType || "application/pdf",
      size: note.size || 0,
      url: note.url
    };
  });
}

function collectCourseMediaFiles(course) {
  const thumbnails = new Set();
  const notes = new Set();
  const videos = new Set();

  if (course.thumbnail && course.thumbnail.startsWith("/api/media/thumbnails/")) {
    thumbnails.add(course.thumbnail.split("/").pop());
  }
  for (const n of course.notes || []) {
    if (n.fileName) notes.add(n.fileName);
  }
  for (const mod of course.modules || []) {
    for (const les of mod.lessons || []) {
      if (les.videoFile?.fileName) videos.add(les.videoFile.fileName);
      if (les.pdfNote?.fileName) notes.add(les.pdfNote.fileName);
    }
  }
  return { thumbnails, notes, videos };
}

function safeThumbnailForList(thumbnail = "") {
  if (!thumbnail) return "";
  if (thumbnail.startsWith("/api/media/") || thumbnail.startsWith("http")) {
    return thumbnail;
  }
  return thumbnail.length <= 25000 ? thumbnail : "";
}

function formatInstructorCourse(course, studentCount = 0, rating = 0, includeFull = false) {
  const modules = normalizeCourseModules(course);
  const notes = normalizeCourseNotes(course);
  const flatLessons = modules.flatMap((m) =>
    m.lessons.map((l) => ({
      id: l.id,
      title: l.title,
      video: l.videoUrl || ""
    }))
  );

  return {
    id: String(course._id),
    title: course.title,
    description: course.description || "",
    cat: course.category?.name || "Uncategorised",
    level: course.level,
    price: course.price || 0,
    students: studentCount,
    status: course.status,
    rejectionReason: course.rejectionReason || "",
    rating,
    hasThumbnail: Boolean(course.thumbnail),
    thumbnail: includeFull ? course.thumbnail || "" : safeThumbnailForList(course.thumbnail),
    objectives: course.objectives || [],
    requirements: course.requirements || [],
    completionRules: {
      requireAllLessons: course.completionRules?.requireAllLessons !== false,
      requireQuizPass: course.completionRules?.requireQuizPass !== false
    },
    modules,
    notes,
    notesCount: notes.length,
    lessonsCount: countCourseLessons(course),
    lessons: flatLessons
  };
}

export async function listCourses(req, res) {
  const courses = await Course.find({ instructor: req.user._id })
    .populate("category", "name")
    .sort({ createdAt: -1 })
    .lean();

  const courseIds = courses.map((c) => c._id);
  const [enrAgg, revAgg] = courseIds.length
    ? await Promise.all([
        Enrollment.aggregate([
          { $match: { course: { $in: courseIds } } },
          { $group: { _id: "$course", count: { $sum: 1 } } }
        ]),
        Review.aggregate([
          { $match: { course: { $in: courseIds }, hidden: false } },
          { $group: { _id: "$course", avgRating: { $avg: "$rating" } } }
        ])
      ])
    : [[], []];

  const enrMap = new Map(enrAgg.map((e) => [String(e._id), e.count]));
  const revMap = new Map(
    revAgg.map((r) => [String(r._id), Math.round(r.avgRating * 10) / 10])
  );

  res.json(
    courses.map((c) =>
      formatInstructorCourse(
        c,
        enrMap.get(String(c._id)) || 0,
        revMap.get(String(c._id)) || 0,
        false
      )
    )
  );
}

export async function getCourse(req, res) {
  const course = await Course.findOne({
    _id: req.params.id,
    instructor: req.user._id
  })
    .populate("category", "name")
    .lean();

  if (!course) {
    throw new ApiError(404, "Course not found.");
  }

  const [studentsCount, revAgg, quizzes] = await Promise.all([
    Enrollment.countDocuments({ course: course._id }),
    Review.aggregate([
      { $match: { course: course._id, hidden: false } },
      { $group: { _id: "$course", avgRating: { $avg: "$rating" } } }
    ]),
    Quiz.find({ course: course._id }).sort({ order: 1, createdAt: 1 }).lean()
  ]);

  const rating = revAgg[0] ? Math.round(revAgg[0].avgRating * 10) / 10 : 0;
  const formatted = formatInstructorCourse(course, studentsCount, rating, true);
  formatted.quizzes = quizzes.map((q) => ({
    id: String(q._id),
    title: q.title,
    description: q.description || "",
    moduleId: q.moduleId || "",
    lessonId: q.lessonId || "",
    pass: q.passScore,
    allowRetakes: q.allowRetakes !== false,
    maxAttempts: q.maxAttempts || 0,
    questions: q.questions || []
  }));

  res.json(formatted);
}

export const courseCreateJsonParser = express.json({ limit: "2mb" });

async function syncCourseQuizzes(courseDoc, modulesPayload, reqBody) {
  const inputs = [];
  if (Array.isArray(reqBody.quizzes) && reqBody.quizzes.length > 0) {
    inputs.push(...reqBody.quizzes);
  } else if (reqBody.quiz && Array.isArray(reqBody.quiz.questions) && reqBody.quiz.questions.length > 0) {
    inputs.push(reqBody.quiz);
  }

  for (let i = 0; i < inputs.length; i += 1) {
    const qInput = inputs[i];
    if (!qInput.questions || qInput.questions.length === 0) continue;

    let resolvedModuleId = qInput.moduleId || "";
    let resolvedLessonId = qInput.lessonId || "";

    if (
      !resolvedModuleId &&
      Number.isInteger(qInput.moduleIndex) &&
      qInput.moduleIndex >= 0 &&
      modulesPayload[qInput.moduleIndex]
    ) {
      const targetMod = modulesPayload[qInput.moduleIndex];
      resolvedModuleId = String(targetMod._id);
      if (
        !resolvedLessonId &&
        Number.isInteger(qInput.lessonIndex) &&
        qInput.lessonIndex >= 0 &&
        targetMod.lessons?.[qInput.lessonIndex]
      ) {
        resolvedLessonId = String(targetMod.lessons[qInput.lessonIndex]._id);
      }
    }

    const payload = {
      course: courseDoc._id,
      title: qInput.title || `${courseDoc.title} Quiz`,
      description: qInput.description || "",
      moduleId: resolvedModuleId,
      lessonId: resolvedLessonId,
      passScore: qInput.pass || 60,
      allowRetakes: qInput.allowRetakes !== false,
      maxAttempts: qInput.maxAttempts || 0,
      order: i,
      questions: qInput.questions
    };

    if (qInput.id && mongoose.Types.ObjectId.isValid(qInput.id)) {
      const updated = await Quiz.findOneAndUpdate(
        { _id: qInput.id, course: courseDoc._id },
        payload,
        { new: true }
      );
      if (!updated) {
        await Quiz.create(payload);
      }
    } else {
      await Quiz.create(payload);
    }
  }
}

export async function createCourse(req, res) {
  if (req.user.canCreate === false) {
    throw new ApiError(403, "Course creation access is disabled for your account.");
  }

  const {
    title,
    description,
    cat,
    level,
    thumbnail,
    objectives,
    requirements,
    completionRules,
    status,
    price
  } = req.body;

  const category = await Category.findOne({ nameLower: cat.trim().toLowerCase() }).lean();
  if (!category) {
    throw new ApiError(400, `Category "${cat}" does not exist.`);
  }

  const settings = await Settings.getPlatformSettings();
  let finalStatus = status;
  if (status === "pending" && !settings.requireApproval) {
    finalStatus = "published";
  }

  const modulesPayload = buildModulesPayload(req.body);
  const notesPayload = buildNotesPayload(req.body, modulesPayload);
  const flatLegacyLessons = modulesPayload.flatMap((m) =>
    m.lessons.map((l) => ({ title: l.title, video: l.videoUrl || "" }))
  );

  const course = await Course.create({
    title,
    description,
    category: category._id,
    instructor: req.user._id,
    level,
    status: finalStatus,
    submittedAt: new Date(),
    thumbnail: thumbnail || "",
    objectives: objectives || [],
    requirements: requirements || [],
    modules: modulesPayload,
    lessons: flatLegacyLessons,
    notes: notesPayload,
    completionRules: {
      requireAllLessons: completionRules?.requireAllLessons !== false,
      requireQuizPass: completionRules?.requireQuizPass !== false
    },
    price: price || 0
  });

  await syncCourseQuizzes(course, modulesPayload, req.body);

  invalidateCachePrefix("stats:");
  await recordLog("Course submission", req.user.name, `Submitted ${course.title} (${finalStatus})`);

  await course.populate("category", "name");
  res.status(201).json(formatInstructorCourse(course, 0, 0, true));
}

export async function updateCourse(req, res) {
  const course = await Course.findOne({
    _id: req.params.id,
    instructor: req.user._id
  });
  if (!course) {
    throw new ApiError(404, "Course not found.");
  }

  const category = await Category.findOne({
    nameLower: req.body.cat.trim().toLowerCase()
  }).lean();
  if (!category) {
    throw new ApiError(400, `Category "${req.body.cat}" does not exist.`);
  }

  const settings = await Settings.getPlatformSettings();
  let nextStatus = req.body.status;
  if (nextStatus === "pending" && !settings.requireApproval) {
    nextStatus = "published";
  }

  const prevFiles = collectCourseMediaFiles(course);
  const modulesPayload = buildModulesPayload(req.body);
  const notesPayload = buildNotesPayload(req.body, modulesPayload);
  const flatLegacyLessons = modulesPayload.flatMap((m) =>
    m.lessons.map((l) => ({ title: l.title, video: l.videoUrl || "" }))
  );

  course.title = req.body.title;
  course.description = req.body.description;
  course.category = category._id;
  course.level = req.body.level;
  course.price = req.body.price ?? course.price;
  if (req.body.thumbnail !== undefined) {
    course.thumbnail = req.body.thumbnail;
  }
  course.objectives = req.body.objectives || [];
  course.requirements = req.body.requirements || [];
  course.modules = modulesPayload;
  course.lessons = flatLegacyLessons;
  course.notes = notesPayload;
  if (req.body.completionRules) {
    course.completionRules = {
      requireAllLessons: req.body.completionRules.requireAllLessons !== false,
      requireQuizPass: req.body.completionRules.requireQuizPass !== false
    };
  }
  course.status = nextStatus;
  if (nextStatus === "pending" || nextStatus === "published") {
    course.rejectionReason = "";
    course.submittedAt = new Date();
  }

  await course.save();
  await syncCourseQuizzes(course, modulesPayload, req.body);

  // Clean up replaced/removed disk files
  const nextFiles = collectCourseMediaFiles(course);
  for (const f of prevFiles.thumbnails) {
    if (!nextFiles.thumbnails.has(f)) deleteStoredFile("thumbnails", f);
  }
  for (const f of prevFiles.notes) {
    if (!nextFiles.notes.has(f)) deleteStoredFile("notes", f);
  }
  for (const f of prevFiles.videos) {
    if (!nextFiles.videos.has(f)) deleteStoredFile("videos", f);
  }

  invalidateCachePrefix("stats:");
  await recordLog("Course submission", req.user.name, `Updated ${course.title} (${nextStatus})`);

  await course.populate("category", "name");
  const studentCount = await Enrollment.countDocuments({ course: course._id });
  res.json(formatInstructorCourse(course, studentCount, 0, true));
}

export async function deleteCourse(req, res) {
  const course = await Course.findOne({
    _id: req.params.id,
    instructor: req.user._id
  });
  if (!course) {
    throw new ApiError(404, "Course not found.");
  }

  const prevFiles = collectCourseMediaFiles(course);
  const quizzes = await Quiz.find({ course: course._id }).select("_id").lean();
  const quizIds = quizzes.map((q) => q._id);

  await Promise.all([
    Enrollment.deleteMany({ course: course._id }),
    Review.deleteMany({ course: course._id }),
    Certificate.deleteMany({ course: course._id }),
    quizIds.length ? QuizAttempt.deleteMany({ quiz: { $in: quizIds } }) : Promise.resolve(),
    Quiz.deleteMany({ course: course._id }),
    Course.deleteOne({ _id: course._id })
  ]);

  for (const f of prevFiles.thumbnails) deleteStoredFile("thumbnails", f);
  for (const f of prevFiles.notes) deleteStoredFile("notes", f);
  for (const f of prevFiles.videos) deleteStoredFile("videos", f);

  invalidateCachePrefix("stats:");
  res.json({ ok: true });
}

export async function listStudents(req, res) {
  const courses = await Course.find({ instructor: req.user._id }).select("_id title").lean();
  if (!courses.length) {
    return res.json([]);
  }
  const courseIds = courses.map((c) => c._id);

  const [enrollments, quizzes] = await Promise.all([
    Enrollment.find({ course: { $in: courseIds } })
      .populate("student", "name email")
      .populate("course", "title")
      .sort({ enrolledAt: -1 })
      .lean(),
    Quiz.find({ course: { $in: courseIds } }).select("_id course").lean()
  ]);

  const quizIds = quizzes.map((q) => q._id);
  const attempts = quizIds.length
    ? await QuizAttempt.find({ quiz: { $in: quizIds } }).select("quiz student score total").lean()
    : [];

  const quizToCourse = new Map(quizzes.map((q) => [String(q._id), String(q.course)]));
  const scoresByStudentCourse = new Map();
  for (const a of attempts) {
    const courseId = quizToCourse.get(String(a.quiz));
    if (!courseId) continue;
    const key = `${a.student}:${courseId}`;
    if (!scoresByStudentCourse.has(key)) scoresByStudentCourse.set(key, []);
    scoresByStudentCourse.get(key).push((a.score / a.total) * 100);
  }

  return res.json(
    enrollments.map((e) => {
      const studentId = e.student?._id ? String(e.student._id) : String(e.student);
      const courseId = e.course?._id ? String(e.course._id) : String(e.course);
      const list = scoresByStudentCourse.get(`${studentId}:${courseId}`) || [];
      const avgScore = list.length
        ? Math.round(list.reduce((sum, n) => sum + n, 0) / list.length)
        : 0;
      const dateIso = new Date(e.enrolledAt || e.createdAt).toISOString().slice(0, 10);

      return {
        id: studentId,
        name: e.student?.name || "Unknown",
        email: e.student?.email || "",
        course: e.course?.title || "Deleted course",
        date: dateIso,
        progress: e.progress,
        score: avgScore
      };
    })
  );
}

export async function listReviews(req, res) {
  const courses = await Course.find({ instructor: req.user._id }).select("_id").lean();
  const courseIds = courses.map((c) => c._id);
  if (!courseIds.length) {
    return res.json([]);
  }

  const reviews = await Review.find({ course: { $in: courseIds }, hidden: false })
    .populate("student", "name")
    .populate("course", "title")
    .sort({ createdAt: -1 })
    .lean();

  return res.json(
    reviews.map((r) => ({
      id: String(r._id),
      stars: r.rating,
      student: r.student?.name || "Unknown",
      course: r.course?.title || "Deleted course",
      text: r.comment,
      createdAt: r.createdAt
    }))
  );
}

export async function listQuizzes(req, res) {
  const courses = await Course.find({ instructor: req.user._id }).select("_id").lean();
  const courseIds = courses.map((c) => c._id);
  if (!courseIds.length) {
    return res.json([]);
  }

  const quizzes = await Quiz.find({ course: { $in: courseIds } })
    .populate("course", "title")
    .sort({ order: 1, createdAt: -1 })
    .lean();

  return res.json(
    quizzes.map((q) => ({
      id: String(q._id),
      title: q.title,
      description: q.description || "",
      courseId: q.course?._id ? String(q.course._id) : String(q.course),
      course: q.course?.title || "Deleted course",
      moduleId: q.moduleId || "",
      lessonId: q.lessonId || "",
      pass: q.passScore,
      allowRetakes: q.allowRetakes !== false,
      maxAttempts: q.maxAttempts || 0,
      questions: q.questions || []
    }))
  );
}

export async function createQuiz(req, res) {
  const {
    title,
    course: courseTitle,
    moduleId,
    lessonId,
    description,
    pass,
    allowRetakes,
    maxAttempts,
    questions
  } = req.body;

  const course = await Course.findOne({
    instructor: req.user._id,
    title: courseTitle
  }).lean();

  if (!course) {
    throw new ApiError(404, "Course not found among your courses.");
  }

  const quiz = await Quiz.create({
    course: course._id,
    title,
    description: description || "",
    moduleId: moduleId || "",
    lessonId: lessonId || "",
    passScore: pass,
    allowRetakes: allowRetakes !== false,
    maxAttempts: maxAttempts || 0,
    questions
  });

  invalidateCachePrefix("stats:");

  res.status(201).json({
    id: quiz.id,
    title: quiz.title,
    description: quiz.description,
    courseId: String(course._id),
    course: course.title,
    moduleId: quiz.moduleId,
    lessonId: quiz.lessonId,
    pass: quiz.passScore,
    allowRetakes: quiz.allowRetakes,
    maxAttempts: quiz.maxAttempts,
    questions: quiz.questions
  });
}

export async function updateQuiz(req, res) {
  const myCourses = await Course.find({ instructor: req.user._id }).select("_id title").lean();
  const courseIds = myCourses.map((c) => c._id);

  const quiz = await Quiz.findOne({
    _id: req.params.id,
    course: { $in: courseIds }
  });
  if (!quiz) {
    throw new ApiError(404, "Quiz not found.");
  }

  let targetCourse = myCourses.find((c) => String(c._id) === String(quiz.course));
  if (req.body.course) {
    const found = myCourses.find((c) => c.title === req.body.course);
    if (!found) {
      throw new ApiError(404, "Course not found among your courses.");
    }
    targetCourse = found;
    quiz.course = found._id;
  }

  quiz.title = req.body.title;
  quiz.description = req.body.description || "";
  quiz.moduleId = req.body.moduleId || "";
  quiz.lessonId = req.body.lessonId || "";
  quiz.passScore = req.body.pass;
  quiz.allowRetakes = req.body.allowRetakes !== false;
  quiz.maxAttempts = req.body.maxAttempts || 0;
  quiz.questions = req.body.questions;
  await quiz.save();

  invalidateCachePrefix("stats:");

  res.json({
    id: quiz.id,
    title: quiz.title,
    description: quiz.description,
    courseId: String(targetCourse._id),
    course: targetCourse.title,
    moduleId: quiz.moduleId,
    lessonId: quiz.lessonId,
    pass: quiz.passScore,
    allowRetakes: quiz.allowRetakes,
    maxAttempts: quiz.maxAttempts,
    questions: quiz.questions
  });
}

export async function deleteQuiz(req, res) {
  const myCourses = await Course.find({ instructor: req.user._id }).select("_id").lean();
  const courseIds = myCourses.map((c) => c._id);

  const quiz = await Quiz.findOne({
    _id: req.params.id,
    course: { $in: courseIds }
  });
  if (!quiz) {
    throw new ApiError(404, "Quiz not found.");
  }

  await Promise.all([
    QuizAttempt.deleteMany({ quiz: quiz._id }),
    Quiz.deleteOne({ _id: quiz._id })
  ]);

  invalidateCachePrefix("stats:");
  res.json({ ok: true });
}

export async function analytics(req, res) {
  const data = await getInstructorAnalytics(req.user._id);
  res.json(data);
}

export async function getProfile(req, res) {
  res.json({ name: req.user.name });
}

export async function updateProfile(req, res) {
  req.user.name = req.body.name;
  await req.user.save();
  res.json({ name: req.user.name });
}

export async function getSettings(req, res) {
  const map = req.user.settings || new Map();
  const getBool = (k, def = true) => (map.has(k) ? Boolean(map.get(k)) : def);

  res.json({
    reviewNotifications: getBool("reviewNotifications", true),
    approvalNotifications: getBool("approvalNotifications", true),
    studentNotifications: getBool("studentNotifications", true)
  });
}

export async function updateSettings(req, res) {
  const { reviewNotifications, approvalNotifications, studentNotifications } = req.body;
  req.user.settings.set("reviewNotifications", reviewNotifications);
  req.user.settings.set("approvalNotifications", approvalNotifications);
  req.user.settings.set("studentNotifications", studentNotifications);
  await req.user.save();

  res.json({
    reviewNotifications,
    approvalNotifications,
    studentNotifications
  });
}

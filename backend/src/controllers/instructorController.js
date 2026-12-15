import express from "express";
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
import { recordLog } from "../services/logService.js";
import { getInstructorAnalytics } from "../services/statsService.js";

function formatInstructorCourse(course, studentCount = 0, rating = 0) {
  return {
    id: String(course._id),
    title: course.title,
    description: course.description || "",
    cat: course.category?.name || "Uncategorised",
    level: course.level,
    students: studentCount,
    status: course.status,
    rating,
    thumbnail: course.thumbnail || "",
    objectives: course.objectives || [],
    requirements: course.requirements || [],
    lessons: (course.lessons || []).map((l) => ({
      title: l.title,
      video: l.video || ""
    }))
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
        revMap.get(String(c._id)) || 0
      )
    )
  );
}

export const courseCreateJsonParser = express.json({ limit: "2mb" });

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
    lessons,
    quiz,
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
    lessons: lessons || [],
    price: price || 0
  });

  if (quiz && Array.isArray(quiz.questions) && quiz.questions.length > 0) {
    await Quiz.create({
      course: course._id,
      title: `${course.title} Quiz`,
      passScore: quiz.pass || 60,
      questions: quiz.questions
    });
  }

  await recordLog("Course submission", req.user.name, `Submitted ${course.title} (${finalStatus})`);

  await course.populate("category", "name");
  res.status(201).json(formatInstructorCourse(course, 0, 0));
}

export async function deleteCourse(req, res) {
  const course = await Course.findOne({
    _id: req.params.id,
    instructor: req.user._id
  });
  if (!course) {
    throw new ApiError(404, "Course not found.");
  }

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
    ? await QuizAttempt.find({ quiz: { $in: quizIds } }).lean()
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
      stars: r.rating,
      student: r.student?.name || "Unknown",
      course: r.course?.title || "Deleted course",
      text: r.comment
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
    .sort({ createdAt: -1 })
    .lean();

  return res.json(
    quizzes.map((q) => ({
      id: String(q._id),
      title: q.title,
      course: q.course?.title || "Deleted course",
      pass: q.passScore,
      questions: q.questions || []
    }))
  );
}

export async function createQuiz(req, res) {
  const { title, course: courseTitle, pass, questions } = req.body;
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
    passScore: pass,
    questions
  });

  res.status(201).json({
    id: quiz.id,
    title: quiz.title,
    course: course.title,
    pass: quiz.passScore,
    questions: quiz.questions
  });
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

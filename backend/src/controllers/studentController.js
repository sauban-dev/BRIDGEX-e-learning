import { Certificate, Course, Enrollment, Quiz, QuizAttempt } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { ensureCertificateForCompletion } from "../services/certificateService.js";
import { recordLog } from "../services/logService.js";
import { getStudentOverview } from "../services/statsService.js";

function categoryTag(name = "") {
  const lower = name.toLowerCase();
  if (lower.includes("web")) return "WEB";
  if (lower.includes("ai") || lower.includes("machine")) return "AI";
  if (lower.includes("data")) return "DATA";
  if (lower.includes("cyber") || lower.includes("security")) return "SEC";
  if (lower.includes("cloud") || lower.includes("devops")) return "CLOUD";
  if (lower.includes("design") || lower.includes("ui")) return "UX";
  if (lower.includes("mobile")) return "MOB";
  if (lower.includes("business")) return "BIZ";
  return (
    name
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 4)
      .toUpperCase() || "CRS"
  );
}

function nextLessonLabel(enrollment, course) {
  if (enrollment.progress >= 100) {
    const d = new Date(enrollment.updatedAt || enrollment.enrolledAt).toLocaleDateString(
      "en-GB",
      { day: "numeric", month: "short", year: "numeric" }
    );
    return `Completed ${d}`;
  }
  const lessons = course?.lessons || [];
  if (!lessons.length) {
    return "Continue learning";
  }
  const idx = Math.min(
    lessons.length - 1,
    Math.floor((enrollment.progress / 100) * lessons.length)
  );
  return `Lesson ${idx + 1}: ${lessons[idx].title}`;
}

export async function overview(req, res) {
  const data = await getStudentOverview(req.user._id);
  res.json(data);
}

export async function myCourses(req, res) {
  const enrollments = await Enrollment.find({ student: req.user._id })
    .populate({
      path: "course",
      select: "title category lessons",
      populate: { path: "category", select: "name" }
    })
    .sort({ enrolledAt: -1 })
    .lean();

  res.json(
    enrollments
      .filter((e) => e.course)
      .map((e) => ({
        id: String(e.course._id),
        title: e.course.title,
        tag: categoryTag(e.course.category?.name || ""),
        progress: e.progress,
        next: nextLessonLabel(e, e.course),
        modules: Array.isArray(e.course.lessons) ? e.course.lessons.length : 0
      }))
  );
}

export async function catalog(req, res) {
  const [courses, myEnrollments] = await Promise.all([
    Course.find({ status: "published" })
      .populate("category", "name")
      .sort({ createdAt: -1 })
      .lean(),
    Enrollment.find({ student: req.user._id }).select("course").lean()
  ]);

  const enrolledIds = new Set(myEnrollments.map((e) => String(e.course)));

  res.json(
    courses.map((c) => ({
      id: String(c._id),
      title: c.title,
      category: c.category?.name || "General",
      level: c.level,
      modules: Array.isArray(c.lessons) ? c.lessons.length : 0,
      enrolled: enrolledIds.has(String(c._id))
    }))
  );
}

export async function enroll(req, res) {
  const course = await Course.findOne({
    _id: req.params.id,
    status: "published"
  }).lean();
  if (!course) {
    throw new ApiError(404, "Course not found.");
  }

  const existing = await Enrollment.findOne({
    student: req.user._id,
    course: course._id
  }).lean();
  if (existing) {
    throw new ApiError(409, "You are already enrolled in this course.");
  }

  const enrollment = await Enrollment.create({
    student: req.user._id,
    course: course._id,
    progress: 0,
    status: "in-progress",
    enrolledAt: new Date()
  });

  await recordLog("Enrollment", req.user.name, `Enrolled in ${course.title}`);

  res.status(201).json({
    id: enrollment.id,
    courseId: String(course._id),
    progress: enrollment.progress,
    status: enrollment.status,
    enrolledAt: enrollment.enrolledAt
  });
}

export async function updateProgress(req, res) {
  const enrollment = await Enrollment.findOne({
    student: req.user._id,
    course: req.params.id
  }).populate("course", "title");

  if (!enrollment) {
    throw new ApiError(404, "Enrollment not found.");
  }

  enrollment.progress = req.body.progress;
  await enrollment.save();

  let certificate = null;
  if (enrollment.progress >= 100) {
    certificate = await ensureCertificateForCompletion(
      req.user._id,
      enrollment.course._id,
      req.user.name,
      enrollment.course.title
    );
  }

  res.json({
    id: enrollment.id,
    courseId: String(enrollment.course._id),
    progress: enrollment.progress,
    status: enrollment.status,
    certificateId: certificate ? certificate.certId : undefined
  });
}

export async function listQuizzes(req, res) {
  const enrollments = await Enrollment.find({ student: req.user._id })
    .select("course")
    .lean();
  const courseIds = enrollments.map((e) => e.course);
  if (!courseIds.length) {
    return res.json([]);
  }

  const [quizzes, attempts] = await Promise.all([
    Quiz.find({ course: { $in: courseIds } })
      .populate("course", "title")
      .sort({ createdAt: -1 })
      .lean(),
    QuizAttempt.find({ student: req.user._id }).sort({ createdAt: -1 }).lean()
  ]);

  const attemptsByQuiz = new Map();
  for (const a of attempts) {
    const key = String(a.quiz);
    if (!attemptsByQuiz.has(key)) attemptsByQuiz.set(key, []);
    attemptsByQuiz.get(key).push(a);
  }

  return res.json(
    quizzes.map((q) => {
      const qAttempts = attemptsByQuiz.get(String(q._id)) || [];
      const bestPct = qAttempts.length
        ? Math.max(...qAttempts.map((a) => Math.round((a.score / a.total) * 100)))
        : null;
      return {
        id: String(q._id),
        title: q.title,
        course: q.course?.title || "Course",
        passScore: q.passScore,
        // Never expose correct answer index `a` to students in GET.
        questions: (q.questions || []).map((item) => ({
          q: item.q,
          o: item.o,
          m: item.m
        })),
        attempted: qAttempts.length > 0,
        bestScore: bestPct,
        lastAttemptAt: qAttempts[0]?.createdAt || null
      };
    })
  );
}

export async function attemptQuiz(req, res) {
  const quiz = await Quiz.findById(req.params.id).populate("course", "title");
  if (!quiz) {
    throw new ApiError(404, "Quiz not found.");
  }

  const enrolled = await Enrollment.exists({
    student: req.user._id,
    course: quiz.course._id
  });
  if (!enrolled) {
    throw new ApiError(403, "Enroll in the course before taking this quiz.");
  }

  const answers = req.body.answers || [];
  let score = 0;
  let total = 0;

  quiz.questions.forEach((question, index) => {
    const marks = question.m || 1;
    total += marks;
    if (answers[index] === question.a) {
      score += marks;
    }
  });

  if (total === 0) {
    throw new ApiError(400, "Quiz has no gradable questions.");
  }

  const passed = (score / total) * 100 >= quiz.passScore;

  await QuizAttempt.create({
    quiz: quiz._id,
    student: req.user._id,
    score,
    total
  });

  await recordLog(
    "Quiz submission",
    req.user.name,
    `Submitted quiz for ${quiz.course?.title || quiz.title}`
  );

  res.status(201).json({ score, total, passed });
}

export async function listCertificates(req, res) {
  const certs = await Certificate.find({ student: req.user._id })
    .populate("course", "title")
    .sort({ issuedAt: -1 })
    .lean();

  res.json(
    certs.map((c) => ({
      certId: c.certId,
      course: c.course?.title || "Course",
      issuedAt: c.issuedAt,
      status: c.status
    }))
  );
}

export async function getProfile(req, res) {
  res.json({
    name: req.user.name,
    email: req.user.email,
    phone: req.user.phone || "",
    createdAt: req.user.createdAt
  });
}

export async function updateProfile(req, res) {
  req.user.name = req.body.name;
  await req.user.save();
  res.json({
    name: req.user.name,
    email: req.user.email,
    phone: req.user.phone || "",
    createdAt: req.user.createdAt
  });
}

export async function getSettings(req, res) {
  const map = req.user.settings || new Map();
  const getBool = (k, def = false) => (map.has(k) ? Boolean(map.get(k)) : def);

  res.json({
    lessonReminders: getBool("lessonReminders", true),
    quizDueDates: getBool("quizDueDates", true),
    newCourseAnnouncements: getBool("newCourseAnnouncements", false),
    showAchievements: getBool("showAchievements", false)
  });
}

export async function updateSettings(req, res) {
  const {
    lessonReminders,
    quizDueDates,
    newCourseAnnouncements,
    showAchievements
  } = req.body;

  req.user.settings.set("lessonReminders", lessonReminders);
  req.user.settings.set("quizDueDates", quizDueDates);
  req.user.settings.set("newCourseAnnouncements", newCourseAnnouncements);
  req.user.settings.set("showAchievements", showAchievements);
  await req.user.save();

  res.json({
    lessonReminders,
    quizDueDates,
    newCourseAnnouncements,
    showAchievements
  });
}

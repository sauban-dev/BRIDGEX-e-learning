import {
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
  flattenLessons,
  normalizeCourseModules,
  normalizeCourseNotes
} from "../utils/courseModules.js";
import {
  buildCertificatePdfBuffer,
  checkAndIssueCertificate
} from "../services/certificateService.js";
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
    const d = new Date(
      enrollment.completedAt || enrollment.updatedAt || enrollment.enrolledAt
    ).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    return `Completed ${d}`;
  }
  const modules = normalizeCourseModules(course);
  const allLessons = flattenLessons(modules);
  if (!allLessons.length) {
    return "Continue learning";
  }

  const completedSet = new Set(enrollment.completedLessons || []);
  const nextIncomplete = allLessons.find((l) => !completedSet.has(l.id));
  if (nextIncomplete) {
    return `Next: ${nextIncomplete.title}`;
  }
  const lastAccessed = allLessons.find((l) => l.id === enrollment.lastAccessedLessonId);
  if (lastAccessed) {
    return `Resume: ${lastAccessed.title}`;
  }
  return `Lesson 1: ${allLessons[0].title}`;
}

export async function overview(req, res) {
  const data = await getStudentOverview(req.user._id);
  res.json(data);
}

export async function myCourses(req, res) {
  const [enrollments, certs] = await Promise.all([
    Enrollment.find({ student: req.user._id })
      .populate({
        path: "course",
        select: "title description category lessons modules thumbnail",
        populate: { path: "category", select: "name" }
      })
      .sort({ enrolledAt: -1 })
      .lean(),
    Certificate.find({ student: req.user._id, status: "valid" })
      .select("course certId")
      .lean()
  ]);

  const certMap = new Map(certs.map((c) => [String(c.course), c.certId]));

  res.json(
    enrollments
      .filter((e) => e.course)
      .map((e) => ({
        id: String(e.course._id),
        title: e.course.title,
        tag: categoryTag(e.course.category?.name || ""),
        thumbnail: e.course.thumbnail || "",
        progress: e.progress,
        status: e.status,
        completedCount: e.completedLessons?.length || 0,
        lastAccessedLessonId: e.lastAccessedLessonId || "",
        next: nextLessonLabel(e, e.course),
        modules: countCourseLessons(e.course),
        certificateId: certMap.get(String(e.course._id)) || ""
      }))
  );
}

export async function catalog(req, res) {
  const [courses, myEnrollments] = await Promise.all([
    Course.find({ status: "published" })
      .select("title description level category lessons modules instructor price thumbnail")
      .populate("category", "name")
      .populate("instructor", "name")
      .sort({ createdAt: -1 })
      .lean(),
    Enrollment.find({ student: req.user._id }).select("course").lean()
  ]);

  const enrolledIds = new Set(myEnrollments.map((e) => String(e.course)));

  res.json(
    courses.map((c) => ({
      id: String(c._id),
      title: c.title,
      description: c.description || "",
      category: c.category?.name || "General",
      instructor: c.instructor?.name || "BridgeX Instructor",
      level: c.level,
      price: c.price || 0,
      thumbnail: c.thumbnail || "",
      modules: countCourseLessons(c),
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
    completedLessons: [],
    enrolledAt: new Date()
  });

  invalidateCachePrefix("stats:");
  await recordLog("Enrollment", req.user.name, `Enrolled in ${course.title}`);

  res.status(201).json({
    id: enrollment.id,
    courseId: String(course._id),
    progress: enrollment.progress,
    status: enrollment.status,
    enrolledAt: enrollment.enrolledAt
  });
}

export async function getCourseLearning(req, res) {
  const enrollment = await Enrollment.findOne({
    student: req.user._id,
    course: req.params.id
  }).lean();

  if (!enrollment) {
    throw new ApiError(403, "You must enroll in this course before accessing lessons.");
  }

  const [course, quizzes, cert, myReview, settings] = await Promise.all([
    Course.findById(req.params.id)
      .populate("category", "name")
      .populate("instructor", "name")
      .lean(),
    Quiz.find({ course: req.params.id }).sort({ order: 1, createdAt: 1 }).lean(),
    Certificate.findOne({ student: req.user._id, course: req.params.id }).lean(),
    Review.findOne({ student: req.user._id, course: req.params.id }).lean(),
    Settings.getPlatformSettings()
  ]);

  if (!course) {
    throw new ApiError(404, "Course not found.");
  }

  const modules = normalizeCourseModules(course);
  const notes = normalizeCourseNotes(course);
  const flatLessons = flattenLessons(modules);
  const completedSet = new Set(
    (enrollment.completedLessons || []).filter((id) =>
      flatLessons.some((l) => l.id === id)
    )
  );

  // Determine quizzes & student attempt summary (no answer keys exposed)
  const quizIds = quizzes.map((q) => q._id);
  const attempts = quizIds.length
    ? await QuizAttempt.find({
        student: req.user._id,
        quiz: { $in: quizIds }
      })
        .sort({ createdAt: -1 })
        .lean()
    : [];

  const quizSummaries = quizzes.map((q) => {
    const qAttempts = attempts.filter((a) => String(a.quiz) === String(q._id));
    const bestPct = qAttempts.length
      ? Math.max(...qAttempts.map((a) => Math.round((a.score / a.total) * 100)))
      : null;
    const passed = qAttempts.some(
      (a) => a.passed === true || (a.score / a.total) * 100 >= q.passScore
    );
    return {
      id: String(q._id),
      title: q.title,
      description: q.description || "",
      moduleId: q.moduleId || "",
      lessonId: q.lessonId || "",
      passScore: q.passScore,
      allowRetakes: q.allowRetakes !== false,
      maxAttempts: q.maxAttempts || 0,
      attemptsUsed: qAttempts.length,
      passed,
      bestScore: bestPct,
      questions: (q.questions || []).map((item) => ({
        q: item.q,
        o: item.o,
        m: item.m
      }))
    };
  });

  res.json({
    course: {
      id: String(course._id),
      title: course.title,
      description: course.description || "",
      level: course.level,
      thumbnail: course.thumbnail || "",
      category: course.category?.name || "General",
      instructor: course.instructor?.name || course.archivedInstructorName || "BridgeX Instructor",
      objectives: course.objectives || [],
      requirements: course.requirements || [],
      completionRules: {
        requireAllLessons: course.completionRules?.requireAllLessons !== false,
        requireQuizPass: course.completionRules?.requireQuizPass !== false
      },
      modules,
      notes
    },
    enrollment: {
      id: String(enrollment._id),
      progress: enrollment.progress,
      status: enrollment.status,
      completedLessons: Array.from(completedSet),
      lastAccessedLessonId: enrollment.lastAccessedLessonId || "",
      enrolledAt: enrollment.enrolledAt,
      totalLessons: flatLessons.length
    },
    quizzes: quizSummaries,
    certificate: cert
      ? {
          certId: cert.certId,
          status: cert.status,
          issuedAt: cert.issuedAt,
          studentName: cert.studentName || req.user.name,
          courseTitle: cert.courseTitle || course.title,
          instructorName: cert.instructorName || course.instructor?.name || "BridgeX Instructor",
          signatories: settings.certificateSignatories
        }
      : null,
    myReview: myReview
      ? { id: String(myReview._id), rating: myReview.rating, comment: myReview.comment, createdAt: myReview.createdAt }
      : null
  });
}

export async function updateLastLesson(req, res) {
  const [enrollment, course] = await Promise.all([
    Enrollment.findOne({ student: req.user._id, course: req.params.id }),
    Course.findById(req.params.id).select("modules lessons").lean()
  ]);

  if (!enrollment) {
    throw new ApiError(403, "Not enrolled in this course.");
  }
  if (!course) {
    throw new ApiError(404, "Course not found.");
  }

  const allLessons = flattenLessons(normalizeCourseModules(course));
  if (!allLessons.some((l) => l.id === req.body.lessonId)) {
    throw new ApiError(400, "Lesson does not belong to this course.");
  }

  enrollment.lastAccessedLessonId = req.body.lessonId;
  enrollment.lastAccessedAt = new Date();
  await enrollment.save();

  res.json({ ok: true, lastAccessedLessonId: enrollment.lastAccessedLessonId });
}

export async function completeLesson(req, res) {
  const [enrollment, course] = await Promise.all([
    Enrollment.findOne({ student: req.user._id, course: req.params.id }),
    Course.findById(req.params.id)
      .select("title instructor modules lessons completionRules")
      .populate("instructor", "name")
      .lean()
  ]);

  if (!enrollment) {
    throw new ApiError(403, "Not enrolled in this course.");
  }
  if (!course) {
    throw new ApiError(404, "Course not found.");
  }

  const allLessons = flattenLessons(normalizeCourseModules(course));
  const lessonExists = allLessons.some((l) => l.id === req.params.lessonId);
  if (!lessonExists) {
    throw new ApiError(404, "Lesson not found in this course.");
  }

  const validLessonIds = new Set(allLessons.map((l) => l.id));
  const completedSet = new Set(
    (enrollment.completedLessons || []).filter((id) => validLessonIds.has(id))
  );
  completedSet.add(req.params.lessonId);

  enrollment.completedLessons = Array.from(completedSet);
  enrollment.lastAccessedLessonId = req.params.lessonId;
  enrollment.lastAccessedAt = new Date();
  enrollment.progress = allLessons.length
    ? Math.round((enrollment.completedLessons.length / allLessons.length) * 100)
    : 0;
  await enrollment.save();

  invalidateCachePrefix("stats:");

  const certResult = await checkAndIssueCertificate(
    req.user._id,
    course,
    req.user.name
  );

  res.json({
    id: enrollment.id,
    courseId: String(course._id),
    progress: enrollment.progress,
    status: enrollment.status,
    completedLessons: enrollment.completedLessons,
    totalLessons: allLessons.length,
    certificateIssued: certResult.issued,
    certificateId: certResult.certificate?.certId || "",
    certificateBlockedReason: certResult.certificate ? "" : certResult.reason
  });
}

export async function reviewCourse(req, res) {
  const enrolled = await Enrollment.exists({
    student: req.user._id,
    course: req.params.id
  });
  if (!enrolled) {
    throw new ApiError(403, "Enroll in the course before leaving feedback.");
  }

  const review = await Review.findOneAndUpdate(
    { student: req.user._id, course: req.params.id },
    {
      student: req.user._id,
      course: req.params.id,
      rating: req.body.rating,
      comment: req.body.comment,
      hidden: false
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  invalidateCachePrefix("stats:");
  res.status(201).json({
    ok: true,
    review: {
      id: review.id,
      rating: review.rating,
      comment: review.comment
    }
  });
}

export async function deleteReview(req, res) {
  const deleted = await Review.findOneAndDelete({
    student: req.user._id,
    course: req.params.id
  });
  if (!deleted) {
    throw new ApiError(404, "No review found for this course.");
  }

  invalidateCachePrefix("stats:");
  res.json({ ok: true });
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
      .sort({ order: 1, createdAt: -1 })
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
      const passed = qAttempts.some(
        (a) => a.passed === true || (a.score / a.total) * 100 >= q.passScore
      );
      const maxAttempts = q.maxAttempts || 0;
      const allowRetakes = q.allowRetakes !== false;
      const attemptsRemaining = !allowRetakes
        ? Math.max(0, 1 - qAttempts.length)
        : maxAttempts > 0
          ? Math.max(0, maxAttempts - qAttempts.length)
          : null;

      return {
        id: String(q._id),
        title: q.title,
        description: q.description || "",
        courseId: q.course?._id ? String(q.course._id) : String(q.course),
        course: q.course?.title || "Course",
        moduleId: q.moduleId || "",
        lessonId: q.lessonId || "",
        passScore: q.passScore,
        allowRetakes,
        maxAttempts,
        attemptsUsed: qAttempts.length,
        attemptsRemaining,
        passed,
        // Never expose correct answer index `a` to students in GET.
        questions: (q.questions || []).map((item) => ({
          q: item.q,
          o: item.o,
          m: item.m
        })),
        attempted: qAttempts.length > 0,
        bestScore: bestPct,
        lastAttemptAt: qAttempts[0]?.createdAt || null,
        attempts: qAttempts.slice(0, 5).map((a) => ({
          score: a.score,
          total: a.total,
          percentage: a.percentage ?? Math.round((a.score / a.total) * 100),
          passed: a.passed ?? (a.score / a.total) * 100 >= q.passScore,
          date: a.createdAt
        }))
      };
    })
  );
}

export async function attemptQuiz(req, res) {
  const quiz = await Quiz.findById(req.params.id).populate({
    path: "course",
    select: "title instructor modules lessons completionRules",
    populate: { path: "instructor", select: "name" }
  });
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

  const priorCount = await QuizAttempt.countDocuments({
    quiz: quiz._id,
    student: req.user._id
  });

  if (quiz.allowRetakes === false && priorCount >= 1) {
    throw new ApiError(400, "Retakes are disabled for this quiz. You have already submitted it.");
  }

  if (quiz.maxAttempts > 0 && priorCount >= quiz.maxAttempts) {
    throw new ApiError(
      400,
      `Maximum attempts (${quiz.maxAttempts}) reached for this quiz.`
    );
  }

  const answers = req.body.answers || [];
  let score = 0;
  let total = 0;
  let correctCount = 0;

  const normalizedAnswers = quiz.questions.map((question, index) => {
    const marks = question.m || 1;
    total += marks;
    const picked = answers[index];
    const cleanAnswer = Number.isInteger(picked) && picked >= 0 && picked <= 3 ? picked : -1;
    if (cleanAnswer === question.a) {
      score += marks;
      correctCount += 1;
    }
    return cleanAnswer;
  });

  if (total === 0) {
    throw new ApiError(400, "Quiz has no gradable questions.");
  }

  const percentage = Math.round((score / total) * 100);
  const passed = percentage >= quiz.passScore;

  await QuizAttempt.create({
    quiz: quiz._id,
    student: req.user._id,
    answers: normalizedAnswers,
    score,
    total,
    percentage,
    passed
  });

  invalidateCachePrefix("stats:");
  await recordLog(
    "Quiz submission",
    req.user.name,
    `Submitted quiz for ${quiz.course?.title || quiz.title} (${percentage}%)`
  );

  let certResult = { issued: false, certificate: null, reason: "" };
  if (passed && quiz.course) {
    certResult = await checkAndIssueCertificate(req.user._id, quiz.course, req.user.name);
  }

  res.status(201).json({
    score,
    total,
    percentage,
    correctCount,
    questionCount: quiz.questions.length,
    passScore: quiz.passScore,
    passed,
    certificateIssued: certResult.issued,
    certificateId: certResult.certificate?.certId || ""
  });
}

export async function listCertificates(req, res) {
  const [certs, settings] = await Promise.all([
    Certificate.find({ student: req.user._id })
      .populate({
        path: "course",
        select: "title instructor",
        populate: { path: "instructor", select: "name" }
      })
      .sort({ issuedAt: -1 })
      .lean(),
    Settings.getPlatformSettings()
  ]);

  res.json(
    certs.map((c) => ({
      certId: c.certId,
      studentName: c.studentName || req.user.name,
      course: c.courseTitle || c.course?.title || "Course",
      instructor:
        c.instructorName || c.course?.instructor?.name || "BridgeX Instructor",
      issuedAt: c.issuedAt,
      status: c.status,
      signatories: settings.certificateSignatories
    }))
  );
}

export async function downloadCertificatePdf(req, res) {
  const [cert, settings] = await Promise.all([
    Certificate.findOne({
      certId: req.params.certId,
      student: req.user._id
    })
      .populate({
        path: "course",
        select: "title instructor",
        populate: { path: "instructor", select: "name" }
      })
      .lean(),
    Settings.getPlatformSettings()
  ]);

  if (!cert) {
    throw new ApiError(404, "Certificate not found.");
  }
  if (cert.status !== "valid") {
    throw new ApiError(403, "Revoked certificates cannot be downloaded.");
  }

  const pdfBuffer = await buildCertificatePdfBuffer({
    certId: cert.certId,
    studentName: cert.studentName || req.user.name,
    courseTitle: cert.courseTitle || cert.course?.title || "BridgeX Course",
    instructorName:
      cert.instructorName || cert.course?.instructor?.name || "BridgeX Instructor",
    issuedAt: cert.issuedAt,
    signatories: settings.certificateSignatories
  });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="BridgeX-Certificate-${cert.certId}.pdf"`
  );
  res.send(pdfBuffer);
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

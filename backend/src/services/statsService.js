import {
  User,
  Course,
  Category,
  Enrollment,
  Certificate,
  Review,
  Inquiry,
  ActivityLog,
  Quiz,
  QuizAttempt
} from "../models/index.js";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec"
];

function getLastNMonths(n = 6) {
  const now = new Date();
  const buckets = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    buckets.push({
      year,
      month,
      label: MONTH_NAMES[month - 1],
      key: `${year}-${String(month).padStart(2, "0")}`
    });
  }
  const startDate = new Date(
    Date.UTC(buckets[0].year, buckets[0].month - 1, 1, 0, 0, 0, 0)
  );
  return { buckets, startDate };
}

async function aggregateMonthlyCounts(Model, dateField, extraMatch, buckets, startDate) {
  const rows = await Model.aggregate([
    { $match: { ...extraMatch, [dateField]: { $gte: startDate } } },
    {
      $group: {
        _id: {
          year: { $year: `$${dateField}` },
          month: { $month: `$${dateField}` }
        },
        count: { $sum: 1 }
      }
    }
  ]);

  const map = new Map(
    rows.map((r) => [`${r._id.year}-${String(r._id.month).padStart(2, "0")}`, r.count])
  );

  return {
    labels: buckets.map((b) => b.label),
    data: buckets.map((b) => map.get(b.key) || 0)
  };
}

export async function getAdminStats() {
  const [
    totalStudents,
    totalInstructors,
    totalCourses,
    publishedCourses,
    pendingApprovals,
    totalEnrollments,
    certificatesIssued,
    totalReviews,
    newInquiries
  ] = await Promise.all([
    User.countDocuments({ role: "student" }),
    User.countDocuments({ role: "instructor" }),
    Course.countDocuments(),
    Course.countDocuments({ status: "published" }),
    Course.countDocuments({ status: "pending" }),
    Enrollment.countDocuments(),
    Certificate.countDocuments(),
    Review.countDocuments(),
    Inquiry.countDocuments({ status: "new" })
  ]);

  return {
    totalStudents,
    totalInstructors,
    totalCourses,
    publishedCourses,
    pendingApprovals,
    totalEnrollments,
    certificatesIssued,
    totalReviews,
    newInquiries
  };
}

export async function getAdminAnalytics() {
  const { buckets, startDate } = getLastNMonths(6);

  const [
    studentGrowth,
    instructorGrowth,
    enrollmentsMonthly,
    activity,
    topCoursesRaw,
    categoriesRaw,
    courseCountByCat
  ] = await Promise.all([
    aggregateMonthlyCounts(User, "createdAt", { role: "student" }, buckets, startDate),
    aggregateMonthlyCounts(User, "createdAt", { role: "instructor" }, buckets, startDate),
    aggregateMonthlyCounts(Enrollment, "enrolledAt", {}, buckets, startDate),
    aggregateMonthlyCounts(ActivityLog, "createdAt", {}, buckets, startDate),
    Enrollment.aggregate([
      {
        $group: {
          _id: "$course",
          enrollments: { $sum: 1 },
          completedCount: {
            $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] }
          }
        }
      },
      { $sort: { enrollments: -1 } },
      { $limit: 6 },
      {
        $lookup: {
          from: "courses",
          localField: "_id",
          foreignField: "_id",
          as: "courseDoc"
        }
      },
      { $unwind: "$courseDoc" }
    ]),
    Category.find().sort({ name: 1 }).lean(),
    Course.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }])
  ]);

  const catCountMap = new Map(
    courseCountByCat.map((item) => [String(item._id), item.count])
  );

  return {
    studentGrowth,
    instructorGrowth,
    enrollmentsMonthly,
    popular: {
      labels: topCoursesRaw.map((c) => c.courseDoc.title),
      data: topCoursesRaw.map((c) => c.enrollments)
    },
    completion: {
      labels: topCoursesRaw.map((c) => c.courseDoc.title),
      data: topCoursesRaw.map((c) =>
        c.enrollments ? Math.round((c.completedCount / c.enrollments) * 100) : 0
      )
    },
    categories: {
      labels: categoriesRaw.map((c) => c.name),
      data: categoriesRaw.map((c) => catCountMap.get(String(c._id)) || 0)
    },
    activity
  };
}

export async function getInstructorAnalytics(instructorId) {
  const { buckets, startDate } = getLastNMonths(6);
  const myCourses = await Course.find({ instructor: instructorId })
    .select("_id title")
    .lean();
  const courseIds = myCourses.map((c) => c._id);

  if (!courseIds.length) {
    return {
      enrollments: { labels: buckets.map((b) => b.label), data: buckets.map(() => 0) },
      completion: { labels: [], data: [] },
      quiz: { labels: [], data: [] },
      activity: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        data: [0, 0, 0, 0, 0, 0, 0]
      },
      ratings: {
        labels: ["5 Stars", "4 Stars", "3 Stars", "2 Stars", "1 Star"],
        data: [0, 0, 0, 0, 0]
      }
    };
  }

  const [enrollmentsMonthly, enrollmentsByCourse, quizzes, reviews, recentAttempts, recentEnrollments] =
    await Promise.all([
      aggregateMonthlyCounts(
        Enrollment,
        "enrolledAt",
        { course: { $in: courseIds } },
        buckets,
        startDate
      ),
      Enrollment.find({ course: { $in: courseIds } }).select("course progress status").lean(),
      Quiz.find({ course: { $in: courseIds } }).select("_id course title").lean(),
      Review.find({ course: { $in: courseIds }, hidden: false }).select("rating").lean(),
      QuizAttempt.find({
        createdAt: { $gte: new Date(Date.now() - 7 * 86400000) }
      })
        .select("quiz createdAt")
        .lean(),
      Enrollment.find({
        course: { $in: courseIds },
        enrolledAt: { $gte: new Date(Date.now() - 7 * 86400000) }
      })
        .select("enrolledAt")
        .lean()
    ]);

  const topCourses = myCourses.slice(0, 5);
  const completionLabels = topCourses.map((c) => c.title);
  const completionData = topCourses.map((c) => {
    const list = enrollmentsByCourse.filter((e) => String(e.course) === String(c._id));
    if (!list.length) return 0;
    const total = list.reduce((acc, item) => acc + (item.progress || 0), 0);
    return Math.round(total / list.length);
  });

  const quizIds = quizzes.map((q) => q._id);
  const attempts = quizIds.length
    ? await QuizAttempt.find({ quiz: { $in: quizIds } }).select("quiz score total").lean()
    : [];

  const quizLabels = quizzes.slice(0, 5).map((q) => q.title);
  const quizData = quizzes.slice(0, 5).map((q) => {
    const qAttempts = attempts.filter((a) => String(a.quiz) === String(q._id));
    if (!qAttempts.length) return 0;
    const avgPct =
      qAttempts.reduce((acc, a) => acc + (a.score / a.total) * 100, 0) / qAttempts.length;
    return Math.round(avgPct);
  });

  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dayCounts = [0, 0, 0, 0, 0, 0, 0];
  const quizIdSet = new Set(quizIds.map(String));

  for (const attempt of recentAttempts) {
    if (quizIdSet.has(String(attempt.quiz))) {
      const idx = (new Date(attempt.createdAt).getDay() + 6) % 7;
      dayCounts[idx] += 1;
    }
  }
  for (const enr of recentEnrollments) {
    const idx = (new Date(enr.enrolledAt).getDay() + 6) % 7;
    dayCounts[idx] += 1;
  }

  const ratingCounts = [5, 4, 3, 2, 1].map(
    (star) => reviews.filter((r) => Math.round(r.rating) === star).length
  );

  return {
    enrollments: enrollmentsMonthly,
    completion: { labels: completionLabels, data: completionData },
    quiz: { labels: quizLabels, data: quizData },
    activity: { labels: dayLabels, data: dayCounts },
    ratings: {
      labels: ["5 Stars", "4 Stars", "3 Stars", "2 Stars", "1 Star"],
      data: ratingCounts
    }
  };
}

export async function getStudentOverview(studentId) {
  const [enrollments, attempts, certificates] = await Promise.all([
    Enrollment.find({ student: studentId })
      .populate("course", "lessons")
      .lean(),
    QuizAttempt.find({ student: studentId }).lean(),
    Certificate.countDocuments({ student: studentId, status: "valid" })
  ]);

  const coursesEnrolled = enrollments.length;
  const quizzesCompleted = attempts.length;
  const certificatesEarned = certificates;

  let lessonsCompleted = 0;
  for (const enr of enrollments) {
    const totalLessons = enr.course?.lessons?.length || 0;
    lessonsCompleted += Math.round(((enr.progress || 0) / 100) * totalLessons);
  }

  const avgQuizScore = attempts.length
    ? Math.round(
        attempts.reduce((sum, a) => sum + (a.score / a.total) * 100, 0) / attempts.length
      )
    : 0;

  // Derive weekly activity and streak strictly from real activity timestamps (0 if none).
  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 86400000);
  const weeklyHours = [0, 0, 0, 0, 0, 0, 0];
  const activeDayKeys = new Set();

  for (const enr of enrollments) {
    const dt = new Date(enr.updatedAt || enr.enrolledAt);
    activeDayKeys.add(dt.toISOString().slice(0, 10));
    if (dt >= weekAgo) {
      const idx = (dt.getDay() + 6) % 7;
      weeklyHours[idx] += 0.5;
    }
  }
  for (const att of attempts) {
    const dt = new Date(att.createdAt);
    activeDayKeys.add(dt.toISOString().slice(0, 10));
    if (dt >= weekAgo) {
      const idx = (dt.getDay() + 6) % 7;
      weeklyHours[idx] += 0.5;
    }
  }

  let streakDays = 0;
  for (let i = 0; i < 365; i += 1) {
    const dayStr = new Date(now.getTime() - i * 86400000).toISOString().slice(0, 10);
    if (activeDayKeys.has(dayStr)) {
      streakDays += 1;
    } else if (i === 0) {
      // Allow streak to continue if user was active yesterday but hasn't logged activity yet today.
      continue;
    } else {
      break;
    }
  }

  const totalStudyHours = Number(
    (enrollments.length * 0.5 + attempts.length * 0.5).toFixed(1)
  );

  return {
    coursesEnrolled,
    quizzesCompleted,
    certificatesEarned,
    streakDays,
    totalStudyHours,
    lessonsCompleted,
    avgQuizScore,
    weekly: dayLabels.map((day, idx) => ({
      day,
      hours: Number(weeklyHours[idx].toFixed(1))
    }))
  };
}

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
import { getCache, setCache } from "../utils/cache.js";
import { countCourseLessons } from "../utils/courseModules.js";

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
  const cached = getCache("stats:admin:summary");
  if (cached) return cached;

  const [
    userCounts,
    courseCounts,
    totalEnrollments,
    certificatesIssued,
    totalReviews,
    newInquiries,
    unreadInquiries
  ] = await Promise.all([
    User.aggregate([
      { $match: { role: { $in: ["student", "instructor"] }, isDeleted: { $ne: true } } },
      { $group: { _id: "$role", count: { $sum: 1 } } }
    ]),
    Course.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          published: { $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] } },
          pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } }
        }
      }
    ]),
    Enrollment.countDocuments(),
    Certificate.countDocuments(),
    Review.countDocuments(),
    Inquiry.countDocuments({ status: "new" }),
    Inquiry.countDocuments({ isRead: { $ne: true } })
  ]);

  const roleMap = new Map(userCounts.map((u) => [u._id, u.count]));
  const cSummary = courseCounts[0] || { total: 0, published: 0, pending: 0 };

  const result = {
    totalStudents: roleMap.get("student") || 0,
    totalInstructors: roleMap.get("instructor") || 0,
    totalCourses: cSummary.total || 0,
    publishedCourses: cSummary.published || 0,
    pendingApprovals: cSummary.pending || 0,
    totalEnrollments,
    certificatesIssued,
    totalReviews,
    newInquiries,
    unreadInquiries
  };

  return setCache("stats:admin:summary", result, 15000);
}

export async function getAdminAnalytics() {
  const cached = getCache("stats:admin:analytics");
  if (cached) return cached;

  const { buckets, startDate } = getLastNMonths(6);

  const [
    userMonthly,
    enrollmentsMonthly,
    activity,
    topCoursesRaw,
    categoriesRaw,
    courseCountByCat
  ] = await Promise.all([
    User.aggregate([
      {
        $match: {
          role: { $in: ["student", "instructor"] },
          isDeleted: { $ne: true },
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            role: "$role",
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" }
          },
          count: { $sum: 1 }
        }
      }
    ]),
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
      { $unwind: "$courseDoc" },
      {
        $project: {
          title: "$courseDoc.title",
          enrollments: 1,
          completedCount: 1
        }
      }
    ]),
    Category.find().sort({ name: 1 }).select("_id name").lean(),
    Course.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }])
  ]);

  const studentMap = new Map();
  const instructorMap = new Map();
  for (const row of userMonthly) {
    const key = `${row._id.year}-${String(row._id.month).padStart(2, "0")}`;
    if (row._id.role === "student") studentMap.set(key, row.count);
    if (row._id.role === "instructor") instructorMap.set(key, row.count);
  }

  const catCountMap = new Map(
    courseCountByCat.map((item) => [String(item._id), item.count])
  );

  const result = {
    studentGrowth: {
      labels: buckets.map((b) => b.label),
      data: buckets.map((b) => studentMap.get(b.key) || 0)
    },
    instructorGrowth: {
      labels: buckets.map((b) => b.label),
      data: buckets.map((b) => instructorMap.get(b.key) || 0)
    },
    enrollmentsMonthly,
    popular: {
      labels: topCoursesRaw.map((c) => c.title),
      data: topCoursesRaw.map((c) => c.enrollments)
    },
    completion: {
      labels: topCoursesRaw.map((c) => c.title),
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

  return setCache("stats:admin:analytics", result, 15000);
}

export async function getInstructorAnalytics(instructorId) {
  const cacheKey = `stats:instructor:${String(instructorId)}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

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

  const weekAgo = new Date(Date.now() - 7 * 86400000);
  const [enrollmentsMonthly, enrollmentsByCourse, quizzes, reviews, recentEnrollments] =
    await Promise.all([
      aggregateMonthlyCounts(
        Enrollment,
        "enrolledAt",
        { course: { $in: courseIds } },
        buckets,
        startDate
      ),
      Enrollment.aggregate([
        { $match: { course: { $in: courseIds } } },
        {
          $group: {
            _id: "$course",
            avgProgress: { $avg: "$progress" }
          }
        }
      ]),
      Quiz.find({ course: { $in: courseIds } }).select("_id course title").lean(),
      Review.aggregate([
        { $match: { course: { $in: courseIds }, hidden: false } },
        { $group: { _id: { $round: ["$rating", 0] }, count: { $sum: 1 } } }
      ]),
      Enrollment.find({
        course: { $in: courseIds },
        enrolledAt: { $gte: weekAgo }
      })
        .select("enrolledAt")
        .lean()
    ]);

  const progressMap = new Map(
    enrollmentsByCourse.map((e) => [String(e._id), Math.round(e.avgProgress || 0)])
  );
  const topCourses = myCourses.slice(0, 5);
  const completionLabels = topCourses.map((c) => c.title);
  const completionData = topCourses.map((c) => progressMap.get(String(c._id)) || 0);

  const quizIds = quizzes.map((q) => q._id);
  const [quizAgg, recentAttempts] = quizIds.length
    ? await Promise.all([
        QuizAttempt.aggregate([
          { $match: { quiz: { $in: quizIds } } },
          {
            $group: {
              _id: "$quiz",
              avgPct: { $avg: { $multiply: [{ $divide: ["$score", "$total"] }, 100] } }
            }
          }
        ]),
        QuizAttempt.find({
          quiz: { $in: quizIds },
          createdAt: { $gte: weekAgo }
        })
          .select("createdAt")
          .lean()
      ])
    : [[], []];

  const quizAvgMap = new Map(quizAgg.map((q) => [String(q._id), Math.round(q.avgPct || 0)]));
  const quizLabels = quizzes.slice(0, 5).map((q) => q.title);
  const quizData = quizzes.slice(0, 5).map((q) => quizAvgMap.get(String(q._id)) || 0);

  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dayCounts = [0, 0, 0, 0, 0, 0, 0];

  for (const attempt of recentAttempts) {
    const idx = (new Date(attempt.createdAt).getDay() + 6) % 7;
    dayCounts[idx] += 1;
  }
  for (const enr of recentEnrollments) {
    const idx = (new Date(enr.enrolledAt).getDay() + 6) % 7;
    dayCounts[idx] += 1;
  }

  const ratingMap = new Map(reviews.map((r) => [r._id, r.count]));
  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ratingMap.get(star) || 0);

  const result = {
    enrollments: enrollmentsMonthly,
    completion: { labels: completionLabels, data: completionData },
    quiz: { labels: quizLabels, data: quizData },
    activity: { labels: dayLabels, data: dayCounts },
    ratings: {
      labels: ["5 Stars", "4 Stars", "3 Stars", "2 Stars", "1 Star"],
      data: ratingCounts
    }
  };

  return setCache(cacheKey, result, 15000);
}

export async function getStudentOverview(studentId) {
  const [enrollments, attempts, certificates] = await Promise.all([
    Enrollment.find({ student: studentId })
      .populate("course", "lessons modules")
      .lean(),
    QuizAttempt.find({ student: studentId }).select("score total createdAt").lean(),
    Certificate.countDocuments({ student: studentId, status: "valid" })
  ]);

  const coursesEnrolled = enrollments.length;
  const quizzesCompleted = attempts.length;
  const certificatesEarned = certificates;

  let lessonsCompleted = 0;
  for (const enr of enrollments) {
    if (Array.isArray(enr.completedLessons) && enr.completedLessons.length > 0) {
      lessonsCompleted += enr.completedLessons.length;
    } else if (enr.course) {
      const totalLessons = countCourseLessons(enr.course);
      lessonsCompleted += Math.round(((enr.progress || 0) / 100) * totalLessons);
    }
  }

  const avgQuizScore = attempts.length
    ? Math.round(
        attempts.reduce((sum, a) => sum + (a.score / a.total) * 100, 0) / attempts.length
      )
    : 0;

  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 86400000);
  const weeklyHours = [0, 0, 0, 0, 0, 0, 0];
  const activeDayKeys = new Set();

  for (const enr of enrollments) {
    const dt = new Date(enr.lastAccessedAt || enr.updatedAt || enr.enrolledAt);
    activeDayKeys.add(dt.toISOString().slice(0, 10));
    if (dt >= weekAgo) {
      const idx = (dt.getDay() + 6) % 7;
      const lessonUnits = Math.max(1, enr.completedLessons?.length || 1);
      weeklyHours[idx] += lessonUnits * 0.5;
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
      continue;
    } else {
      break;
    }
  }

  const totalStudyHours = Number(
    (lessonsCompleted * 0.5 + attempts.length * 0.5).toFixed(1)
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

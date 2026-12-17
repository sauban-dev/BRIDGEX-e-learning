import {
  Category,
  Certificate,
  Course,
  Enrollment,
  Inquiry,
  Lead,
  Review
} from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { invalidateCachePrefix } from "../utils/cache.js";
import { countCourseLessons, normalizeCourseModules } from "../utils/courseModules.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { parsePagination } from "../utils/pagination.js";

export async function listCategories(_req, res) {
  const categories = await Category.find().sort({ name: 1 }).lean();
  res.json(
    categories.map((cat) => ({
      id: String(cat._id),
      name: cat.name
    }))
  );
}

export async function listCourses(req, res) {
  const { q, category, level, price } = req.query;
  const { limit, skip } = parsePagination(req.query, 12);

  const filter = { status: "published" };

  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ title: regex }, { description: regex }];
  }

  if (category && category.toLowerCase() !== "all") {
    const catDoc = await Category.findOne({ nameLower: category.toLowerCase() }).lean();
    if (!catDoc) {
      return res.json({ items: [], total: 0 });
    }
    filter.category = catDoc._id;
  }

  if (level && level.toLowerCase() !== "all") {
    filter.level = level;
  }

  if (price === "free") {
    filter.price = 0;
  } else if (price === "paid") {
    filter.price = { $gt: 0 };
  }

  const [courses, total] = await Promise.all([
    Course.find(filter)
      .populate("category", "name")
      .populate("instructor", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Course.countDocuments(filter)
  ]);

  const courseIds = courses.map((c) => c._id);
  const [enrollmentCounts, reviewStats] = courseIds.length
    ? await Promise.all([
        Enrollment.aggregate([
          { $match: { course: { $in: courseIds } } },
          { $group: { _id: "$course", count: { $sum: 1 } } }
        ]),
        Review.aggregate([
          { $match: { course: { $in: courseIds }, hidden: false } },
          {
            $group: {
              _id: "$course",
              avgRating: { $avg: "$rating" },
              reviewCount: { $sum: 1 }
            }
          }
        ])
      ])
    : [[], []];

  const enrMap = new Map(enrollmentCounts.map((e) => [String(e._id), e.count]));
  const revMap = new Map(
    reviewStats.map((r) => [
      String(r._id),
      {
        rating: Math.round(r.avgRating * 10) / 10,
        reviewCount: r.reviewCount
      }
    ])
  );

  const items = courses.map((c) => {
    const rev = revMap.get(String(c._id)) || { rating: 0, reviewCount: 0 };
    return {
      id: String(c._id),
      title: c.title,
      description: c.description,
      category: c.category?.name || "Uncategorised",
      level: c.level,
      price: c.price || 0,
      thumbnail: c.thumbnail || "",
      instructor: c.archivedInstructorName || c.instructor?.name || "BridgeX Instructor",
      lessons: countCourseLessons(c),
      rating: rev.rating,
      reviewCount: rev.reviewCount,
      enrollments: enrMap.get(String(c._id)) || 0
    };
  });

  return res.json({ items, total });
}

export async function getPublicCourseDetail(req, res) {
  const course = await Course.findOne({ _id: req.params.id, status: "published" })
    .populate("category", "name")
    .populate("instructor", "name")
    .lean();

  if (!course) {
    throw new ApiError(404, "Course not found.");
  }

  const [enrollmentCount, visibleReviews] = await Promise.all([
    Enrollment.countDocuments({ course: course._id }),
    Review.find({ course: course._id, hidden: false })
      .populate("student", "name")
      .sort({ createdAt: -1 })
      .lean()
  ]);

  const reviewCount = visibleReviews.length;
  const rating = reviewCount
    ? Math.round(
        (visibleReviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviewCount) * 10
      ) / 10
    : 0;

  const modules = normalizeCourseModules(course).map((mod) => ({
    id: mod.id,
    title: mod.title,
    description: mod.description,
    lessons: mod.lessons.map((les) => ({
      id: les.id,
      title: les.title,
      contentType: les.contentType,
      duration: les.duration
    }))
  }));

  res.json({
    id: String(course._id),
    title: course.title,
    description: course.description || "",
    category: course.category?.name || "Uncategorised",
    level: course.level,
    price: course.price || 0,
    thumbnail: course.thumbnail || "",
    instructor:
      course.archivedInstructorName || course.instructor?.name || "BridgeX Instructor",
    objectives: course.objectives || [],
    requirements: course.requirements || [],
    modules,
    lessonsCount: countCourseLessons(course),
    notesCount: Array.isArray(course.notes) ? course.notes.length : 0,
    enrollments: enrollmentCount,
    rating,
    reviewCount,
    reviews: visibleReviews.map((r) => ({
      id: String(r._id),
      student: r.student?.name || "BridgeX Student",
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt
    }))
  });
}

export async function verifyPublicCertificate(req, res) {
  const cert = await Certificate.findOne({ certId: req.params.certId.trim() })
    .populate("student", "name")
    .populate({
      path: "course",
      select: "title instructor archivedInstructorName",
      populate: { path: "instructor", select: "name" }
    })
    .lean();

  if (!cert) {
    return res.json({ valid: false });
  }

  return res.json({
    valid: cert.status === "valid",
    certificate: {
      certId: cert.certId,
      student: cert.studentName || cert.student?.name || "BridgeX Student",
      course: cert.courseTitle || cert.course?.title || "BridgeX Course",
      instructor:
        cert.instructorName ||
        cert.course?.archivedInstructorName ||
        cert.course?.instructor?.name ||
        "BridgeX Instructor",
      issuedAt: cert.issuedAt,
      status: cert.status
    }
  });
}

export async function createInquiry(req, res) {
  const recentDuplicate = await Inquiry.findOne({
    email: req.body.email.toLowerCase(),
    subject: req.body.subject,
    message: req.body.message,
    createdAt: { $gte: new Date(Date.now() - 60 * 1000) }
  }).lean();

  if (recentDuplicate) {
    throw new ApiError(
      429,
      "Your message was already received. Please wait a moment before submitting again."
    );
  }

  await Inquiry.create({
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone || "",
    subject: req.body.subject,
    message: req.body.message,
    isRead: false,
    status: "new"
  });

  invalidateCachePrefix("stats:");
  res.status(201).json({ ok: true });
}

export async function createLead(req, res) {
  await Lead.create({
    name: req.body.name,
    phone: req.body.phone,
    countryCode: req.body.countryCode,
    email: req.body.email,
    audience: req.body.audience,
    interest: req.body.interest,
    status: "new"
  });
  res.status(201).json({ ok: true });
}

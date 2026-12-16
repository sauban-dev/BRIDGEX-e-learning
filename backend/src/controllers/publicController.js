import {
  Category,
  Certificate,
  Course,
  Enrollment,
  Inquiry,
  Lead,
  Review
} from "../models/index.js";
import { countCourseLessons } from "../utils/courseModules.js";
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
          { $group: { _id: "$course", avgRating: { $avg: "$rating" } } }
        ])
      ])
    : [[], []];

  const enrMap = new Map(enrollmentCounts.map((e) => [String(e._id), e.count]));
  const revMap = new Map(
    reviewStats.map((r) => [String(r._id), Math.round(r.avgRating * 10) / 10])
  );

  const items = courses.map((c) => ({
    id: String(c._id),
    title: c.title,
    description: c.description,
    category: c.category?.name || "Uncategorised",
    level: c.level,
    price: c.price || 0,
    thumbnail: c.thumbnail || "",
    instructor: c.instructor?.name || "BridgeX Instructor",
    lessons: countCourseLessons(c),
    rating: revMap.get(String(c._id)) || 0,
    enrollments: enrMap.get(String(c._id)) || 0
  }));

  return res.json({ items, total });
}

export async function verifyPublicCertificate(req, res) {
  const cert = await Certificate.findOne({ certId: req.params.certId.trim() })
    .populate("student", "name")
    .populate({
      path: "course",
      select: "title instructor",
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
        cert.instructorName || cert.course?.instructor?.name || "BridgeX Instructor",
      issuedAt: cert.issuedAt,
      status: cert.status
    }
  });
}

export async function createInquiry(req, res) {
  await Inquiry.create({
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone || "",
    subject: req.body.subject,
    message: req.body.message,
    status: "new"
  });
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

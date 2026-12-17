import bcrypt from "bcryptjs";
import {
  User,
  Category,
  Course,
  Quiz,
  QuizAttempt,
  Enrollment,
  Certificate,
  Review,
  Inquiry,
  ActivityLog,
  Settings
} from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { invalidateCachePrefix } from "../utils/cache.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { parsePagination } from "../utils/pagination.js";
import { recordLog } from "../services/logService.js";
import { getAdminStats, getAdminAnalytics } from "../services/statsService.js";
import { deleteStoredFile } from "../services/storageService.js";

const avg = (arr) =>
  arr.length ? Math.round(arr.reduce((sum, n) => sum + n, 0) / arr.length) : 0;

function safeThumbnailForList(thumbnail = "") {
  if (!thumbnail) return "";
  if (thumbnail.startsWith("/api/media/") || thumbnail.startsWith("http")) {
    return thumbnail;
  }
  return thumbnail.length <= 25000 ? thumbnail : "";
}

function formatCourseRow(course, enrollmentCount = 0) {
  return {
    id: String(course._id),
    title: course.title,
    description: course.description || "",
    categoryId: course.category?._id ? String(course.category._id) : String(course.category),
    instructorId: course.instructor?._id
      ? String(course.instructor._id)
      : String(course.instructor),
    level: course.level,
    status: course.status,
    submittedAt: course.submittedAt || course.createdAt,
    thumbnail: safeThumbnailForList(course.thumbnail),
    rejectionReason: course.rejectionReason || "",
    instructor: course.archivedInstructorName || course.instructor?.name || "Unknown",
    category: course.category?.name || "Uncategorised",
    enrollments: enrollmentCount
  };
}

function cleanupCourseStoredMedia(course) {
  if (course.thumbnail && course.thumbnail.startsWith("/api/media/thumbnails/")) {
    deleteStoredFile("thumbnails", course.thumbnail.split("/").pop());
  }
  for (const note of course.notes || []) {
    if (note.fileName) deleteStoredFile("notes", note.fileName);
  }
  for (const mod of course.modules || []) {
    for (const les of mod.lessons || []) {
      if (les.videoFile?.fileName) deleteStoredFile("videos", les.videoFile.fileName);
      if (les.pdfNote?.fileName) deleteStoredFile("notes", les.pdfNote.fileName);
    }
  }
}

export async function stats(_req, res) {
  const data = await getAdminStats();
  res.json(data);
}

export async function analytics(_req, res) {
  const data = await getAdminAnalytics();
  res.json(data);
}

export async function getProfile(req, res) {
  res.json({
    id: req.user.id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role
  });
}

export async function updateProfile(req, res) {
  req.user.name = req.body.name;
  await req.user.save();
  await recordLog("Admin action", req.user.name, "Updated admin profile");
  res.json({
    id: req.user.id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role
  });
}

export async function updatePassword(req, res) {
  const user = await User.findById(req.user.id).select("+passwordHash");
  if (!user) {
    throw new ApiError(404, "User not found.");
  }
  const ok = await bcrypt.compare(req.body.current, user.passwordHash);
  if (!ok) {
    throw new ApiError(400, "Current password is incorrect.");
  }
  user.passwordHash = await bcrypt.hash(req.body.password, 12);
  await user.save();
  await recordLog("Admin action", req.user.name, "Updated admin password");
  res.json({ ok: true });
}

export async function getSettings(_req, res) {
  const settings = await Settings.getPlatformSettings();
  res.json(settings.toJSON());
}

export async function updateSettings(req, res) {
  const settings = await Settings.getPlatformSettings();
  settings.allowRegistrations = req.body.allowRegistrations;
  settings.requireApproval = req.body.requireApproval;
  settings.emailNotifications = req.body.emailNotifications;
  settings.maintenanceMode = req.body.maintenanceMode;
  if (req.body.certificateSignatories) {
    settings.certificateSignatories = {
      ...settings.certificateSignatories?.toObject?.(),
      ...req.body.certificateSignatories
    };
  }
  await settings.save();
  invalidateCachePrefix("stats:");
  await recordLog("Admin action", req.user.name, "Updated platform settings");
  res.json(settings.toJSON());
}

export async function listStudents(req, res) {
  const { q, status } = req.query;
  const { limit, skip } = parsePagination(req.query, 10);

  const filter = { role: "student", isDeleted: { $ne: true } };
  if (status === "active") filter.active = true;
  if (status === "inactive") filter.active = false;
  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [students, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter)
  ]);

  const studentIds = students.map((s) => s._id);
  const enrollments = studentIds.length
    ? await Enrollment.find({ student: { $in: studentIds } }).select("student progress").lean()
    : [];

  const enrMap = new Map();
  for (const e of enrollments) {
    const key = String(e.student);
    if (!enrMap.has(key)) enrMap.set(key, []);
    enrMap.get(key).push(e.progress || 0);
  }

  const items = students.map((s) => {
    const progList = enrMap.get(String(s._id)) || [];
    return {
      id: String(s._id),
      name: s.name,
      email: s.email,
      active: s.active,
      status: s.active ? "active" : "inactive",
      enrolled: progList.length,
      avgProgress: avg(progList),
      createdAt: s.createdAt
    };
  });

  res.json({ items, total });
}

export async function createStudent(req, res) {
  const email = req.body.email.toLowerCase();
  const existing = await User.findOne({ email, isDeleted: { $ne: true } }).lean();
  if (existing) {
    throw new ApiError(409, "A user with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const student = await User.create({
    name: req.body.name,
    email,
    passwordHash,
    role: "student",
    active: true
  });

  invalidateCachePrefix("stats:");
  await recordLog("Student registration", req.user.name, `Admin registered ${student.name}`);

  res.status(201).json({
    id: student.id,
    name: student.name,
    email: student.email,
    active: student.active,
    status: "active",
    enrolled: 0,
    avgProgress: 0,
    createdAt: student.createdAt
  });
}

export async function deleteStudent(req, res) {
  const student = await User.findOne({
    _id: req.params.id,
    role: "student",
    isDeleted: { $ne: true }
  });
  if (!student) {
    throw new ApiError(404, "Student account not found.");
  }

  const originalEmail = student.email;
  const originalName = student.name;

  // Preserve historical certificates with studentName snapshot while cleaning active records.
  await Promise.all([
    Certificate.updateMany(
      { student: student._id, $or: [{ studentName: "" }, { studentName: { $exists: false } }] },
      { $set: { studentName: originalName } }
    ),
    Enrollment.deleteMany({ student: student._id }),
    QuizAttempt.deleteMany({ student: student._id }),
    Review.deleteMany({ student: student._id })
  ]);

  student.isDeleted = true;
  student.active = false;
  student.deletedAt = new Date();
  student.deletedBy = req.user._id;
  student.email = `deleted_${student._id}_${originalEmail}`;
  student.googleId = undefined;
  student.phone = "";
  await student.save();

  invalidateCachePrefix("stats:");
  await recordLog(
    "Admin action",
    req.user.name,
    `Deleted student account ${originalName} (${originalEmail})`
  );

  res.json({ ok: true });
}

export async function listInstructors(req, res) {
  const { q, status } = req.query;
  const { limit, skip } = parsePagination(req.query, 10);

  const filter = { role: "instructor", isDeleted: { $ne: true } };
  if (status === "active") filter.active = true;
  if (status === "inactive") filter.active = false;
  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [instructors, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter)
  ]);

  const instructorIds = instructors.map((i) => i._id);
  const courses = instructorIds.length
    ? await Course.find({ instructor: { $in: instructorIds } }).select("_id instructor").lean()
    : [];

  const courseIds = courses.map((c) => c._id);
  const enrAgg = courseIds.length
    ? await Enrollment.aggregate([
        { $match: { course: { $in: courseIds } } },
        { $group: { _id: "$course", count: { $sum: 1 } } }
      ])
    : [];
  const enrPerCourse = new Map(enrAgg.map((e) => [String(e._id), e.count]));

  const courseCountMap = new Map();
  const studentCountMap = new Map();
  for (const c of courses) {
    const instId = String(c.instructor);
    courseCountMap.set(instId, (courseCountMap.get(instId) || 0) + 1);
    studentCountMap.set(
      instId,
      (studentCountMap.get(instId) || 0) + (enrPerCourse.get(String(c._id)) || 0)
    );
  }

  const items = instructors.map((i) => ({
    id: String(i._id),
    name: i.name,
    email: i.email,
    active: i.active,
    status: i.active ? "active" : "inactive",
    canCreate: i.canCreate !== false,
    courses: courseCountMap.get(String(i._id)) || 0,
    students: studentCountMap.get(String(i._id)) || 0,
    createdAt: i.createdAt
  }));

  res.json({ items, total });
}

export async function deleteInstructor(req, res) {
  const instructor = await User.findOne({
    _id: req.params.id,
    role: "instructor",
    isDeleted: { $ne: true }
  });
  if (!instructor) {
    throw new ApiError(404, "Instructor account not found.");
  }

  const originalEmail = instructor.email;
  const originalName = instructor.name;

  const instCourses = await Course.find({ instructor: instructor._id });
  for (const course of instCourses) {
    const [enrCount, certCount] = await Promise.all([
      Enrollment.countDocuments({ course: course._id }),
      Certificate.countDocuments({ course: course._id })
    ]);

    if (enrCount === 0 && certCount === 0) {
      const quizzes = await Quiz.find({ course: course._id }).select("_id").lean();
      const quizIds = quizzes.map((q) => q._id);
      await Promise.all([
        Review.deleteMany({ course: course._id }),
        quizIds.length ? QuizAttempt.deleteMany({ quiz: { $in: quizIds } }) : Promise.resolve(),
        Quiz.deleteMany({ course: course._id }),
        Course.deleteOne({ _id: course._id })
      ]);
      cleanupCourseStoredMedia(course);
    } else {
      // Preserve academic records & active enrollments; reassign custodian to admin and unpublish.
      await Certificate.updateMany(
        { course: course._id, $or: [{ instructorName: "" }, { instructorName: { $exists: false } }] },
        { $set: { instructorName: originalName } }
      );
      course.archivedInstructorName = originalName;
      course.instructor = req.user._id;
      course.status = "draft";
      await course.save();
    }
  }

  instructor.isDeleted = true;
  instructor.active = false;
  instructor.canCreate = false;
  instructor.deletedAt = new Date();
  instructor.deletedBy = req.user._id;
  instructor.email = `deleted_${instructor._id}_${originalEmail}`;
  instructor.googleId = undefined;
  instructor.phone = "";
  await instructor.save();

  invalidateCachePrefix("stats:");
  await recordLog(
    "Admin action",
    req.user.name,
    `Deleted instructor account ${originalName} (${originalEmail})`
  );

  res.json({ ok: true });
}

export async function getUserDetail(req, res) {
  const user = await User.findOne({ _id: req.params.id, isDeleted: { $ne: true } }).lean();
  if (!user || user.role === "admin") {
    throw new ApiError(404, "User not found.");
  }

  if (user.role === "student") {
    const [enrollmentsRaw, reviewsRaw] = await Promise.all([
      Enrollment.find({ student: user._id })
        .populate({
          path: "course",
          select: "title instructor archivedInstructorName",
          populate: { path: "instructor", select: "name" }
        })
        .sort({ enrolledAt: -1 })
        .lean(),
      Review.find({ student: user._id })
        .populate("course", "title")
        .sort({ createdAt: -1 })
        .lean()
    ]);

    const enrollments = enrollmentsRaw.map((e) => ({
      id: String(e._id),
      studentId: String(e.student),
      courseId: e.course?._id ? String(e.course._id) : String(e.course),
      progress: e.progress,
      status: e.status,
      enrolledAt: e.enrolledAt,
      student: user.name,
      course: e.course?.title || "Deleted course",
      instructor: e.course?.archivedInstructorName || e.course?.instructor?.name || "Unknown"
    }));

    const reviews = reviewsRaw.map((r) => ({
      id: String(r._id),
      studentId: String(r.student),
      courseId: r.course?._id ? String(r.course._id) : String(r.course),
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
      hidden: r.hidden,
      student: user.name,
      course: r.course?.title || "Deleted course",
      status: r.hidden ? "hidden" : "visible"
    }));

    return res.json({
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        active: user.active,
        status: user.active ? "active" : "inactive",
        enrolled: enrollments.length,
        avgProgress: avg(enrollments.map((e) => e.progress)),
        createdAt: user.createdAt,
        role: "student"
      },
      enrollments,
      courses: [],
      reviews
    });
  }

  const coursesRaw = await Course.find({ instructor: user._id })
    .populate("category", "name")
    .populate("instructor", "name")
    .sort({ submittedAt: -1 })
    .lean();

  const courseIds = coursesRaw.map((c) => c._id);
  const enrAgg = courseIds.length
    ? await Enrollment.aggregate([
        { $match: { course: { $in: courseIds } } },
        { $group: { _id: "$course", count: { $sum: 1 } } }
      ])
    : [];
  const enrMap = new Map(enrAgg.map((e) => [String(e._id), e.count]));
  const totalStudents = Array.from(enrMap.values()).reduce((sum, n) => sum + n, 0);

  return res.json({
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      active: user.active,
      status: user.active ? "active" : "inactive",
      canCreate: user.canCreate !== false,
      courses: coursesRaw.length,
      students: totalStudents,
      createdAt: user.createdAt,
      role: "instructor"
    },
    enrollments: [],
    courses: coursesRaw.map((c) => formatCourseRow(c, enrMap.get(String(c._id)) || 0)),
    reviews: []
  });
}

export async function toggleUserStatus(req, res) {
  if (String(req.user._id) === req.params.id) {
    throw new ApiError(400, "You cannot deactivate your own account.");
  }
  const user = await User.findOne({ _id: req.params.id, isDeleted: { $ne: true } });
  if (!user) {
    throw new ApiError(404, "User not found.");
  }
  if (user.role === "admin" && !req.body.active) {
    const activeAdminCount = await User.countDocuments({
      role: "admin",
      active: true,
      isDeleted: { $ne: true }
    });
    if (activeAdminCount <= 1) {
      throw new ApiError(400, "Cannot deactivate the last active administrator.");
    }
  }
  user.active = req.body.active;
  await user.save();

  invalidateCachePrefix("stats:");
  await recordLog(
    "Admin action",
    req.user.name,
    `${user.active ? "Activated" : "Deactivated"} ${user.name}`
  );
  res.json({ ok: true });
}

export async function toggleInstructorAccess(req, res) {
  const user = await User.findOne({
    _id: req.params.id,
    role: "instructor",
    isDeleted: { $ne: true }
  });
  if (!user) {
    throw new ApiError(404, "Instructor not found.");
  }
  user.canCreate = req.body.canCreate;
  await user.save();

  await recordLog(
    "Admin action",
    req.user.name,
    `${user.canCreate ? "Granted" : "Revoked"} course creation access for ${user.name}`
  );
  res.json({ ok: true });
}

export async function listCourses(req, res) {
  const { q, status, category, level } = req.query;
  const { limit, skip } = parsePagination(req.query, 10);

  const filter = {};
  if (status && status !== "all") filter.status = status;
  if (level && level !== "all") filter.level = level;

  if (category && category !== "all") {
    const catDoc = await Category.findOne({ nameLower: category.toLowerCase() }).lean();
    if (!catDoc) {
      return res.json({ items: [], total: 0 });
    }
    filter.category = catDoc._id;
  }

  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    const matchingInstructors = await User.find({
      role: "instructor",
      isDeleted: { $ne: true },
      name: regex
    })
      .select("_id")
      .lean();
    const instructorIds = matchingInstructors.map((u) => u._id);
    filter.$or = [{ title: regex }, { description: regex }];
    if (instructorIds.length) {
      filter.$or.push({ instructor: { $in: instructorIds } });
    }
  }

  const [courses, total] = await Promise.all([
    Course.find(filter)
      .populate("category", "name")
      .populate("instructor", "name")
      .sort({ submittedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Course.countDocuments(filter)
  ]);

  const courseIds = courses.map((c) => c._id);
  const enrAgg = courseIds.length
    ? await Enrollment.aggregate([
        { $match: { course: { $in: courseIds } } },
        { $group: { _id: "$course", count: { $sum: 1 } } }
      ])
    : [];
  const enrMap = new Map(enrAgg.map((e) => [String(e._id), e.count]));

  res.json({
    items: courses.map((c) => formatCourseRow(c, enrMap.get(String(c._id)) || 0)),
    total
  });
}

export async function updateCourse(req, res) {
  const [course, category] = await Promise.all([
    Course.findById(req.params.id),
    Category.findById(req.body.categoryId)
  ]);
  if (!course) {
    throw new ApiError(404, "Course not found.");
  }
  if (!category) {
    throw new ApiError(400, "Selected category does not exist.");
  }

  course.title = req.body.title;
  course.description = req.body.description;
  course.level = req.body.level;
  course.category = category._id;
  await course.save();

  await course.populate([
    { path: "category", select: "name" },
    { path: "instructor", select: "name" }
  ]);
  const count = await Enrollment.countDocuments({ course: course._id });

  invalidateCachePrefix("stats:");
  await recordLog("Admin action", req.user.name, `Edited course ${course.title}`);
  res.json(formatCourseRow(course, count));
}

export async function deleteCourse(req, res) {
  const course = await Course.findById(req.params.id);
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

  cleanupCourseStoredMedia(course);
  invalidateCachePrefix("stats:");
  await recordLog("Admin action", req.user.name, `Deleted course ${course.title}`);
  res.json({ ok: true });
}

export async function approveCourse(req, res) {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new ApiError(404, "Course not found.");
  }
  if (course.status !== "pending") {
    throw new ApiError(400, "Only pending courses can be approved.");
  }
  course.status = "published";
  course.rejectionReason = "";
  await course.save();

  await course.populate([
    { path: "category", select: "name" },
    { path: "instructor", select: "name" }
  ]);
  const count = await Enrollment.countDocuments({ course: course._id });

  invalidateCachePrefix("stats:");
  await recordLog("Course approval", req.user.name, `Approved ${course.title}`);
  res.json(formatCourseRow(course, count));
}

export async function rejectCourse(req, res) {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new ApiError(404, "Course not found.");
  }
  if (course.status !== "pending") {
    throw new ApiError(400, "Only pending courses can be rejected.");
  }
  course.status = "rejected";
  course.rejectionReason = req.body.reason;
  await course.save();

  await course.populate([
    { path: "category", select: "name" },
    { path: "instructor", select: "name" }
  ]);
  const count = await Enrollment.countDocuments({ course: course._id });

  invalidateCachePrefix("stats:");
  await recordLog(
    "Course approval",
    req.user.name,
    `Rejected ${course.title}: ${course.rejectionReason}`
  );
  res.json(formatCourseRow(course, count));
}

export async function publishCourse(req, res) {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new ApiError(404, "Course not found.");
  }
  if (course.status !== "draft") {
    throw new ApiError(400, "Only draft courses can be published.");
  }
  course.status = "published";
  await course.save();

  await course.populate([
    { path: "category", select: "name" },
    { path: "instructor", select: "name" }
  ]);
  const count = await Enrollment.countDocuments({ course: course._id });

  invalidateCachePrefix("stats:");
  await recordLog("Admin action", req.user.name, `Published ${course.title}`);
  res.json(formatCourseRow(course, count));
}

export async function unpublishCourse(req, res) {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new ApiError(404, "Course not found.");
  }
  if (course.status !== "published") {
    throw new ApiError(400, "Only published courses can be unpublished.");
  }
  course.status = "draft";
  await course.save();

  await course.populate([
    { path: "category", select: "name" },
    { path: "instructor", select: "name" }
  ]);
  const count = await Enrollment.countDocuments({ course: course._id });

  invalidateCachePrefix("stats:");
  await recordLog("Admin action", req.user.name, `Unpublished ${course.title}`);
  res.json(formatCourseRow(course, count));
}

export async function listCategories(req, res) {
  const { q } = req.query;
  const { limit, skip } = parsePagination(req.query, 10);

  const filter = {};
  if (q) {
    filter.name = new RegExp(escapeRegex(q), "i");
  }

  const [categories, total] = await Promise.all([
    Category.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Category.countDocuments(filter)
  ]);

  const catIds = categories.map((c) => c._id);
  const countAgg = catIds.length
    ? await Course.aggregate([
        { $match: { category: { $in: catIds } } },
        { $group: { _id: "$category", count: { $sum: 1 } } }
      ])
    : [];
  const countMap = new Map(countAgg.map((c) => [String(c._id), c.count]));

  res.json({
    items: categories.map((c) => ({
      id: String(c._id),
      name: c.name,
      courses: countMap.get(String(c._id)) || 0
    })),
    total
  });
}

export async function createCategory(req, res) {
  const nameLower = req.body.name.toLowerCase();
  const existing = await Category.findOne({ nameLower }).lean();
  if (existing) {
    throw new ApiError(409, "A category with this name already exists.");
  }
  const cat = await Category.create({ name: req.body.name });
  invalidateCachePrefix("stats:");
  await recordLog("Admin action", req.user.name, `Created category ${cat.name}`);
  res.status(201).json({ ok: true, category: { id: cat.id, name: cat.name, courses: 0 } });
}

export async function updateCategory(req, res) {
  const cat = await Category.findById(req.params.id);
  if (!cat) {
    throw new ApiError(404, "Category not found.");
  }
  const nameLower = req.body.name.toLowerCase();
  const conflict = await Category.findOne({
    nameLower,
    _id: { $ne: cat._id }
  }).lean();
  if (conflict) {
    throw new ApiError(409, "A category with this name already exists.");
  }

  cat.name = req.body.name;
  await cat.save();
  invalidateCachePrefix("stats:");
  await recordLog("Admin action", req.user.name, `Renamed category to ${cat.name}`);
  res.json({ ok: true });
}

export async function deleteCategory(req, res) {
  const cat = await Category.findById(req.params.id);
  if (!cat) {
    throw new ApiError(404, "Category not found.");
  }
  const hasCourses = await Course.exists({ category: cat._id });
  if (hasCourses) {
    throw new ApiError(400, "This category has courses. Move or delete them first.");
  }
  await Category.deleteOne({ _id: cat._id });
  invalidateCachePrefix("stats:");
  await recordLog("Admin action", req.user.name, `Deleted category ${cat.name}`);
  res.json({ ok: true });
}

export async function listEnrollments(req, res) {
  const { q, status } = req.query;
  const { limit, skip } = parsePagination(req.query, 10);

  const filter = {};
  if (status && status !== "all") filter.status = status;

  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    const [students, instructors] = await Promise.all([
      User.find({ role: "student", name: regex }).select("_id").lean(),
      User.find({ role: "instructor", name: regex }).select("_id").lean()
    ]);
    const courses = await Course.find({
      $or: [{ title: regex }, { instructor: { $in: instructors.map((i) => i._id) } }]
    })
      .select("_id")
      .lean();

    filter.$or = [
      { student: { $in: students.map((s) => s._id) } },
      { course: { $in: courses.map((c) => c._id) } }
    ];
  }

  const [enrollments, total] = await Promise.all([
    Enrollment.find(filter)
      .populate("student", "name")
      .populate({
        path: "course",
        select: "title instructor archivedInstructorName",
        populate: { path: "instructor", select: "name" }
      })
      .sort({ enrolledAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Enrollment.countDocuments(filter)
  ]);

  res.json({
    items: enrollments.map((e) => ({
      id: String(e._id),
      studentId: e.student?._id ? String(e.student._id) : String(e.student),
      courseId: e.course?._id ? String(e.course._id) : String(e.course),
      progress: e.progress,
      status: e.status,
      enrolledAt: e.enrolledAt,
      student: e.student?.name || "Unknown",
      course: e.course?.title || "Deleted course",
      instructor: e.course?.archivedInstructorName || e.course?.instructor?.name || "Unknown"
    })),
    total
  });
}

export async function listQuizzes(req, res) {
  const { q } = req.query;
  const { limit, skip } = parsePagination(req.query, 10);

  const filter = {};
  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    const instructors = await User.find({ role: "instructor", name: regex })
      .select("_id")
      .lean();
    const courses = await Course.find({
      $or: [{ title: regex }, { instructor: { $in: instructors.map((i) => i._id) } }]
    })
      .select("_id")
      .lean();

    filter.$or = [{ title: regex }, { course: { $in: courses.map((c) => c._id) } }];
  }

  const [quizzes, total] = await Promise.all([
    Quiz.find(filter)
      .populate({
        path: "course",
        select: "title instructor archivedInstructorName",
        populate: { path: "instructor", select: "name" }
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Quiz.countDocuments(filter)
  ]);

  const quizIds = quizzes.map((qz) => qz._id);
  const attempts = quizIds.length
    ? await QuizAttempt.find({ quiz: { $in: quizIds } }).lean()
    : [];

  const attemptMap = new Map();
  for (const a of attempts) {
    const key = String(a.quiz);
    if (!attemptMap.has(key)) attemptMap.set(key, []);
    attemptMap.get(key).push(a);
  }

  res.json({
    items: quizzes.map((qz) => {
      const list = attemptMap.get(String(qz._id)) || [];
      return {
        id: String(qz._id),
        title: qz.title,
        courseId: qz.course?._id ? String(qz.course._id) : String(qz.course),
        questions: Array.isArray(qz.questions) ? qz.questions.length : 0,
        passScore: qz.passScore,
        course: qz.course?.title || "Deleted course",
        instructor:
          qz.course?.archivedInstructorName || qz.course?.instructor?.name || "Unknown",
        attempts: list.length,
        avgScore: avg(list.map((a) => (a.score / a.total) * 100)),
        passRate: avg(
          list.map((a) => ((a.score / a.total) * 100 >= qz.passScore ? 100 : 0))
        )
      };
    }),
    total
  });
}

export async function quizAttempts(req, res) {
  const quiz = await Quiz.findById(req.params.id).lean();
  if (!quiz) {
    throw new ApiError(404, "Quiz not found.");
  }

  const attempts = await QuizAttempt.find({ quiz: quiz._id })
    .populate("student", "name")
    .sort({ createdAt: -1 })
    .lean();

  res.json(
    attempts.map((a) => ({
      student: a.student?.name || "Unknown",
      score: a.score,
      total: a.total,
      passed: (a.score / a.total) * 100 >= quiz.passScore,
      date: a.createdAt
    }))
  );
}

export async function listCertificates(req, res) {
  const { q, status } = req.query;
  const { limit, skip } = parsePagination(req.query, 10);

  const filter = {};
  if (status && status !== "all") filter.status = status;

  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    const [students, courses] = await Promise.all([
      User.find({ role: "student", name: regex }).select("_id").lean(),
      Course.find({ title: regex }).select("_id").lean()
    ]);
    filter.$or = [
      { certId: regex },
      { studentName: regex },
      { courseTitle: regex },
      { student: { $in: students.map((s) => s._id) } },
      { course: { $in: courses.map((c) => c._id) } }
    ];
  }

  const [certs, total] = await Promise.all([
    Certificate.find(filter)
      .populate("student", "name")
      .populate("course", "title")
      .sort({ issuedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Certificate.countDocuments(filter)
  ]);

  res.json({
    items: certs.map((c) => ({
      id: c.certId,
      certId: c.certId,
      studentId: c.student?._id ? String(c.student._id) : String(c.student),
      courseId: c.course?._id ? String(c.course._id) : String(c.course),
      issuedAt: c.issuedAt,
      status: c.status,
      student: c.studentName || c.student?.name || "Unknown",
      course: c.courseTitle || c.course?.title || "Deleted course"
    })),
    total
  });
}

export async function verifyCertificate(req, res) {
  const cert = await Certificate.findOne({ certId: req.params.certId })
    .populate("student", "name")
    .populate("course", "title")
    .lean();

  if (!cert) {
    return res.json({ valid: false });
  }

  return res.json({
    valid: cert.status === "valid",
    certificate: {
      id: cert.certId,
      certId: cert.certId,
      studentId: cert.student?._id ? String(cert.student._id) : String(cert.student),
      courseId: cert.course?._id ? String(cert.course._id) : String(cert.course),
      issuedAt: cert.issuedAt,
      status: cert.status,
      student: cert.studentName || cert.student?.name || "Unknown",
      course: cert.courseTitle || cert.course?.title || "Deleted course"
    }
  });
}

export async function updateCertificateStatus(req, res) {
  const cert = await Certificate.findOne({ certId: req.params.certId });
  if (!cert) {
    throw new ApiError(404, "Certificate not found.");
  }
  cert.status = req.body.status;
  await cert.save();

  invalidateCachePrefix("stats:");
  await recordLog(
    "Admin action",
    req.user.name,
    `${cert.status === "revoked" ? "Revoked" : "Restored"} certificate ${cert.certId}`
  );
  res.json({ ok: true });
}

export async function listReviews(req, res) {
  const { q, rating, status, course } = req.query;
  const { limit, skip } = parsePagination(req.query, 10);

  const filter = {};
  if (rating && rating !== "all") {
    const parsedRating = Number.parseInt(rating, 10);
    if (Number.isFinite(parsedRating)) filter.rating = parsedRating;
  }
  if (status === "hidden") filter.hidden = true;
  if (status === "visible") filter.hidden = false;

  if (course && course !== "all") {
    if (/^[0-9a-fA-F]{24}$/.test(course)) {
      filter.course = course;
    } else {
      const courseDoc = await Course.findOne({
        title: new RegExp(`^${escapeRegex(course)}$`, "i")
      })
        .select("_id")
        .lean();
      if (!courseDoc) {
        return res.json({ items: [], total: 0 });
      }
      filter.course = courseDoc._id;
    }
  }

  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    const [students, courses] = await Promise.all([
      User.find({ role: "student", name: regex }).select("_id").lean(),
      Course.find({ title: regex }).select("_id").lean()
    ]);
    filter.$or = [
      { comment: regex },
      { student: { $in: students.map((s) => s._id) } },
      { course: { $in: courses.map((c) => c._id) } }
    ];
  }

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .populate("student", "name")
      .populate("course", "title")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments(filter)
  ]);

  res.json({
    items: reviews.map((r) => ({
      id: String(r._id),
      studentId: r.student?._id ? String(r.student._id) : String(r.student),
      courseId: r.course?._id ? String(r.course._id) : String(r.course),
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
      hidden: r.hidden,
      student: r.student?.name || "Unknown",
      course: r.course?.title || "Deleted course",
      status: r.hidden ? "hidden" : "visible"
    })),
    total
  });
}

export async function reviewAudit(req, res) {
  const review = await Review.findById(req.params.id).lean();
  if (!review) {
    throw new ApiError(404, "Review not found.");
  }
  res.json(review.audit || []);
}

export async function moderateReview(req, res) {
  const review = await Review.findById(req.params.id).populate("course", "title");
  if (!review) {
    throw new ApiError(404, "Review not found.");
  }

  review.hidden = req.body.hidden;
  review.audit.unshift({
    admin: req.user.name,
    action: req.body.hidden ? "Hidden" : "Restored",
    reason: req.body.reason || "",
    at: new Date()
  });
  await review.save();

  invalidateCachePrefix("stats:");
  await recordLog(
    "Admin action",
    req.user.name,
    `${req.body.hidden ? "Hid" : "Restored"} a review on ${
      review.course?.title || "Deleted course"
    }`
  );
  res.json({ ok: true });
}

export async function listInquiries(req, res) {
  const { q, status, read } = req.query;
  const { limit, skip } = parsePagination(req.query, 10);

  const filter = {};
  if (status && status !== "all") filter.status = status;
  if (read === "read") filter.isRead = true;
  if (read === "unread") filter.isRead = { $ne: true };
  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    filter.$or = [
      { name: regex },
      { email: regex },
      { subject: regex },
      { message: regex }
    ];
  }

  const [inquiries, total] = await Promise.all([
    Inquiry.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Inquiry.countDocuments(filter)
  ]);

  res.json({
    items: inquiries.map((i) => ({
      id: String(i._id),
      name: i.name,
      email: i.email,
      phone: i.phone || "",
      subject: i.subject,
      message: i.message,
      isRead: Boolean(i.isRead),
      readAt: i.readAt || null,
      createdAt: i.createdAt,
      status: i.status
    })),
    total
  });
}

export async function getInquiryDetail(req, res) {
  const inquiry = await Inquiry.findById(req.params.id);
  if (!inquiry) {
    throw new ApiError(404, "Inquiry not found.");
  }
  if (!inquiry.isRead) {
    inquiry.isRead = true;
    inquiry.readAt = new Date();
    await inquiry.save();
    invalidateCachePrefix("stats:");
  }
  res.json({
    id: inquiry.id,
    name: inquiry.name,
    email: inquiry.email,
    phone: inquiry.phone || "",
    subject: inquiry.subject,
    message: inquiry.message,
    isRead: inquiry.isRead,
    readAt: inquiry.readAt,
    createdAt: inquiry.createdAt,
    status: inquiry.status
  });
}

export async function updateInquiryStatus(req, res) {
  const inquiry = await Inquiry.findById(req.params.id);
  if (!inquiry) {
    throw new ApiError(404, "Inquiry not found.");
  }
  const updates = [];
  if (req.body.status !== undefined) {
    inquiry.status = req.body.status;
    updates.push(`status=${inquiry.status}`);
  }
  if (req.body.isRead !== undefined) {
    inquiry.isRead = req.body.isRead;
    inquiry.readAt = req.body.isRead ? new Date() : null;
    updates.push(req.body.isRead ? "marked as read" : "marked as unread");
  }
  await inquiry.save();

  invalidateCachePrefix("stats:");
  await recordLog(
    "Admin action",
    req.user.name,
    `Updated inquiry "${inquiry.subject}" (${updates.join(", ")})`
  );
  res.json({ ok: true, isRead: inquiry.isRead, status: inquiry.status });
}

export async function deleteInquiry(req, res) {
  const inquiry = await Inquiry.findById(req.params.id);
  if (!inquiry) {
    throw new ApiError(404, "Inquiry not found.");
  }
  await Inquiry.deleteOne({ _id: inquiry._id });
  invalidateCachePrefix("stats:");
  await recordLog(
    "Admin action",
    req.user.name,
    `Deleted contact message from ${inquiry.email} (${inquiry.subject})`
  );
  res.json({ ok: true });
}

export async function listLogs(req, res) {
  const { q, type } = req.query;
  const { limit, skip } = parsePagination(req.query, 10);

  const filter = {};
  if (type && type !== "all") filter.type = type;
  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ type: regex }, { actor: regex }, { details: regex }];
  }

  const [logs, total] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ActivityLog.countDocuments(filter)
  ]);

  res.json({
    items: logs.map((l) => ({
      id: String(l._id),
      type: l.type,
      actor: l.actor,
      details: l.details,
      createdAt: l.createdAt
    })),
    total
  });
}

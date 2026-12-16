import PDFDocument from "pdfkit";
import { Certificate, Course, Enrollment, Quiz, QuizAttempt, User } from "../models/index.js";
import { countCourseLessons } from "../utils/courseModules.js";
import { recordLog } from "./logService.js";

async function nextCertId() {
  const latest = await Certificate.find({ certId: /^BX-\d+$/ })
    .select("certId")
    .lean();

  let maxNum = 20400;
  for (const item of latest) {
    const num = Number.parseInt(item.certId.slice(3), 10);
    if (Number.isFinite(num) && num >= maxNum) {
      maxNum = num + 1;
    }
  }
  return `BX-${maxNum}`;
}

export async function evaluateCertificateEligibility(studentId, courseDoc) {
  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseDoc._id
  }).lean();

  if (!enrollment) {
    return { eligible: false, reason: "Student is not enrolled in this course." };
  }

  const totalLessons = countCourseLessons(courseDoc);
  const requireAllLessons = courseDoc.completionRules?.requireAllLessons !== false;
  if (requireAllLessons && totalLessons > 0) {
    if ((enrollment.completedLessons?.length || 0) < totalLessons && enrollment.progress < 100) {
      return {
        eligible: false,
        reason: "Complete all lessons in the curriculum to unlock your certificate."
      };
    }
  } else if (enrollment.progress < 100) {
    return {
      eligible: false,
      reason: "Complete 100% of the course to unlock your certificate."
    };
  }

  const requireQuizPass = courseDoc.completionRules?.requireQuizPass !== false;
  if (requireQuizPass) {
    const quizzes = await Quiz.find({ course: courseDoc._id })
      .select("_id title passScore")
      .lean();

    if (quizzes.length > 0) {
      const attempts = await QuizAttempt.find({
        student: studentId,
        quiz: { $in: quizzes.map((q) => q._id) }
      })
        .select("quiz score total passed")
        .lean();

      for (const quiz of quizzes) {
        const passedAttempt = attempts.some(
          (a) =>
            String(a.quiz) === String(quiz._id) &&
            (a.passed === true || (a.total > 0 && (a.score / a.total) * 100 >= quiz.passScore))
        );
        if (!passedAttempt) {
          return {
            eligible: false,
            reason: `Pass "${quiz.title}" (${quiz.passScore}% required) to earn your certificate.`
          };
        }
      }
    }
  }

  return { eligible: true, reason: "" };
}

export async function checkAndIssueCertificate(studentId, courseOrId, studentNameHint = "") {
  const course =
    courseOrId && courseOrId.title
      ? courseOrId
      : await Course.findById(courseOrId).populate("instructor", "name").lean();

  if (!course) {
    return { issued: false, certificate: null, reason: "Course not found." };
  }

  const existing = await Certificate.findOne({ student: studentId, course: course._id });
  if (existing) {
    // Revoked certificates never auto-restore; never create duplicates.
    return {
      issued: false,
      certificate: existing,
      reason: existing.status === "revoked" ? "Certificate was revoked." : ""
    };
  }

  const eligibility = await evaluateCertificateEligibility(studentId, course);
  if (!eligibility.eligible) {
    return { issued: false, certificate: null, reason: eligibility.reason };
  }

  let studentName = studentNameHint;
  if (!studentName) {
    const stu = await User.findById(studentId).select("name").lean();
    studentName = stu?.name || "BridgeX Student";
  }

  let instructorName = course.instructor?.name || "";
  if (!instructorName && course.instructor) {
    const inst = await User.findById(course.instructor).select("name").lean();
    instructorName = inst?.name || "BridgeX Instructor";
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const certId = await nextCertId();
    try {
      const created = await Certificate.create({
        certId,
        student: studentId,
        course: course._id,
        studentName,
        courseTitle: course.title,
        instructorName: instructorName || "BridgeX Instructor",
        issuedAt: new Date(),
        status: "valid"
      });
      await recordLog(
        "Certificate generation",
        studentName,
        `Certificate ${certId} issued for ${course.title}`
      );
      return { issued: true, certificate: created, reason: "" };
    } catch (err) {
      if (err.code === 11000) {
        const raced = await Certificate.findOne({ student: studentId, course: course._id });
        if (raced) return { issued: false, certificate: raced, reason: "" };
        continue;
      }
      throw err;
    }
  }

  throw new Error("Unable to generate unique certificate ID.");
}

export async function ensureCertificateForCompletion(
  studentId,
  courseId,
  studentName,
  _courseTitle
) {
  const result = await checkAndIssueCertificate(studentId, courseId, studentName);
  return result.certificate;
}

export function buildCertificatePdfBuffer({
  certId,
  studentName,
  courseTitle,
  instructorName,
  issuedAt
}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      layout: "landscape",
      margin: 40
    });

    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const w = doc.page.width;
    const h = doc.page.height;

    // Cream background
    doc.rect(0, 0, w, h).fill("#F2EFE7");

    // Outer & inner decorative borders
    doc
      .lineWidth(6)
      .strokeColor("#3368A0")
      .rect(24, 24, w - 48, h - 48)
      .stroke();

    doc
      .lineWidth(1.5)
      .strokeColor("#66A3BF")
      .rect(36, 36, w - 72, h - 72)
      .stroke();

    // Top accent bar
    doc.rect(36, 36, w - 72, 14).fill("#3368A0");

    // Brand header
    doc
      .fillColor("#3368A0")
      .font("Helvetica-Bold")
      .fontSize(26)
      .text("BridgeX", 0, 74, { align: "center" });

    doc
      .fillColor("#66A3BF")
      .font("Helvetica")
      .fontSize(11)
      .text("TECHNOLOGY LEARNING PLATFORM", 0, 106, {
        align: "center",
        characterSpacing: 3
      });

    // Title
    doc
      .fillColor("#172B3D")
      .font("Helvetica-Bold")
      .fontSize(34)
      .text("CERTIFICATE OF COMPLETION", 0, 145, { align: "center" });

    doc
      .fillColor("#5d6b7a")
      .font("Helvetica")
      .fontSize(14)
      .text("This certifies that", 0, 200, { align: "center" });

    // Student Name
    doc
      .fillColor("#3368A0")
      .font("Helvetica-Bold")
      .fontSize(30)
      .text(studentName || "BridgeX Student", 60, 232, {
        width: w - 120,
        align: "center"
      });

    // Divider under name
    doc
      .lineWidth(1)
      .strokeColor("#C8DFDB")
      .moveTo(w * 0.25, 276)
      .lineTo(w * 0.75, 276)
      .stroke();

    doc
      .fillColor("#5d6b7a")
      .font("Helvetica")
      .fontSize(14)
      .text("has successfully completed all curriculum and assessment requirements for", 60, 294, {
        width: w - 120,
        align: "center"
      });

    // Course Title
    doc
      .fillColor("#172B3D")
      .font("Helvetica-Bold")
      .fontSize(24)
      .text(courseTitle || "BridgeX Course", 60, 326, {
        width: w - 120,
        align: "center"
      });

    // Seal badge on right-bottom area
    const sealX = w / 2;
    const sealY = 415;
    doc.circle(sealX, sealY, 32).fill("#C8DFDB");
    doc.circle(sealX, sealY, 26).lineWidth(2).strokeColor("#3368A0").stroke();
    doc
      .fillColor("#3368A0")
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("VERIFIED", sealX - 30, sealY - 5, { width: 60, align: "center" });

    // Footer metadata columns
    const dateStr = new Date(issuedAt || Date.now()).toLocaleDateString("en-US", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });

    // Left: Instructor
    doc
      .fillColor("#172B3D")
      .font("Helvetica-Bold")
      .fontSize(13)
      .text(instructorName || "BridgeX Faculty", 80, 465, { width: 220, align: "center" });
    doc
      .lineWidth(1)
      .strokeColor("#66A3BF")
      .moveTo(100, 486)
      .lineTo(280, 486)
      .stroke();
    doc
      .fillColor("#5d6b7a")
      .font("Helvetica")
      .fontSize(10)
      .text("Course Instructor", 80, 492, { width: 220, align: "center" });

    // Center: Credential ID
    doc
      .fillColor("#3368A0")
      .font("Helvetica-Bold")
      .fontSize(12)
      .text(`Credential ID: ${certId}`, w / 2 - 120, 470, {
        width: 240,
        align: "center"
      });
    doc
      .fillColor("#5d6b7a")
      .font("Helvetica")
      .fontSize(10)
      .text("Verify at BridgeX Certificate Portal", w / 2 - 120, 490, {
        width: 240,
        align: "center"
      });

    // Right: Date
    doc
      .fillColor("#172B3D")
      .font("Helvetica-Bold")
      .fontSize(13)
      .text(dateStr, w - 300, 465, { width: 220, align: "center" });
    doc
      .lineWidth(1)
      .strokeColor("#66A3BF")
      .moveTo(w - 280, 486)
      .lineTo(w - 100, 486)
      .stroke();
    doc
      .fillColor("#5d6b7a")
      .font("Helvetica")
      .fontSize(10)
      .text("Date of Issue", w - 300, 492, { width: 220, align: "center" });

    doc.end();
  });
}

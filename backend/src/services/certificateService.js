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

function drawFourPointStar(doc, cx, cy, outerR, innerR) {
  const pts = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r]);
  }
  doc.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) {
    doc.lineTo(pts[i][0], pts[i][1]);
  }
  doc.closePath();
}

function drawAwardMedal(doc, cx, cy) {
  // Navy & gold ribbons below the medal
  doc
    .save()
    .fillColor("#04246B")
    .moveTo(cx - 24, cy + 16)
    .lineTo(cx - 33, cy + 56)
    .lineTo(cx - 19, cy + 48)
    .lineTo(cx - 8, cy + 58)
    .lineTo(cx - 4, cy + 18)
    .closePath()
    .fill();

  doc
    .fillColor("#04246B")
    .moveTo(cx + 4, cy + 18)
    .lineTo(cx + 8, cy + 58)
    .lineTo(cx + 19, cy + 48)
    .lineTo(cx + 33, cy + 56)
    .lineTo(cx + 24, cy + 16)
    .closePath()
    .fill();

  // Subtle gold ribbon edges
  doc
    .lineWidth(1)
    .strokeColor("#D4AF37")
    .moveTo(cx - 24, cy + 18)
    .lineTo(cx - 31, cy + 52)
    .moveTo(cx + 24, cy + 18)
    .lineTo(cx + 31, cy + 52)
    .stroke();

  // Scalloped gold medal rim
  const teeth = 24;
  for (let i = 0; i < teeth; i += 1) {
    const angle = (i * Math.PI * 2) / teeth;
    const tx = cx + Math.cos(angle) * 34;
    const ty = cy + Math.sin(angle) * 34;
    doc.circle(tx, ty, 4.5).fill("#C69B3A");
  }

  doc.circle(cx, cy, 34).fill("#D9B24C");
  doc.circle(cx, cy, 30).lineWidth(1.5).strokeColor("#9E7722").stroke();
  doc.circle(cx, cy, 26).fill("#063A7D");
  doc.circle(cx, cy, 22).lineWidth(1).strokeColor("#E5C567").stroke();

  // Laurel wreath ticks inside the navy medal face
  for (let i = -3; i <= 3; i += 1) {
    const ly = cy + i * 4.5;
    const lxOffset = 15 - Math.abs(i) * 1.4;
    doc
      .save()
      .fillColor("#E5C567")
      .circle(cx - lxOffset, ly, 1.8)
      .fill()
      .circle(cx + lxOffset, ly, 1.8)
      .fill()
      .restore();
  }
  doc.restore();
}

export function buildCertificatePdfBuffer({
  certId,
  studentName,
  courseTitle,
  instructorName,
  issuedAt,
  signatories
}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      layout: "landscape",
      margin: 0
    });

    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const w = doc.page.width; // ~841.89
    const h = doc.page.height; // ~595.28
    const headerH = 112;
    const rightW = 108;
    const rightX = w - rightW;

    const sig = {
      leftName: signatories?.leftName || "Shyamjith",
      leftTitle: signatories?.leftTitle || "Chief Executive Officer",
      rightName: signatories?.rightName || "Muhammed Souban",
      rightTitle: signatories?.rightTitle || "Managing Director",
      organizationName: signatories?.organizationName || "BridgeX Learning",
      websiteUrl: signatories?.websiteUrl || "bridgex.com"
    };

    // 1. Deep navy canvas background (#04246B)
    doc.rect(0, 0, w, h).fill("#04246B");

    // 2. White central content card (flush left & bottom, rounded top-left & bottom-right)
    const tlR = 34;
    const brR = 46;
    doc
      .save()
      .fillColor("#FFFFFF")
      .moveTo(0, headerH + tlR)
      .quadraticCurveTo(0, headerH, tlR, headerH)
      .lineTo(rightX, headerH)
      .lineTo(rightX, h - brR)
      .quadraticCurveTo(rightX, h, rightX - brR, h)
      .lineTo(0, h)
      .closePath()
      .fill()
      .restore();

    // 3. Top-left BridgeX logo mark on navy header
    doc
      .fillColor("#FFFFFF")
      .font("Helvetica-Bold")
      .fontSize(26)
      .text("BridgeX", 46, 40, { lineBreak: false });

    // 4. Top-right geometric header mosaic
    // Cyan circle & yellow square cluster
    doc.save();
    doc.rect(rightX - 270, 0, 270, headerH).clip();
    doc.circle(rightX - 216, 40, 44).fill("#58B8EB");
    doc.rect(rightX - 216, 40, 44, 44).fill("#04246B");
    doc.rect(rightX - 216, 40, 74, 72).fill("#FFD100");
    // Bold orange ring
    doc.circle(rightX - 88, 56, 56).fill("#F57C00");
    doc.circle(rightX - 88, 56, 22).fill("#04246B");
    doc.restore();

    // Top-right corner square (w - 108 .. w, 0 .. 112): yellow square + navy circle + yellow 4-pt star
    doc.save();
    doc.rect(rightX, 0, rightW, headerH).clip();
    doc.rect(rightX, 0, rightW, headerH).fill("#FFD100");
    doc.circle(rightX + rightW / 2, headerH / 2, 54).fill("#04246B");
    doc.fillColor("#FFD100");
    drawFourPointStar(doc, rightX + rightW / 2, headerH / 2, 40, 14);
    doc.fill();
    doc.restore();

    // 5. Right vertical decorative panel (x: rightX .. w, y: headerH .. h)
    doc.save();
    doc.rect(rightX, headerH, rightW, h - headerH).clip();

    // Upper cyan dome
    doc.circle(rightX + rightW / 2, headerH + 62, 54).fill("#58B8EB");
    doc.rect(rightX, headerH + 62, rightW, 60).fill("#04246B");

    // Yellow dome + orange/navy striped pill
    doc.circle(rightX + rightW / 2, headerH + 124, 54).fill("#FFD100");
    const stripeTop = headerH + 124;
    const stripeBottom = headerH + 244;
    doc.rect(rightX, stripeTop, rightW, stripeBottom - stripeTop).fill("#04246B");
    for (let sy = stripeTop + 6; sy < stripeBottom; sy += 18) {
      doc.rect(rightX, sy, rightW, 9).fill("#F57C00");
    }

    // Bottom cyan U-arch
    doc.circle(rightX + rightW / 2, stripeBottom, 54).fill("#58B8EB");
    doc.circle(rightX + rightW / 2, stripeBottom, 25).fill("#04246B");
    doc.rect(rightX, stripeBottom - 54, rightW, 54).fill("#04246B");
    // Re-draw stripes cleanly on top of the upper mask edge
    for (let sy = stripeTop + 6; sy < stripeBottom; sy += 18) {
      doc.rect(rightX, sy, rightW, 9).fill("#F57C00");
    }

    // Vertical website text near bottom right
    const vertX = rightX + rightW / 2 - 5;
    const vertY = h - 55;
    doc
      .save()
      .translate(vertX, vertY)
      .rotate(-90)
      .fillColor("#FFFFFF")
      .font("Helvetica")
      .fontSize(11)
      .text(sig.websiteUrl, 0, 0, { lineBreak: false })
      .restore();

    doc.restore();

    // 6. Main white content typography (aligned left as in reference)
    const contentX = 56;
    const contentW = rightX - contentX - 46;

    doc
      .fillColor("#2B3990")
      .font("Helvetica-Bold")
      .fontSize(46)
      .text("CERTIFICATE", contentX, 168, {
        width: contentW,
        characterSpacing: 1,
        lineBreak: false
      });

    doc
      .fillColor("#F57C00")
      .font("Helvetica")
      .fontSize(17)
      .text("OF COMPLETION", contentX + 2, 222, {
        width: contentW,
        characterSpacing: 1.5,
        lineBreak: false
      });

    // Thin divider rule & gold/blue award medal on the right of the rule
    const lineY = 266;
    const medalCx = rightX - 96;
    doc
      .lineWidth(0.9)
      .strokeColor("#9CA3AF")
      .moveTo(contentX, lineY)
      .lineTo(medalCx - 42, lineY)
      .stroke();

    drawAwardMedal(doc, medalCx, lineY + 4);

    // Presented to
    doc
      .fillColor("#1F2430")
      .font("Helvetica")
      .fontSize(12.5)
      .text("THIS CERTIFICATE IS PROUDLY PRESENTED TO", contentX, 306, {
        width: contentW,
        lineBreak: false
      });

    // Dynamic Student Name (scales smoothly if very long)
    const cleanName = String(studentName || "BridgeX Student").trim();
    const nameFontSize = cleanName.length > 26 ? 26 : cleanName.length > 18 ? 30 : 35;
    doc
      .fillColor("#141B38")
      .font("Helvetica-Bold")
      .fontSize(nameFontSize)
      .text(cleanName, contentX, 330, {
        width: contentW - 110,
        lineBreak: false
      });

    // Completion text
    const safeCourse = String(courseTitle || "BridgeX Course").trim();
    const bodyText =
      `For successfully completing the ${safeCourse} at ${sig.organizationName}, ` +
      "recognizing your dedication, commitment, and enthusiasm towards learning and " +
      "professional growth. Congratulations on your achievement!";

    doc
      .fillColor("#2D3342")
      .font("Helvetica")
      .fontSize(12.5)
      .text(bodyText, contentX, 384, {
        width: contentW - 90,
        lineGap: 3
      });

    // Two configurable signature columns
    const sigY = 486;
    doc
      .fillColor("#141B38")
      .font("Helvetica-Bold")
      .fontSize(13)
      .text(sig.leftName, contentX, sigY, { width: 220, lineBreak: false });
    doc
      .fillColor("#4B5563")
      .font("Helvetica")
      .fontSize(11)
      .text(sig.leftTitle, contentX, sigY + 18, { width: 220, lineBreak: false });

    const rightSigX = contentX + 270;
    doc
      .fillColor("#141B38")
      .font("Helvetica-Bold")
      .fontSize(13)
      .text(sig.rightName, rightSigX, sigY, { width: 240, lineBreak: false });
    doc
      .fillColor("#4B5563")
      .font("Helvetica")
      .fontSize(11)
      .text(sig.rightTitle, rightSigX, sigY + 18, { width: 240, lineBreak: false });

    // Subtle footer metadata (ID, issue date, instructor)
    const dateStr = new Date(issuedAt || Date.now()).toLocaleDateString("en-US", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
    const metaLine = [
      `Certificate ID: ${certId}`,
      `Issued: ${dateStr}`,
      instructorName ? `Instructor: ${instructorName}` : ""
    ]
      .filter(Boolean)
      .join("   |   ");

    doc
      .fillColor("#64748B")
      .font("Helvetica")
      .fontSize(9)
      .text(metaLine, contentX, h - 30, {
        width: contentW,
        lineBreak: false
      });

    doc.end();
  });
}

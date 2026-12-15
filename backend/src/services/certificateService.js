import { Certificate } from "../models/Certificate.js";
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

export async function ensureCertificateForCompletion(
  studentId,
  courseId,
  studentName,
  courseTitle
) {
  const existing = await Certificate.findOne({ student: studentId, course: courseId });
  if (existing) {
    // Revoked certificates never auto-restore.
    return existing;
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const certId = await nextCertId();
    try {
      const created = await Certificate.create({
        certId,
        student: studentId,
        course: courseId,
        issuedAt: new Date(),
        status: "valid"
      });
      await recordLog(
        "Certificate generation",
        studentName,
        `Certificate ${certId} issued for ${courseTitle}`
      );
      return created;
    } catch (err) {
      if (err.code === 11000) {
        const raced = await Certificate.findOne({ student: studentId, course: courseId });
        if (raced) return raced;
        continue;
      }
      throw err;
    }
  }

  throw new Error("Unable to generate unique certificate ID.");
}

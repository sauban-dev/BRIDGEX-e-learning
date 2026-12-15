import { logger } from "../utils/logger.js";
import { Settings } from "../models/Settings.js";

/**
 * Notification service stub.
 * Email delivery is intentionally out of scope; this records intent when enabled.
 */
export const notificationService = {
  async notify({ to, subject, event }) {
    const settings = await Settings.getPlatformSettings();
    if (!settings.emailNotifications) {
      return { sent: false, reason: "disabled" };
    }
    // TODO: integrate SMTP / transactional email provider when configured.
    logger.debug({ to, subject, event }, "Notification queued (stub)");
    return { sent: false, stub: true };
  }
};

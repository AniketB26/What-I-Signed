import cron from 'node-cron';
import Alert from '../models/Alert.js';
import logger from '../utils/logger.js';

/**
 * Check for upcoming alerts due within 14 days and mark them as fired.
 * Invoked by Vercel Cron (`/api/cron/alerts`) in production and `node-cron` locally.
 * @returns {Promise<{ processed: number }>}
 */
export const runAlertCheck = async () => {
  logger.info('Running daily alert check...');

  const now = new Date();
  const fourteenDaysFromNow = new Date(now);
  fourteenDaysFromNow.setDate(fourteenDaysFromNow.getDate() + 14);

  const dueAlerts = await Alert.findDueAlerts(now, fourteenDaysFromNow);

  if (dueAlerts.length === 0) {
    logger.info('No alerts due in the next 14 days');
    return { processed: 0 };
  }

  logger.info(`Found ${dueAlerts.length} alerts to process`);

  for (const alert of dueAlerts) {
    const userName = alert.userId?.name || 'User';
    const userEmail = alert.userId?.email || 'unknown';
    const docName = alert.documentId?.originalName || 'Unknown Document';
    const dueTime = alert.dueDate ? new Date(alert.dueDate).getTime() : now.getTime();
    const daysUntilDue = Math.ceil((dueTime - now.getTime()) / (1000 * 60 * 60 * 24));

    logger.info('Alert due', {
      alertId: alert._id,
      type: alert.alertType,
      severity: alert.severity,
      user: userName,
      email: userEmail,
      document: docName,
      message: alert.message,
      dueDate: alert.dueDate,
      daysUntilDue,
    });

    await Alert.findByIdAndUpdate(alert._id, { fired: true });
  }

  logger.info(`Processed ${dueAlerts.length} alerts`);
  return { processed: dueAlerts.length };
};

/**
 * Start the daily alert cron job for long-running Node servers.
 * Runs every day at 9:00 AM to check for upcoming alerts.
 */
export const startAlertCron = () => {
  cron.schedule('0 9 * * *', async () => {
    try {
      await runAlertCheck();
    } catch (error) {
      logger.error('Alert cron job failed', { error: error.message });
    }
  });

  logger.info('Alert cron job scheduled: daily at 9:00 AM');
};

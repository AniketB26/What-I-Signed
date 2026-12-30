import 'dotenv/config';
import app from './app.js';
import connectDB, { closeDB } from './config/db.js';
import { startAlertCron } from './jobs/alert.job.js';
import logger from './utils/logger.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Initialize Turso or local SQLite/libSQL database and run schema migrations
    await connectDB();

    // Start alert cron for long-running Node servers
    startAlertCron();

    // Start Express server
    const server = app.listen(PORT, '0.0.0.0', () => {
      logger.info(`Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
    });

    // ── Graceful shutdown ──
    const gracefulShutdown = async (signal) => {
      logger.info(`${signal} received. Shutting down gracefully...`);

      server.close(async () => {
        logger.info('HTTP server closed');

        try {
          await closeDB();
          logger.info('Database connection closed');
        } catch (err) {
          logger.error('Error closing database', { error: err.message });
        }

        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        logger.error('Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start server', { error: error.message, stack: error.stack });
    process.exit(1);
  }
};

startServer();

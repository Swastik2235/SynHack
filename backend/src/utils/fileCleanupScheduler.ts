import fileService from '../services/fileService.js';

/**
 * File cleanup scheduler
 * Runs periodic cleanup tasks for file management
 */
class FileCleanupScheduler {
  private cleanupInterval: NodeJS.Timeout | null = null;
  private retentionInterval: NodeJS.Timeout | null = null;

  /**
   * Start the cleanup scheduler
   */
  start(): void {
    console.log('Starting file cleanup scheduler...');

    // Run cleanup every 24 hours (delete files older than 30 days)
    this.cleanupInterval = setInterval(
      async () => {
        try {
          console.log('Running scheduled file cleanup...');
          await fileService.cleanupOldFiles(30 * 24 * 60 * 60 * 1000); // 30 days
          console.log('Scheduled file cleanup completed');
        } catch (error) {
          console.error('Error in scheduled file cleanup:', error);
        }
      },
      24 * 60 * 60 * 1000
    ); // Run every 24 hours

    // Run retention policy enforcement every 7 days (delete files older than 90 days)
    this.retentionInterval = setInterval(
      async () => {
        try {
          console.log('Running scheduled retention policy enforcement...');
          const result = await fileService.enforceRetentionPolicy(90); // 90 days
          console.log(
            `Retention policy enforced: ${result.deletedCount} files deleted, ${result.freedSpace} bytes freed`
          );
        } catch (error) {
          console.error('Error in scheduled retention policy enforcement:', error);
        }
      },
      7 * 24 * 60 * 60 * 1000
    ); // Run every 7 days

    // Run initial cleanup after 1 minute
    setTimeout(async () => {
      try {
        console.log('Running initial file cleanup...');
        await fileService.cleanupOldFiles(30 * 24 * 60 * 60 * 1000);
        console.log('Initial file cleanup completed');
      } catch (error) {
        console.error('Error in initial file cleanup:', error);
      }
    }, 60 * 1000); // 1 minute
  }

  /**
   * Stop the cleanup scheduler
   */
  stop(): void {
    console.log('Stopping file cleanup scheduler...');

    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }

    if (this.retentionInterval) {
      clearInterval(this.retentionInterval);
      this.retentionInterval = null;
    }

    console.log('File cleanup scheduler stopped');
  }

  /**
   * Run cleanup manually
   */
  async runCleanup(): Promise<void> {
    try {
      console.log('Running manual file cleanup...');
      await fileService.cleanupOldFiles(30 * 24 * 60 * 60 * 1000);
      console.log('Manual file cleanup completed');
    } catch (error) {
      console.error('Error in manual file cleanup:', error);
      throw error;
    }
  }

  /**
   * Run retention policy enforcement manually
   */
  async runRetentionPolicy(retentionDays: number = 90): Promise<{
    deletedCount: number;
    freedSpace: number;
  }> {
    try {
      console.log('Running manual retention policy enforcement...');
      const result = await fileService.enforceRetentionPolicy(retentionDays);
      console.log(
        `Manual retention policy enforced: ${result.deletedCount} files deleted, ${result.freedSpace} bytes freed`
      );
      return result;
    } catch (error) {
      console.error('Error in manual retention policy enforcement:', error);
      throw error;
    }
  }

  /**
   * Get storage statistics
   */
  async getStorageStats(): Promise<any> {
    try {
      return await fileService.getStorageStats();
    } catch (error) {
      console.error('Error getting storage stats:', error);
      throw error;
    }
  }
}

export default new FileCleanupScheduler();

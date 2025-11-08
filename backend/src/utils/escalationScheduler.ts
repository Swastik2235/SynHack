import escalationService from '../services/escalationService.js';

/**
 * Escalation scheduler utility for running periodic escalation checks
 */
class EscalationScheduler {
  private intervalId: NodeJS.Timeout | null = null;
  private isRunning = false;
  private intervalMinutes = 5; // Check every 5 minutes by default

  /**
   * Start the escalation scheduler
   */
  start(intervalMinutes: number = 5): void {
    if (this.isRunning) {
      console.log('Escalation scheduler is already running');
      return;
    }

    this.intervalMinutes = intervalMinutes;
    this.isRunning = true;

    console.log(`Starting escalation scheduler with ${intervalMinutes} minute intervals`);

    // Run immediately on start
    this.runEscalationCheck();

    // Schedule periodic runs
    this.intervalId = setInterval(() => {
      this.runEscalationCheck();
    }, intervalMinutes * 60 * 1000);
  }

  /**
   * Stop the escalation scheduler
   */
  stop(): void {
    if (!this.isRunning) {
      console.log('Escalation scheduler is not running');
      return;
    }

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.isRunning = false;
    console.log('Escalation scheduler stopped');
  }

  /**
   * Check if scheduler is running
   */
  getStatus(): { isRunning: boolean; intervalMinutes: number } {
    return {
      isRunning: this.isRunning,
      intervalMinutes: this.intervalMinutes,
    };
  }

  /**
   * Run escalation check manually
   */
  async runEscalationCheck(): Promise<void> {
    try {
      console.log('Running escalation check...');
      const startTime = Date.now();

      const events = await escalationService.checkTimeBasedEscalation();

      const duration = Date.now() - startTime;
      console.log(`Escalation check completed in ${duration}ms. Processed ${events.length} escalation events.`);

      if (events.length > 0) {
        console.log('Escalation events triggered:', events.map(e => ({
          complaintId: e.complaintId,
          ruleId: e.ruleId,
          reason: e.reason,
        })));
      }
    } catch (error) {
      console.error('Error during escalation check:', error);
    }
  }

  /**
   * Update scheduler interval
   */
  updateInterval(intervalMinutes: number): void {
    if (intervalMinutes < 1) {
      throw new Error('Interval must be at least 1 minute');
    }

    const wasRunning = this.isRunning;
    
    if (wasRunning) {
      this.stop();
    }

    if (wasRunning) {
      this.start(intervalMinutes);
    } else {
      this.intervalMinutes = intervalMinutes;
    }

    console.log(`Escalation scheduler interval updated to ${intervalMinutes} minutes`);
  }
}

// Export singleton instance
export default new EscalationScheduler();
/**
 * Error tracking and monitoring utilities
 */

import logger from './logger.js';
import { AppError } from './errors.js';

export interface ErrorMetrics {
  errorCount: number;
  errorsByType: Map<string, number>;
  errorsByEndpoint: Map<string, number>;
  lastErrors: Array<{
    timestamp: Date;
    type: string;
    message: string;
    endpoint?: string | undefined;
    userId?: string | undefined;
  }>;
}

class ErrorTracker {
  private metrics: ErrorMetrics = {
    errorCount: 0,
    errorsByType: new Map(),
    errorsByEndpoint: new Map(),
    lastErrors: [],
  };

  private readonly MAX_LAST_ERRORS = 100;

  /**
   * Track an error occurrence
   */
  trackError(
    error: Error,
    context?: {
      endpoint?: string | undefined;
      userId?: string | undefined;
      correlationId?: string | undefined;
    }
  ): void {
    this.metrics.errorCount++;

    // Track by error type
    const errorType = error.name || 'UnknownError';
    this.metrics.errorsByType.set(
      errorType,
      (this.metrics.errorsByType.get(errorType) || 0) + 1
    );

    // Track by endpoint
    if (context?.endpoint) {
      this.metrics.errorsByEndpoint.set(
        context.endpoint,
        (this.metrics.errorsByEndpoint.get(context.endpoint) || 0) + 1
      );
    }

    // Add to last errors (keep only last N)
    this.metrics.lastErrors.unshift({
      timestamp: new Date(),
      type: errorType,
      message: error.message,
      endpoint: context?.endpoint,
      userId: context?.userId,
    });

    if (this.metrics.lastErrors.length > this.MAX_LAST_ERRORS) {
      this.metrics.lastErrors = this.metrics.lastErrors.slice(0, this.MAX_LAST_ERRORS);
    }

    // Log error metrics periodically
    if (this.metrics.errorCount % 10 === 0) {
      this.logMetrics();
    }
  }

  /**
   * Get current error metrics
   */
  getMetrics(): ErrorMetrics {
    return {
      ...this.metrics,
      errorsByType: new Map(this.metrics.errorsByType),
      errorsByEndpoint: new Map(this.metrics.errorsByEndpoint),
      lastErrors: [...this.metrics.lastErrors],
    };
  }

  /**
   * Get error rate for a specific time window
   */
  getErrorRate(windowMinutes: number = 5): number {
    const cutoffTime = new Date(Date.now() - windowMinutes * 60 * 1000);
    const recentErrors = this.metrics.lastErrors.filter(
      (e) => e.timestamp >= cutoffTime
    );
    return recentErrors.length / windowMinutes; // Errors per minute
  }

  /**
   * Check if error rate is above threshold
   */
  isErrorRateHigh(threshold: number = 10, windowMinutes: number = 5): boolean {
    return this.getErrorRate(windowMinutes) > threshold;
  }

  /**
   * Get most common errors
   */
  getMostCommonErrors(limit: number = 10): Array<{ type: string; count: number }> {
    return Array.from(this.metrics.errorsByType.entries())
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  /**
   * Get most problematic endpoints
   */
  getMostProblematicEndpoints(limit: number = 10): Array<{ endpoint: string; count: number }> {
    return Array.from(this.metrics.errorsByEndpoint.entries())
      .map(([endpoint, count]) => ({ endpoint, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  /**
   * Reset metrics
   */
  resetMetrics(): void {
    this.metrics = {
      errorCount: 0,
      errorsByType: new Map(),
      errorsByEndpoint: new Map(),
      lastErrors: [],
    };
    logger.info('Error metrics reset');
  }

  /**
   * Log current metrics
   */
  private logMetrics(): void {
    logger.info('Error metrics summary', {
      totalErrors: this.metrics.errorCount,
      errorRate: `${this.getErrorRate().toFixed(2)} errors/min`,
      topErrors: this.getMostCommonErrors(5),
      topEndpoints: this.getMostProblematicEndpoints(5),
    });
  }

  /**
   * Check if error should trigger alert
   */
  shouldTriggerAlert(error: Error): boolean {
    // Trigger alert for non-operational errors
    if (!(error instanceof AppError)) {
      return true;
    }

    // Trigger alert if error rate is high
    if (this.isErrorRateHigh()) {
      return true;
    }

    // Trigger alert for critical errors
    if (error instanceof AppError && error.statusCode >= 500) {
      return true;
    }

    return false;
  }

  /**
   * Send alert for critical errors
   */
  async sendAlert(error: Error, context?: any): Promise<void> {
    logger.error('CRITICAL ERROR ALERT', {
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
      },
      context,
      metrics: {
        totalErrors: this.metrics.errorCount,
        errorRate: this.getErrorRate(),
      },
    });

    // TODO: Integrate with external alerting service (e.g., PagerDuty, Slack)
    // This is a placeholder for future integration
  }
}

export const errorTracker = new ErrorTracker();

/**
 * Middleware to track errors
 */
export function trackErrorMiddleware(
  error: Error,
  endpoint?: string | undefined,
  userId?: string | undefined,
  correlationId?: string | undefined
): void {
  errorTracker.trackError(error, { 
    endpoint: endpoint || undefined, 
    userId: userId || undefined, 
    correlationId: correlationId || undefined 
  });

  // Send alert if necessary
  if (errorTracker.shouldTriggerAlert(error)) {
    errorTracker.sendAlert(error, { endpoint, userId, correlationId });
  }
}

export default errorTracker;

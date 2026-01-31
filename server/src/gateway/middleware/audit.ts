import { AuditLogEntry } from '../../shared/types.js';

/**
 * Audit logger for recording all AI interactions
 * Currently logs to console, can be extended to file or external service
 */
export class AuditLogger {
  /**
   * Log a chat interaction
   */
  logInteraction(entry: AuditLogEntry): void {
    const logData = {
      timestamp: entry.timestamp.toISOString(),
      userId: entry.userId,
      sessionId: entry.sessionId,
      userMessage: this.truncateMessage(entry.userMessage),
      agentResponse: this.truncateMessage(entry.agentResponse),
      toolsCalled: entry.toolsCalled,
      executionTimeMs: entry.executionTimeMs,
      error: entry.error,
    };

    console.log('[AUDIT]', JSON.stringify(logData));

    // TODO Phase 5: Write to persistent storage (file, database, or external logging service)
  }

  /**
   * Log an error
   */
  logError(
    userId: string,
    sessionId: string,
    error: Error | string,
    context?: Record<string, any>
  ): void {
    const errorMessage = error instanceof Error ? error.message : error;
    const stackTrace = error instanceof Error ? error.stack : undefined;

    console.error(
      '[AUDIT ERROR]',
      JSON.stringify({
        timestamp: new Date().toISOString(),
        userId,
        sessionId,
        error: errorMessage,
        stack: stackTrace,
        context,
      })
    );
  }

  /**
   * Log a tool execution
   */
  logToolExecution(
    userId: string,
    sessionId: string,
    toolName: string,
    success: boolean,
    executionTimeMs: number,
    error?: string
  ): void {
    console.log(
      '[AUDIT TOOL]',
      JSON.stringify({
        timestamp: new Date().toISOString(),
        userId,
        sessionId,
        toolName,
        success,
        executionTimeMs,
        error,
      })
    );
  }

  /**
   * Truncate long messages for logging
   */
  private truncateMessage(message: string, maxLength: number = 200): string {
    if (message.length <= maxLength) {
      return message;
    }
    return message.substring(0, maxLength) + '...';
  }
}

// Singleton instance
export const auditLogger = new AuditLogger();

import { v4 as uuidv4 } from 'uuid';
import { Session } from '../../shared/types.js';
import { config } from '../../shared/config.js';

/**
 * In-memory session storage
 * TODO: Migrate to Redis in Phase 4
 */
const sessions = new Map<string, Session>();
const userSessions = new Map<string, Set<string>>(); // userId -> Set of session IDs

/**
 * Session Manager
 * Handles creation, retrieval, update, and deletion of conversation sessions
 */
export class SessionManager {
  /**
   * Create a new session for a user
   */
  createSession(userId: string): Session {
    const sessionId = uuidv4();
    const session: Session = {
      id: sessionId,
      userId,
      createdAt: new Date(),
      lastAccessedAt: new Date(),
      agentState: {},
      metadata: {},
    };

    sessions.set(sessionId, session);

    // Track user sessions
    if (!userSessions.has(userId)) {
      userSessions.set(userId, new Set());
    }
    userSessions.get(userId)!.add(sessionId);

    // Enforce max sessions per user
    this.enforceSessionLimit(userId);

    console.log(
      `[SessionManager] Created session ${sessionId} for user ${userId}`
    );
    return session;
  }

  /**
   * Get session by ID
   */
  getSession(sessionId: string): Session | null {
    const session = sessions.get(sessionId);
    if (!session) {
      return null;
    }

    // Update last accessed time
    session.lastAccessedAt = new Date();
    sessions.set(sessionId, session);

    return session;
  }

  /**
   * Update session data
   */
  updateSession(sessionId: string, updates: Partial<Session>): Session | null {
    const session = sessions.get(sessionId);
    if (!session) {
      return null;
    }

    const updatedSession = {
      ...session,
      ...updates,
      lastAccessedAt: new Date(),
    };

    sessions.set(sessionId, updatedSession);
    console.log(`[SessionManager] Updated session ${sessionId}`);
    return updatedSession;
  }

  /**
   * Delete session
   */
  deleteSession(sessionId: string): boolean {
    const session = sessions.get(sessionId);
    if (!session) {
      return false;
    }

    // Remove from user sessions tracking
    const userSessionSet = userSessions.get(session.userId);
    if (userSessionSet) {
      userSessionSet.delete(sessionId);
      if (userSessionSet.size === 0) {
        userSessions.delete(session.userId);
      }
    }

    sessions.delete(sessionId);
    console.log(`[SessionManager] Deleted session ${sessionId}`);
    return true;
  }

  /**
   * List all sessions for a user
   */
  listUserSessions(userId: string): Session[] {
    const sessionIds = userSessions.get(userId);
    if (!sessionIds) {
      return [];
    }

    const userSessionsList: Session[] = [];
    for (const sessionId of sessionIds) {
      const session = sessions.get(sessionId);
      if (session) {
        userSessionsList.push(session);
      }
    }

    // Sort by last accessed time (most recent first)
    return userSessionsList.sort(
      (a, b) => b.lastAccessedAt.getTime() - a.lastAccessedAt.getTime()
    );
  }

  /**
   * Clean up expired sessions based on TTL
   */
  cleanupExpiredSessions(): number {
    const now = Date.now();
    const ttlMs = config.server.sessionTTL * 1000;
    let deletedCount = 0;

    for (const [sessionId, session] of sessions.entries()) {
      const age = now - session.lastAccessedAt.getTime();
      if (age > ttlMs) {
        this.deleteSession(sessionId);
        deletedCount++;
      }
    }

    if (deletedCount > 0) {
      console.log(
        `[SessionManager] Cleaned up ${deletedCount} expired sessions`
      );
    }

    return deletedCount;
  }

  /**
   * Enforce max sessions per user limit
   */
  private enforceSessionLimit(userId: string): void {
    const sessionIds = userSessions.get(userId);
    if (!sessionIds || sessionIds.size <= config.server.maxSessionsPerUser) {
      return;
    }

    // Get all user sessions sorted by last accessed time
    const userSessionsList = this.listUserSessions(userId);

    // Delete oldest sessions exceeding the limit
    const toDelete = userSessionsList.slice(config.server.maxSessionsPerUser);
    for (const session of toDelete) {
      this.deleteSession(session.id);
    }

    console.log(
      `[SessionManager] Enforced session limit for user ${userId}, deleted ${toDelete.length} old sessions`
    );
  }

  /**
   * Get total session count (for monitoring)
   */
  getSessionCount(): number {
    return sessions.size;
  }
}

// Singleton instance
export const sessionManager = new SessionManager();

// Start periodic cleanup
setInterval(() => {
  sessionManager.cleanupExpiredSessions();
}, 60000); // Every minute

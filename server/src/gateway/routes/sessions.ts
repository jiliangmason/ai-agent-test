import { Router, Request, Response } from 'express';
import { sessionManager } from '../services/session-manager.js';
import { requireAuth } from '../middleware/auth.js';

const router: Router = Router();

/**
 * GET /api/sessions
 * List all sessions for the current user
 */
router.get('/', (req: Request, res: Response) => {
  const userId = req.userId || 'default-user';

  try {
    const sessions = sessionManager.listUserSessions(userId);
    res.json({
      sessions: sessions.map((session) => ({
        id: session.id,
        createdAt: session.createdAt,
        lastAccessedAt: session.lastAccessedAt,
        metadata: session.metadata,
      })),
      count: sessions.length,
      success: true,
    });
  } catch (error) {
    console.error('[Sessions] Error listing sessions:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to list sessions',
      success: false,
    });
  }
});

/**
 * GET /api/sessions/:id
 * Get details for a specific session
 */
router.get('/:id', (req: Request, res: Response) => {
  const userId = req.userId || 'default-user';
  const sessionId = req.params.id;

  try {
    const session = sessionManager.getSession(sessionId);

    if (!session) {
      res.status(404).json({ error: 'Session not found', success: false });
      return;
    }

    // Verify session belongs to user
    if (session.userId !== userId) {
      res
        .status(403)
        .json({ error: 'Unauthorized access to session', success: false });
      return;
    }

    res.json({
      session: {
        id: session.id,
        userId: session.userId,
        createdAt: session.createdAt,
        lastAccessedAt: session.lastAccessedAt,
        agentState: session.agentState,
        metadata: session.metadata,
      },
      success: true,
    });
  } catch (error) {
    console.error('[Sessions] Error getting session:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get session',
      success: false,
    });
  }
});

/**
 * DELETE /api/sessions/:id
 * Delete a specific session
 */
router.delete('/:id', (req: Request, res: Response) => {
  const userId = req.userId || 'default-user';
  const sessionId = req.params.id;

  try {
    const session = sessionManager.getSession(sessionId);

    if (!session) {
      res.status(404).json({ error: 'Session not found', success: false });
      return;
    }

    // Verify session belongs to user
    if (session.userId !== userId) {
      res
        .status(403)
        .json({ error: 'Unauthorized access to session', success: false });
      return;
    }

    const deleted = sessionManager.deleteSession(sessionId);

    if (deleted) {
      res.json({ message: 'Session deleted successfully', success: true });
    } else {
      res
        .status(500)
        .json({ error: 'Failed to delete session', success: false });
    }
  } catch (error) {
    console.error('[Sessions] Error deleting session:', error);
    res.status(500).json({
      error:
        error instanceof Error ? error.message : 'Failed to delete session',
      success: false,
    });
  }
});

/**
 * GET /api/sessions/:id/history
 * Get conversation history for a session
 * TODO Phase 4: Retrieve from Redis/memory system
 */
router.get('/:id/history', (req: Request, res: Response) => {
  const userId = req.userId || 'default-user';
  const sessionId = req.params.id;

  try {
    const session = sessionManager.getSession(sessionId);

    if (!session) {
      res.status(404).json({ error: 'Session not found', success: false });
      return;
    }

    // Verify session belongs to user
    if (session.userId !== userId) {
      res
        .status(403)
        .json({ error: 'Unauthorized access to session', success: false });
      return;
    }

    // TODO Phase 4: Retrieve conversation history from Redis
    // For now, return empty or mock data
    res.json({
      sessionId,
      messages: [], // TODO: Get from Redis
      success: true,
    });
  } catch (error) {
    console.error('[Sessions] Error getting history:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get history',
      success: false,
    });
  }
});

export default router;

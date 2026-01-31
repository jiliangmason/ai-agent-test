import { Router, Request, Response } from 'express';
import { sessionManager } from '../services/session-manager.js';
import { auditLogger } from '../middleware/audit.js';
import { streamRelay } from '../services/stream-relay.js';
import { Message } from '../../shared/types.js';
import {
  processMessageStream,
  processMessage,
} from '../../agent-service/index.js';

const router: Router = Router();

/**
 * Request body interface
 */
interface ChatRequest {
  messages?: Message[];
  message?: string;
  query?: string;
  sessionId?: string;
}

/**
 * POST /api/chat/stream
 * Streaming chat endpoint with session management and LangGraph agent
 */
router.post('/stream', async (req: Request, res: Response) => {
  const startTime = Date.now();
  const userId = req.userId || 'default-user';
  const {
    messages,
    message,
    query,
    sessionId: providedSessionId,
  } = req.body as ChatRequest;

  try {
    // Extract conversation messages
    let chatMessages: Message[];
    if (messages && Array.isArray(messages)) {
      chatMessages = messages;
    } else {
      const userMessage = message || query;
      if (!userMessage || typeof userMessage !== 'string') {
        res.status(400).json({ error: '请提供有效的消息内容' });
        return;
      }
      chatMessages = [{ role: 'user', content: userMessage }];
    }

    // Get or create session
    let session;
    if (providedSessionId) {
      session = sessionManager.getSession(providedSessionId);
      if (!session) {
        res.status(404).json({ error: 'Session not found' });
        return;
      }
      // Verify session belongs to user
      if (session.userId !== userId) {
        res.status(403).json({ error: 'Unauthorized access to session' });
        return;
      }
    } else {
      session = sessionManager.createSession(userId);
    }

    const userMessageContent =
      chatMessages[chatMessages.length - 1]?.content || '';
    console.log(
      `[Gateway] Processing streaming chat via agent for session ${session.id}`
    );

    // Call agent service with streaming
    const stream = processMessageStream(
      userMessageContent,
      userId,
      session.id,
      chatMessages.slice(0, -1) // Pass history without current message
    );

    // Collect response for audit logging
    let fullResponse = '';
    const responseCollector = async function* () {
      for await (const chunk of stream) {
        fullResponse += chunk;
        yield chunk;
      }
    };

    // Relay stream to frontend
    await streamRelay.relayStream(res, responseCollector(), (error) => {
      auditLogger.logError(userId, session.id, error);
    });

    // Log interaction after stream completes
    const executionTimeMs = Date.now() - startTime;
    auditLogger.logInteraction({
      timestamp: new Date(),
      userId,
      sessionId: session.id,
      userMessage: userMessageContent,
      agentResponse: fullResponse,
      toolsCalled: [], // Will be populated in Phase 4 with actual tool calls
      executionTimeMs,
    });

    // Update session state
    sessionManager.updateSession(session.id, {
      agentState: {
        ...session.agentState,
        lastMessage: userMessageContent,
        lastResponse: fullResponse,
        conversationHistory: [
          ...(session.agentState.conversationHistory || []),
          { role: 'user', content: userMessageContent },
          { role: 'assistant', content: fullResponse },
        ],
      },
    });
  } catch (error) {
    console.error('[Gateway] Error in streaming chat:', error);
    const errorMessage =
      error instanceof Error ? error.message : 'Internal server error';

    if (!res.headersSent) {
      res.status(500).json({ error: errorMessage });
    } else {
      streamRelay.sendError(res, errorMessage);
      streamRelay.endStream(res);
    }
  }
});

/**
 * POST /api/chat
 * Non-streaming chat endpoint with session management and LangGraph agent
 */
router.post('/', async (req: Request, res: Response) => {
  const startTime = Date.now();
  const userId = req.userId || 'default-user';
  const {
    messages,
    message,
    sessionId: providedSessionId,
  } = req.body as ChatRequest;

  try {
    // Extract conversation messages
    let chatMessages: Message[];
    if (messages && Array.isArray(messages)) {
      chatMessages = messages;
    } else {
      if (!message || typeof message !== 'string') {
        res.status(400).json({ error: '请提供有效的消息内容' });
        return;
      }
      chatMessages = [{ role: 'user', content: message }];
    }

    // Get or create session
    let session;
    if (providedSessionId) {
      session = sessionManager.getSession(providedSessionId);
      if (!session) {
        res.status(404).json({ error: 'Session not found' });
        return;
      }
      if (session.userId !== userId) {
        res.status(403).json({ error: 'Unauthorized access to session' });
        return;
      }
    } else {
      session = sessionManager.createSession(userId);
    }

    const userMessageContent =
      chatMessages[chatMessages.length - 1]?.content || '';
    console.log(
      `[Gateway] Processing non-streaming chat via agent for session ${session.id}`
    );

    // Call agent service
    const result = await processMessage(
      userMessageContent,
      userId,
      session.id,
      chatMessages.slice(0, -1) // Pass history without current message
    );

    // Log interaction
    const executionTimeMs = Date.now() - startTime;
    auditLogger.logInteraction({
      timestamp: new Date(),
      userId,
      sessionId: session.id,
      userMessage: userMessageContent,
      agentResponse: result.answer,
      toolsCalled: result.toolsCalled,
      executionTimeMs,
    });

    // Update session state
    sessionManager.updateSession(session.id, {
      agentState: {
        ...session.agentState,
        lastMessage: userMessageContent,
        lastResponse: result.answer,
        conversationHistory: [
          ...(session.agentState.conversationHistory || []),
          { role: 'user', content: userMessageContent },
          { role: 'assistant', content: result.answer },
        ],
      },
    });

    res.json({
      message: result.answer,
      sessionId: session.id,
      success: true,
      toolsCalled: result.toolsCalled,
      error: result.error,
    });
  } catch (error) {
    console.error('[Gateway] Error in chat:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      success: false,
    });
  }
});

export default router;

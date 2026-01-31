import { runAgent } from './graph/index.js';
import { Message } from '../shared/types.js';
import { initializeTools } from './tools/index.js';
import { vectorDB } from './memory/vector-store.js';
import { documentIngestion } from './memory/ingestion.js';
import { sampleDocuments } from './memory/sample-knowledge.js';

/**
 * Agent Service Entry Point
 * Public interface for the LangGraph-based AI agent
 */

/**
 * Process a user message through the agent workflow
 *
 * @param userMessage - The user's input message
 * @param userId - Unique user identifier
 * @param sessionId - Unique session identifier
 * @param conversationHistory - Previous messages in the conversation
 * @returns The final agent response
 */
export async function processMessage(
  userMessage: string,
  userId: string,
  sessionId: string,
  conversationHistory: Message[] = []
): Promise<{
  answer: string;
  reasoning?: string;
  toolsCalled: string[];
  error?: string;
}> {
  try {
    console.log(
      `[AgentService] Processing message for user ${userId}, session ${sessionId}`
    );

    // Run the agent graph
    const result = await runAgent(
      userMessage,
      userId,
      sessionId,
      conversationHistory
    );

    // Extract results
    return {
      answer: result.finalAnswer || '抱歉，无法生成响应。',
      reasoning: result.reasoning || undefined,
      toolsCalled: result.selectedTools || [],
      error: result.error,
    };
  } catch (error) {
    console.error('[AgentService] Error processing message:', error);
    return {
      answer: '抱歉，处理您的请求时发生错误。',
      toolsCalled: [],
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Generate streaming response (for User Story 1, we'll use the non-streaming version)
 * TODO Phase 3+: Implement proper streaming from LangGraph nodes
 */
export async function* processMessageStream(
  userMessage: string,
  userId: string,
  sessionId: string,
  conversationHistory: Message[] = []
): AsyncGenerator<string> {
  try {
    // For now, get the complete response and yield it
    // Future: Stream from individual LangGraph nodes
    const result = await processMessage(
      userMessage,
      userId,
      sessionId,
      conversationHistory
    );

    // Yield reasoning if present
    if (result.reasoning) {
      yield '<reasoning>';
      yield result.reasoning;
      yield '</reasoning>\n\n';
    }

    // Yield the answer
    yield result.answer;

    // Signal completion
    if (result.error) {
      yield `\n\n[Error: ${result.error}]`;
    }
  } catch (error) {
    console.error('[AgentService] Error in streaming:', error);
    yield '抱歉，处理您的请求时发生错误。';
  }
}

/**
 * Initialize the agent service
 * Performs any necessary setup (tool registration, graph compilation, etc.)
 */
export async function initializeAgentService(): Promise<void> {
  console.log('[AgentService] Initializing agent service...');

  // Initialize tool registry
  initializeTools();

  // Initialize vector database (Phase 5)
  console.log('[AgentService] Initializing vector database...');
  await vectorDB.initialize();

  // Load sample knowledge base
  console.log('[AgentService] Loading sample knowledge base...');
  await documentIngestion.ingestMultiple(sampleDocuments);
  console.log(
    `[AgentService] Knowledge base ready with ${vectorDB.getDocumentCount()} document chunks`
  );

  console.log('[AgentService] Agent service ready');
}

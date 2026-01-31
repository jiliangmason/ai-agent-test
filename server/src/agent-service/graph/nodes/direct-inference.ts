import { GraphState } from '../state.js';
import { generateText } from '../../../shared/llm.js';
import { Message } from '../../../shared/types.js';

/**
 * Direct Inference Node
 * Generates responses for conversations that don't require tools or knowledge base
 */
export async function directInferenceNode(
  state: GraphState
): Promise<Partial<GraphState>> {
  console.log('[DirectInferenceNode] Generating direct response...');

  try {
    // Build conversation context from history
    const messages: Message[] = [
      ...state.conversationHistory,
      { role: 'user', content: state.userMessage },
    ];

    // Generate response using LLM with conversation context
    const response = await generateText(messages, {
      enableReasoning: true,
      temperature: 0.7,
    });

    console.log('[DirectInferenceNode] Response generated successfully');

    return {
      finalAnswer: response,
      currentNode: 'direct_inference',
    };
  } catch (error) {
    console.error('[DirectInferenceNode] Error generating response:', error);
    return {
      finalAnswer: '抱歉，我在处理您的请求时遇到了问题。请稍后再试。',
      currentNode: 'direct_inference',
      error: error instanceof Error ? error.message : 'Direct inference failed',
    };
  }
}

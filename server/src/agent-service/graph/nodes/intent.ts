import { GraphState } from '../state.js';
import { generateText } from '../../../shared/llm.js';

/**
 * Intent Detection Node
 * Analyzes user input to determine conversation intent
 */
export async function intentDetectionNode(
  state: GraphState
): Promise<Partial<GraphState>> {
  console.log('[IntentNode] Analyzing user intent...');

  try {
    // For Phase 3 (User Story 1), we use a simple LLM-based intent detection
    // Future: Can be enhanced with dedicated intent classification models

    const intentPrompt = `Analyze the following user message and classify the intent.

User message: "${state.userMessage}"

Classify into one of these categories:
- "general_conversation": Casual chat, greetings, general questions
- "needs_tools": Requires calling external tools or APIs for data
- "needs_knowledge": Needs information from knowledge base/documentation
- "complex": Requires both tools and knowledge base

Respond with ONLY the category name, nothing else.`;

    const messages = [{ role: 'user' as const, content: intentPrompt }];
    const intent = await generateText(messages, {
      enableReasoning: false,
      temperature: 0.3,
    });

    const detectedIntent = intent.trim().toLowerCase();
    console.log(`[IntentNode] Detected intent: ${detectedIntent}`);

    return {
      detectedIntent,
      currentNode: 'intent_detection',
    };
  } catch (error) {
    console.error('[IntentNode] Error detecting intent:', error);
    return {
      detectedIntent: 'general_conversation', // Fallback to safe default
      currentNode: 'intent_detection',
      error: error instanceof Error ? error.message : 'Intent detection failed',
    };
  }
}

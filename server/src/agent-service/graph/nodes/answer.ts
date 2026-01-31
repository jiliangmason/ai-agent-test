import { GraphState } from '../state.js';
import { generateText } from '../../../shared/llm.js';
import { Message } from '../../../shared/types.js';

/**
 * Answer Generation Node
 * Final node that formats and returns the answer to the user
 * Handles both direct inference and tool result synthesis
 */
export async function answerGenerationNode(
  state: GraphState
): Promise<Partial<GraphState>> {
  console.log('[AnswerNode] Generating final answer...');

  // Check if we already have a final answer (from direct inference node)
  if (state.finalAnswer) {
    console.log(
      '[AnswerNode] Using existing final answer from direct inference'
    );
    return {
      currentNode: 'answer_generation',
    };
  }

  // If we have tool results, synthesize them into a natural language answer
  if (state.toolResults && Object.keys(state.toolResults).length > 0) {
    console.log('[AnswerNode] Synthesizing tool results into final answer...');

    try {
      const toolResultsSummary = Object.entries(state.toolResults)
        .map(([toolName, result]) => {
          if (result.success) {
            return `Tool "${toolName}" succeeded:\n${JSON.stringify(result.data, null, 2)}`;
          } else {
            return `Tool "${toolName}" failed: ${result.error}`;
          }
        })
        .join('\n\n');

      const synthesisPrompt = `You are an AI assistant helping a user. Based on the tool execution results below, generate a clear, natural, and helpful response to answer the user's question.

User's original question: "${state.userMessage}"

Tool execution results:
${toolResultsSummary}

Instructions:
1. Synthesize the tool results into a coherent, user-friendly response
2. If tools succeeded, present the data in a natural way (don't just dump JSON)
3. If tools failed, explain what went wrong and suggest alternatives
4. Be concise but informative
5. Use the user's language (Chinese if they asked in Chinese, English if English)

Generate your response:`;

      const messages: Message[] = [{ role: 'user', content: synthesisPrompt }];
      const synthesizedAnswer = await generateText(messages, {
        enableReasoning: false,
        temperature: 0.7,
      });

      console.log('[AnswerNode] Tool results synthesized successfully');

      return {
        finalAnswer: synthesizedAnswer,
        currentNode: 'answer_generation',
      };
    } catch (error) {
      console.error('[AnswerNode] Error synthesizing tool results:', error);

      // Fallback: Simple tool result summary
      const simpleSummary = Object.entries(state.toolResults)
        .map(([toolName, result]) => {
          if (result.success) {
            return `✓ ${toolName}: ${JSON.stringify(result.data)}`;
          } else {
            return `✗ ${toolName}: ${result.error}`;
          }
        })
        .join('\n');

      return {
        finalAnswer: `工具执行结果：\n${simpleSummary}`,
        currentNode: 'answer_generation',
        error:
          error instanceof Error
            ? error.message
            : 'Failed to synthesize tool results',
      };
    }
  }

  // If no answer and no tool results, create a fallback response
  console.log('[AnswerNode] No answer or tool results found, using fallback');
  return {
    finalAnswer:
      '我理解您的问题，但目前无法提供完整答案。请提供更多信息或换个方式提问。',
    currentNode: 'answer_generation',
  };
}

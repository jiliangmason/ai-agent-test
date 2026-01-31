/**
 * Tool Decision Node - Determines which tools to call based on user intent
 * Uses LLM to analyze user query and select appropriate tools
 */

import { GraphState } from '../state.js';
import { generateText } from '../../../shared/llm.js';
import { toolRegistry } from '../../tools/index.js';

interface ToolSelection {
  name: string;
  parameters: Record<string, any>;
}

export async function toolDecisionNode(
  state: GraphState
): Promise<Partial<GraphState>> {
  console.log('[ToolDecisionNode] Analyzing query for tool requirements...');

  try {
    const availableTools = toolRegistry.toFunctionDefinitions();

    if (availableTools.length === 0) {
      console.log(
        '[ToolDecisionNode] No tools available, skipping tool selection'
      );
      return {
        selectedTools: [],
        needsTools: false,
        currentNode: 'tool_decision',
      };
    }

    // Create prompt for LLM to select tools
    const prompt = `You are a tool selection assistant. Analyze the user's request and determine which tools (if any) need to be called to answer their question.

User message: "${state.userMessage}"

Available tools:
${JSON.stringify(availableTools, null, 2)}

Instructions:
1. Analyze if the user's question requires calling any tools to retrieve data
2. If tools are needed, identify which tool(s) and what parameters to use
3. Extract parameter values from the user's message

Respond with ONLY a JSON object in this format:
{
  "needs_tools": true/false,
  "tools": [
    {
      "name": "tool_name",
      "parameters": { "param1": "value1", "param2": "value2" }
    }
  ],
  "reasoning": "Brief explanation of why these tools were selected"
}

If no tools are needed for a general conversation, respond with:
{
  "needs_tools": false,
  "tools": [],
  "reasoning": "This is a general conversation that doesn't require external data"
}`;

    const messages = [{ role: 'user' as const, content: prompt }];
    const response = await generateText(messages, {
      enableReasoning: true,
      temperature: 0.2, // Low temperature for consistent tool selection
    });

    console.log('[ToolDecisionNode] LLM response:', response.substring(0, 200));

    // Parse JSON response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('[ToolDecisionNode] Failed to extract JSON from response');
      return {
        selectedTools: [],
        needsTools: false,
        currentNode: 'tool_decision',
        error: 'Failed to parse tool selection response',
      };
    }

    const selection = JSON.parse(jsonMatch[0]);

    // Validate response structure
    if (
      typeof selection.needs_tools !== 'boolean' ||
      !Array.isArray(selection.tools)
    ) {
      console.error('[ToolDecisionNode] Invalid response structure');
      return {
        selectedTools: [],
        needsTools: false,
        currentNode: 'tool_decision',
        error: 'Invalid tool selection response structure',
      };
    }

    console.log(`[ToolDecisionNode] Tools needed: ${selection.needs_tools}`);
    console.log(`[ToolDecisionNode] Selected ${selection.tools.length} tools`);

    // Store tool selections with parameters for execution
    const toolSelections: ToolSelection[] = selection.tools.map((t: any) => ({
      name: t.name,
      parameters: t.parameters || {},
    }));

    return {
      selectedTools: toolSelections.map((t) => t.name),
      needsTools: selection.needs_tools && toolSelections.length > 0,
      toolResults:
        selection.needs_tools && toolSelections.length > 0 ? {} : null,
      reasoning: selection.reasoning,
      currentNode: 'tool_decision',
      // Store parameters for execution node
      ...(toolSelections.length > 0 && {
        _toolParameters: toolSelections, // Temporary field for passing parameters
      }),
    };
  } catch (error) {
    console.error('[ToolDecisionNode] Error:', error);
    return {
      selectedTools: [],
      needsTools: false,
      currentNode: 'tool_decision',
      error: error instanceof Error ? error.message : 'Tool decision failed',
    };
  }
}

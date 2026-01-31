/**
 * Tool Execution Node - Executes selected tools and aggregates results
 * Handles tool execution, error recovery, and result formatting
 */

import { GraphState } from '../state.js';
import { toolRegistry } from '../../tools/index.js';
import type { ToolResult } from '../../tools/tool-interface.js';

export async function toolExecutionNode(
  state: GraphState
): Promise<Partial<GraphState>> {
  console.log('[ToolExecutionNode] Executing selected tools...');

  const results: Record<string, ToolResult> = {};
  const errors: string[] = [];

  // Get tool parameters from previous node (if available)
  const toolParameters = (state as any)._toolParameters || [];

  // If no tools selected, skip execution
  if (!state.selectedTools || state.selectedTools.length === 0) {
    console.log('[ToolExecutionNode] No tools to execute');
    return {
      toolResults: null,
      currentNode: 'tool_execution',
    };
  }

  // Execute each selected tool
  for (const toolName of state.selectedTools) {
    try {
      const tool = toolRegistry.get(toolName);

      if (!tool) {
        const errorMsg = `Tool not found: ${toolName}`;
        console.error(`[ToolExecutionNode] ${errorMsg}`);
        errors.push(errorMsg);
        results[toolName] = {
          success: false,
          error: errorMsg,
          metadata: {
            executionTimeMs: 0,
            dataSource: 'registry',
            timestamp: new Date(),
          },
        };
        continue;
      }

      console.log(`[ToolExecutionNode] Executing tool: ${toolName}`);

      // Get parameters for this tool
      const toolParam = toolParameters.find((t: any) => t.name === toolName);
      const params = toolParam?.parameters || {};

      console.log(`[ToolExecutionNode] Parameters:`, JSON.stringify(params));

      // Execute the tool with timeout protection
      const timeoutMs = 10000; // 10 second timeout
      const result = await Promise.race([
        tool.execute(params),
        new Promise<ToolResult>((_, reject) =>
          setTimeout(
            () => reject(new Error('Tool execution timeout')),
            timeoutMs
          )
        ),
      ]);

      results[toolName] = result;

      if (result.success) {
        console.log(`[ToolExecutionNode] ✓ ${toolName} executed successfully`);
      } else {
        console.log(
          `[ToolExecutionNode] ✗ ${toolName} failed: ${result.error}`
        );
        errors.push(`${toolName}: ${result.error}`);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      console.error(
        `[ToolExecutionNode] Error executing ${toolName}:`,
        errorMsg
      );
      errors.push(`${toolName}: ${errorMsg}`);

      results[toolName] = {
        success: false,
        error: errorMsg,
        metadata: {
          executionTimeMs: 0,
          dataSource: 'error',
          timestamp: new Date(),
        },
      };
    }
  }

  const successCount = Object.values(results).filter((r) => r.success).length;
  const failureCount = errors.length;

  console.log(
    `[ToolExecutionNode] Execution complete: ${successCount} succeeded, ${failureCount} failed`
  );

  return {
    toolResults: results,
    currentNode: 'tool_execution',
    error: errors.length > 0 ? errors.join('; ') : undefined,
  };
}

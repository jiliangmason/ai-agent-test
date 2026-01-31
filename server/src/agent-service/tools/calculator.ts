/**
 * Calculator Tool - Safe mathematical expression evaluator
 * Demonstrates computational tool pattern with input sanitization
 */

import { Tool, ToolResult } from './tool-interface.js';

export const calculatorTool: Tool = {
  name: 'calculate',
  description:
    'Perform mathematical calculations. Supports basic arithmetic operations: addition (+), subtraction (-), multiplication (*), division (/), and parentheses for grouping.',
  parameters: [
    {
      name: 'expression',
      type: 'string',
      description:
        'Mathematical expression to evaluate (e.g., "2 + 2", "10 * 5", "(15 + 3) / 2")',
      required: true,
    },
  ],
  async execute(params): Promise<ToolResult> {
    const startTime = Date.now();
    const { expression } = params;

    if (!expression) {
      return {
        success: false,
        error: 'Expression parameter is required',
        metadata: {
          executionTimeMs: Date.now() - startTime,
          dataSource: 'local-calculator',
          timestamp: new Date(),
        },
      };
    }

    try {
      // Security: Sanitize input to prevent code injection
      // Only allow numbers, operators, parentheses, decimal points, and spaces
      const sanitized = expression.replace(/[^0-9+\-*/().\s]/g, '');

      if (sanitized !== expression) {
        return {
          success: false,
          error:
            'Invalid characters in expression. Only numbers and operators (+, -, *, /, parentheses) are allowed.',
          metadata: {
            executionTimeMs: Date.now() - startTime,
            dataSource: 'local-calculator',
            timestamp: new Date(),
          },
        };
      }

      // Additional validation: check for empty expression
      if (!sanitized.trim()) {
        return {
          success: false,
          error: 'Expression cannot be empty',
          metadata: {
            executionTimeMs: Date.now() - startTime,
            dataSource: 'local-calculator',
            timestamp: new Date(),
          },
        };
      }

      // Use Function constructor for safe evaluation (safer than eval)
      // This creates a new function scope and executes the expression
      const result = new Function(`'use strict'; return (${sanitized})`)();

      // Validate result is a number
      if (typeof result !== 'number' || !isFinite(result)) {
        return {
          success: false,
          error: 'Calculation resulted in an invalid number (infinity or NaN)',
          metadata: {
            executionTimeMs: Date.now() - startTime,
            dataSource: 'local-calculator',
            timestamp: new Date(),
          },
        };
      }

      return {
        success: true,
        data: {
          expression: sanitized,
          result,
        },
        metadata: {
          executionTimeMs: Date.now() - startTime,
          dataSource: 'local-calculator',
          timestamp: new Date(),
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Calculation failed',
        metadata: {
          executionTimeMs: Date.now() - startTime,
          dataSource: 'local-calculator',
          timestamp: new Date(),
        },
      };
    }
  },
};

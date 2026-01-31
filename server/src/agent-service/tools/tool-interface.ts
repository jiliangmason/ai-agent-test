/**
 * Tool Interface - Standardized interface for all tools
 * Supports LLM function calling and provides consistent execution pattern
 */

export interface ToolParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  description: string;
  required: boolean;
  enum?: string[]; // Optional enum values for restricted choices
}

export interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
  metadata?: {
    executionTimeMs: number;
    dataSource: string;
    timestamp: Date;
  };
}

export interface Tool {
  name: string;
  description: string;
  parameters: ToolParameter[];
  execute: (params: Record<string, any>) => Promise<ToolResult>;
  requiredPermissions?: string[]; // For future RBAC implementation (Phase 7)
}

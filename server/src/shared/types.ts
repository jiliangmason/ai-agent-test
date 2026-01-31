/**
 * Shared type definitions used across gateway and agent service layers
 */

/**
 * Message in a conversation
 */
export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

/**
 * Conversation session tracking
 */
export interface Session {
  id: string;
  userId: string;
  createdAt: Date;
  lastAccessedAt: Date;
  agentState: Record<string, any>;
  metadata: Record<string, any>;
}

/**
 * Result from tool execution
 */
export interface ToolResult {
  toolName: string;
  success: boolean;
  data: Record<string, any>;
  error?: string;
  executionTimeMs: number;
}

/**
 * Tool definition for registration
 */
export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, any>; // JSON schema
  execute: (params: Record<string, any>) => Promise<Record<string, any>>;
}

/**
 * Agent state for LangGraph workflow
 */
export interface AgentState {
  // Input
  userMessage: string;
  conversationHistory: Message[];
  userId: string;
  sessionId: string;

  // Processing state
  detectedIntent: string | null;
  needsKnowledge: boolean;
  knowledgeContext: string | null;
  needsTools: boolean;
  selectedTools: string[];
  toolResults: Record<string, any> | null;

  // Memory
  shortTermMemory: Message[];
  longTermMemoryContext: string | null;

  // Output
  finalAnswer: string;
  reasoning: string | null;
}

/**
 * Audit log entry
 */
export interface AuditLogEntry {
  timestamp: Date;
  userId: string;
  sessionId: string;
  userMessage: string;
  agentResponse: string;
  toolsCalled: string[];
  executionTimeMs: number;
  error?: string;
}

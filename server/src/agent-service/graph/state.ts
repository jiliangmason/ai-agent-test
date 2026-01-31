import { Annotation, MessagesAnnotation } from '@langchain/langgraph';
import { Message } from '../../shared/types.js';
import { StoredDocument } from '../memory/vector-store.js';

/**
 * Citation from knowledge base
 */
export interface Citation {
  documentId: string;
  source: string;
  title?: string;
  relevance: number;
  snippet: string;
}

/**
 * LangGraph State Schema
 * Defines the data structure that flows through the agent graph
 */
export interface GraphState {
  // Input from user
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

  // Knowledge base (Phase 5)
  retrievedDocuments: StoredDocument[];
  citations: Citation[];

  // Memory
  shortTermMemory: Message[];
  longTermMemoryContext: string | null;

  // Output
  finalAnswer: string;
  reasoning: string | null;

  // Metadata
  currentNode: string;
  error?: string;
}

/**
 * LangGraph State Annotation
 */
export const StateAnnotation = Annotation.Root({
  userMessage: Annotation<string>,
  conversationHistory: Annotation<Message[]>,
  userId: Annotation<string>,
  sessionId: Annotation<string>,
  detectedIntent: Annotation<string | null>,
  needsKnowledge: Annotation<boolean>,
  knowledgeContext: Annotation<string | null>,
  needsTools: Annotation<boolean>,
  selectedTools: Annotation<string[]>,
  toolResults: Annotation<Record<string, any> | null>,
  retrievedDocuments: Annotation<StoredDocument[]>,
  citations: Annotation<Citation[]>,
  shortTermMemory: Annotation<Message[]>,
  longTermMemoryContext: Annotation<string | null>,
  finalAnswer: Annotation<string>,
  reasoning: Annotation<string | null>,
  currentNode: Annotation<string>,
  error: Annotation<string | undefined>,
});

/**
 * Create initial state for a new conversation
 */
export function createInitialState(
  userMessage: string,
  userId: string,
  sessionId: string,
  conversationHistory: Message[] = []
): GraphState {
  return {
    userMessage,
    conversationHistory,
    userId,
    sessionId,
    detectedIntent: null,
    needsKnowledge: false,
    knowledgeContext: null,
    needsTools: false,
    selectedTools: [],
    toolResults: null,
    retrievedDocuments: [],
    citations: [],
    shortTermMemory: conversationHistory,
    longTermMemoryContext: null,
    finalAnswer: '',
    reasoning: null,
    currentNode: 'start',
  };
}

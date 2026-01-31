import { StateGraph, START, END } from '@langchain/langgraph';
import { GraphState, createInitialState, StateAnnotation } from './state.js';
import { intentDetectionNode } from './nodes/intent.js';
import { directInferenceNode } from './nodes/direct-inference.js';
import { answerGenerationNode } from './nodes/answer.js';
import { toolDecisionNode } from './nodes/tool-decision.js';
import { toolExecutionNode } from './nodes/tool-execution.js';
import { ragNode } from './nodes/rag.js';
import { Message } from '../../shared/types.js';

/**
 * Router to determine path based on detected intent
 */
function routeIntent(state: typeof StateAnnotation.State) {
  if (state.detectedIntent?.includes('needs_tools')) {
    return 'tool_decision';
  } else if (
    state.detectedIntent?.includes('needs_knowledge') ||
    state.detectedIntent?.includes('complex')
  ) {
    return 'rag';
  } else {
    return 'direct_inference';
  }
}

/**
 * Router to determine if tools should be executed or fall back
 */
function routeToolStep(state: typeof StateAnnotation.State) {
  if (state.selectedTools && state.selectedTools.length > 0) {
    return 'tool_execution';
  } else {
    return 'direct_inference';
  }
}

/**
 * Define the Agent Workflow using StateGraph
 */
function createAgentGraph() {
  const workflow = new StateGraph(StateAnnotation)
    // Add nodes
    .addNode('intent_detection', intentDetectionNode)
    .addNode('direct_inference', directInferenceNode)
    .addNode('tool_decision', toolDecisionNode)
    .addNode('tool_execution', toolExecutionNode)
    .addNode('rag', ragNode)
    .addNode('answer_generation', answerGenerationNode);

  // Define graph connections
  workflow.addEdge(START, 'intent_detection');

  // Intent routing
  workflow.addConditionalEdges('intent_detection', routeIntent, {
    tool_decision: 'tool_decision',
    rag: 'rag',
    direct_inference: 'direct_inference',
  });

  // Tool routing after decision
  workflow.addConditionalEdges('tool_decision', routeToolStep, {
    tool_execution: 'tool_execution',
    direct_inference: 'direct_inference',
  });

  // Converge to answer generation
  workflow.addEdge('tool_execution', 'answer_generation');
  workflow.addEdge('rag', 'answer_generation');
  workflow.addEdge('direct_inference', 'answer_generation');

  // End point
  workflow.addEdge('answer_generation', END);

  return workflow.compile();
}

// Compiled graph instance
const agentGraph = createAgentGraph();

/**
 * Execute the agent workflow using LangGraph
 */
export async function runAgent(
  userMessage: string,
  userId: string,
  sessionId: string,
  conversationHistory: Message[] = []
): Promise<GraphState> {
  const initialState = createInitialState(
    userMessage,
    userId,
    sessionId,
    conversationHistory
  );

  console.log(`[AgentGraph] Invoking graph for session ${sessionId}`);

  try {
    // Invoke the graph - it returns the final state
    const result = await agentGraph.invoke(initialState);
    console.log('[AgentGraph] Graph execution completed successfully');
    return result as GraphState;
  } catch (error) {
    console.error('[AgentGraph] Graph execution error:', error);
    throw error;
  }
}

/**
 * Get agent graph instance
 */
export function getAgentGraph() {
  return agentGraph;
}

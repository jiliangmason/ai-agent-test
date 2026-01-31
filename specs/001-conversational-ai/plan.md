# Implementation Plan: Gateway-Agent Architecture Refactoring

**Feature**: Conversational AI Agent System (001-conversational-ai)  
**Branch**: `001-conversational-ai`  
**Date**: 2026-01-31  
**Input**: User request to refactor existing `agent.ts` and `index.ts` into separated gateway and agent layers with LangGraph

## Summary

This plan refactors the current monolithic server (direct DeepSeek LLM calls in `agent.ts` with Express endpoints in `index.ts`) into a multi-layered architecture:

**Current Architecture** (Single Service):

```
Frontend → Express (index.ts) → agent.ts → DeepSeek API
```

**Target Architecture** (Multi-Layer):

```
Frontend
  ↓
BFF/Gateway Layer (Express)
  ├─ Session Management
  ├─ User Authentication
  ├─ Audit Logging
  └─ Stream Relay
  ↓
Agent Service (LangGraph + TypeScript)
  ├─ Intent Detection Node
  ├─ Knowledge Decision Node
  ├─ RAG Node / Direct Inference Node
  ├─ Tool Decision Node
  ├─ Tool Execution Node / Summary Node
  └─ Answer Generation Node
  ↓
System Capability Layer
  ├─ LLM Inference (DeepSeek)
  ├─ Tools Layer (APIs/DB queries)
  ├─ RAG Knowledge Base (Vector DB)
  └─ Memory Layer (Redis + Vector DB)
```

**Key Technical Approach**:

1. Split code into two logical services (gateway + agent) within the same Node.js process initially
2. Implement LangGraph state machine for agent decision flow
3. Add Redis for short-term memory and vector DB for long-term memory/knowledge
4. Create tool framework with idempotent, monitored, timeout-capable wrappers
5. Maintain streaming capabilities through gateway relay

## Technical Context

**Language/Version**: TypeScript 5.6, Node.js 20+  
**Primary Dependencies**: Express 4.18, OpenAI SDK 4.20, @langchain/langgraph (to be added), ioredis (to be added), vector DB client (to be chosen)  
**Storage**: Redis for session/short-term memory, Vector DB (Pinecone/Qdrant/Weaviate) for knowledge base and long-term memory  
**Testing**: Manual testing via curl/Postman for SSE endpoints, future unit tests with Jest  
**Target Platform**: Node.js server (Linux/Mac for production, currently Mac for dev)  
**Project Type**: Backend service (single codebase with two logical layers)  
**Performance Goals**: <2s initial response, <5s tool execution, <1s RAG retrieval, support 50+ concurrent users  
**Constraints**: Must maintain existing SSE streaming to frontend, preserve DeepSeek integration, Redis and vector DB must be configured  
**Scale/Scope**: Support 100+ concurrent sessions, handle conversations up to 100 turns, store knowledge base with 1000+ documents

## User Review Required

> [!WARNING]
> **External Service Dependencies**
> This implementation requires:
>
> - **Redis** server for session and short-term memory storage
> - **Vector Database** (e.g., Pinecone, Qdrant, or Weaviate) for knowledge base and long-term memory
>
> Please confirm which services you prefer or if local alternatives (Redis locally, Qdrant Docker) are acceptable.

> [!IMPORTANT]
> **Authentication Strategy**
> Gateway layer needs user authentication to support:
>
> - Per-user session isolation
> - User-specific memory retrieval
> - Audit logging with user identity
>
> Please clarify your preferred authentication approach:
>
> - **Option A**: API key-based (simple, good for API clients)
> - **Option B**: JWT tokens (standard for web apps)
> - **Option C**: Session cookies (traditional web sessions)
> - **Option D**: Defer authentication (implement session management only, add auth later)

> [!IMPORTANT]
> **LangGraph Setup**
> The agent service requires `@langchain/langgraph` and related LangChain packages. This will add ~50MB to node_modules and requires LangChain's ecosystem.
>
> Alternative: Implement a simpler state machine without LangGraph if you prefer lighter dependencies.

## Proposed Changes

### Phase 1: Project Setup & Structure

#### New Directory Structure

```
server/
├── src/
│   ├── gateway/                    # BFF Layer
│   │   ├── index.ts               # Gateway entry point
│   │   ├── middleware/
│   │   │   ├── auth.ts            # Authentication middleware
│   │   │   └── audit.ts           # Audit logging middleware
│   │   ├── services/
│   │   │   ├── session-manager.ts # Session ID and state tracking
│   │   │   └── stream-relay.ts    # SSE stream relay to frontend
│   │   └── routes/
│   │       ├── chat.ts            # Chat endpoints
│   │       └── sessions.ts        # Session management endpoints
│   ├── agent-service/             # Agent Layer
│   │   ├── index.ts               # Agent service entry
│   │   ├── graph/
│   │   │   ├── state.ts           # LangGraph state definition
│   │   │   ├── graph.ts           # LangGraph workflow
│   │   │   └── nodes/
│   │   │       ├── intent.ts      # Intent detection
│   │   │       ├── knowledge-decision.ts
│   │   │       ├── rag.ts         # RAG knowledge retrieval
│   │   │       ├── direct-inference.ts
│   │   │       ├── tool-decision.ts
│   │   │       ├── tool-execution.ts
│   │   │       ├── summary.ts
│   │   │       └── answer.ts      # Final answer generation
│   │   ├── tools/
│   │   │   ├── registry.ts        # Tool registration
│   │   │   ├── wrapper.ts         # Tool execution wrapper
│   │   │   └── examples/
│   │   │       └── current-time.ts # Example tool
│   │   └── memory/
│   │       ├── short-term.ts      # Redis short-term memory
│   │       ├── long-term.ts       # Vector DB long-term memory
│   │       └── knowledge-base.ts  # Vector DB knowledge retrieval
│   ├── shared/
│   │   ├── types.ts               # Shared interfaces
│   │   ├── config.ts              # Configuration management
│   │   └── llm.ts                 # Shared LLM client (DeepSeek)
│   ├── index.ts                   # Main entry point (starts gateway)
│   └── agent.ts                   # [DEPRECATED - to be removed after migration]
├── package.json
└── tsconfig.json
```

#### [NEW] package.json - Add Dependencies

Update dependencies to include:

```json
{
  "dependencies": {
    "@langchain/core": "^0.1.0",
    "@langchain/langgraph": "^0.0.19",
    "ioredis": "^5.3.2",
    "uuid": "^9.0.0",
    "@pinecone-database/pinecone": "^2.0.0" // or qdrant-client / weaviate-ts-client
  }
}
```

---

### Phase 2: Gateway Layer Implementation

#### [NEW] server/src/gateway/services/session-manager.ts

**Purpose**: Manage conversation sessions, generate unique session IDs, track active sessions

**Key Functions**:

- `createSession(userId: string): Session` - Create new session with unique ID
- `getSession(sessionId: string): Session | null` - Retrieve session state
- `updateSession(sessionId: string, updates: Partial<Session>)` - Update session
- `deleteSession(sessionId: string)` - Clean up expired sessions
- `listUserSessions(userId: string): Session[]` - Get all sessions for a user

**Session Interface**:

```typescript
interface Session {
  id: string; // UUID
  userId: string; // User identifier
  createdAt: Date;
  lastAccessedAt: Date;
  agentState: object; // LangGraph state snapshot
  metadata: object; // Custom metadata
}
```

**Storage**: In-memory Map initially, migrate to Redis in Phase 4

---

#### [NEW] server/src/gateway/middleware/audit.ts

**Purpose**: Log all AI interactions for compliance and debugging

**Logged Information**:

- Request timestamp
- User ID
- Session ID
- User message
- Agent response
- Tools called (if any)
- Execution time
- Error status (if failed)

**Output**: Console logs initially (structured JSON), can be extended to file or external logging service

---

#### [NEW] server/src/gateway/middleware/auth.ts

**Purpose**: Authenticate users and extract user identity

**Implementation** (depends on user feedback):

- **Option A**: Extract API key from `Authorization: Bearer <key>` header
- **Option B**: Verify JWT token
- **Option C**: Session cookie validation
- **Option D**: Mock authentication (return static user ID for now)

**Behavior**: Sets `req.userId` for downstream use

---

#### [NEW] server/src/gateway/services/stream-relay.ts

**Purpose**: Relay LangGraph streaming chunks to frontend via SSE

**Key Functionality**:

- Accept async generator from agent service
- Transform chunks to SSE format (`data: {content, done}\n\n`)
- Handle errors gracefully
- Implement timeout protection

---

#### [MODIFY] server/src/gateway/routes/chat.ts

**Purpose**: Refactor existing chat endpoints to use gateway architecture

**Changes from current `index.ts`**:

1. Add session management - create or retrieve session
2. Add authentication middleware
3. Add audit logging
4. Forward request to agent service (internal function call)
5. Use stream relay to return response

**Endpoints**:

- `POST /api/chat/stream` - Streaming chat (with session)
- `POST /api/chat` - Non-streaming chat (with session)

---

#### [NEW] server/src/gateway/routes/sessions.ts

**Purpose**: Session management endpoints

**Endpoints**:

- `GET /api/sessions` - List user's sessions
- `GET /api/sessions/:id` - Get session details
- `GET /api/sessions/:id/history` - Get conversation history
- `DELETE /api/sessions/:id` - Delete session

---

### Phase 3: Agent Service Implementation (LangGraph)

#### [NEW] server/src/agent-service/graph/state.ts

**Purpose**: Define the state schema for LangGraph workflow

**State Interface**:

```typescript
interface AgentState {
  // Input
  userMessage: string;
  conversationHistory: Message[];
  userId: string;
  sessionId: string;

  // Processing state
  detectedIntent: string | null; // e.g., "query", "chitchat", "tool_request"
  needsKnowledge: boolean;
  knowledgeContext: string | null; // Retrieved from RAG
  needsTools: boolean;
  selectedTools: string[];
  toolResults: object | null;

  // Memory
  shortTermMemory: Message[];
  longTermMemoryContext: string | null;

  // Output
  finalAnswer: string;
  reasoning: string | null; // For DeepSeek reasoner mode
}
```

---

#### [NEW] server/src/agent-service/graph/graph.ts

**Purpose**: Define LangGraph workflow connecting all nodes

**Graph Structure**:

```typescript
import { StateGraph } from "@langchain/langgraph";

const workflow = new StateGraph({ channels: agentStateSchema })
  .addNode("intent", intentDetectionNode)
  .addNode("knowledge_decision", knowledgeDecisionNode)
  .addNode("rag", ragNode)
  .addNode("direct_inference", directInferenceNode)
  .addNode("tool_decision", toolDecisionNode)
  .addNode("tool_execution", toolExecutionNode)
  .addNode("summary", summaryNode)
  .addNode("answer", answerGenerationNode)

  // Edges
  .addEdge("intent", "knowledge_decision")
  .addConditionalEdges("knowledge_decision", needsKnowledgeRouter, {
    yes: "rag",
    no: "direct_inference",
  })
  .addEdge("rag", "tool_decision")
  .addEdge("direct_inference", "tool_decision")
  .addConditionalEdges("tool_decision", needsToolsRouter, {
    yes: "tool_execution",
    no: "summary",
  })
  .addEdge("tool_execution", "answer")
  .addEdge("summary", "answer")
  .setEntryPoint("intent");

const graph = workflow.compile();
```

---

#### [NEW] server/src/agent-service/graph/nodes/intent.ts

**Purpose**: Analyze user message to determine intent (query vs chitchat, domain classification)

**Logic**:

1. Retrieve short-term memory from Redis
2. Retrieve relevant long-term memory from vector DB
3. Call LLM with structured prompt to classify intent
4. Update state with detected intent

**Output**: Sets `state.detectedIntent`, `state.shortTermMemory`, `state.longTermMemoryContext`

---

#### [NEW] server/src/agent-service/graph/nodes/knowledge-decision.ts

**Purpose**: Decide if query requires knowledge base lookup

**Logic**:

- If intent is factual question or domain-specific query → needs knowledge
- If intent is chitchat, greeting, or simple math → doesn't need knowledge

**Output**: Sets `state.needsKnowledge = true/false`

---

#### [NEW] server/src/agent-service/graph/nodes/rag.ts

**Purpose**: Retrieve relevant knowledge from vector database

**Logic**:

1. Generate embedding for user query
2. Perform similarity search in vector DB
3. Retrieve top-k relevant documents
4. Extract and format context

**Output**: Sets `state.knowledgeContext` with retrieved passages

---

#### [NEW] server/src/agent-service/graph/nodes/direct-inference.ts

**Purpose**: Handle queries that don't need external knowledge (placeholder node)

**Logic**: Simply pass through to next node (tool decision)

---

#### [NEW] server/src/agent-service/graph/nodes/tool-decision.ts

**Purpose**: Determine if tools are needed and which ones

**Logic**:

1. Analyze user intent and message
2. Check tool registry for matching tools
3. Select appropriate tools based on intent

**Output**: Sets `state.needsTools = true/false`, `state.selectedTools = [...]`

---

#### [NEW] server/src/agent-service/graph/nodes/tool-execution.ts

**Purpose**: Execute selected tools and collect results

**Logic**:

1. For each selected tool:
   - Call tool wrapper with timeout
   - Validate JSON response
   - Log execution for monitoring
2. Aggregate tool results

**Output**: Sets `state.toolResults = {...}`

---

#### [NEW] server/src/agent-service/graph/nodes/summary.ts

**Purpose**: Summarize information when no tools are needed (placeholder node)

**Logic**: Pass through to answer generation

---

#### [NEW] server/src/agent-service/graph/nodes/answer.ts

**Purpose**: Generate final natural language answer using LLM

**Logic**:

1. Construct prompt with:
   - User message
   - Conversation history
   - Knowledge context (if available)
   - Tool results (if available)
   - Long-term memory context
2. Call DeepSeek API (streaming)
3. Yield response chunks to gateway

**Output**: Sets `state.finalAnswer`, streams response

---

#### [NEW] server/src/agent-service/tools/wrapper.ts

**Purpose**: Wrap tool functions with common functionality

**Features**:

- **Timeout**: Max execution time (default 5s)
- **Retry**: Idempotent retry on transient failures
- **Monitoring**: Log execution time, success/failure
- **Validation**: Ensure response is valid JSON
- **Error Handling**: Graceful fallback on tool failure

**Interface**:

```typescript
interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: object; // JSON schema
  execute: (params: object) => Promise<object>;
}

async function wrapTool(
  tool: ToolDefinition,
  params: object,
): Promise<ToolResult> {
  // Implementation with timeout, retry, logging, validation
}
```

---

#### [NEW] server/src/agent-service/tools/registry.ts

**Purpose**: Central registry for all available tools

**Functionality**:

- Register new tools dynamically
- Discover tools by category or keyword
- Validate tool definitions
- Provide tool metadata to LLM for selection

**Example Tools to Implement**:

1. `getCurrentTime` - Returns current timestamp
2. `queryDatabase` - Execute database query (placeholder)
3. `callExternalAPI` - Make HTTP request to external service (placeholder)

---

### Phase 4: Memory System Implementation

#### [NEW] server/src/agent-service/memory/short-term.ts

**Purpose**: Store and retrieve conversation history from Redis

**Key Functions**:

- `storeMessage(sessionId: string, message: Message)` - Append message to conversation
- `getConversationHistory(sessionId: string, limit: number)` - Get recent messages
- `clearConversation(sessionId: string)` - Delete conversation history

**Redis Structure**:

```
Key: `session:{sessionId}:messages`
Type: List (LPUSH/LRANGE)
TTL: 24 hours (configurable)
```

---

#### [NEW] server/src/agent-service/memory/long-term.ts

**Purpose**: Store and retrieve user-specific long-term memories from vector DB

**Key Functions**:

- `storeMemory(userId: string, content: string, metadata: object)` - Add memory
- `retrieveMemories(userId: string, query: string, topK: number)` - Semantic search
- `deleteUserMemories(userId: string)` - GDPR compliance

**Vector DB Structure**:

- Collection/Index: `user_memories`
- Metadata: `{ userId, timestamp, conversationId, type }`

---

#### [NEW] server/src/agent-service/memory/knowledge-base.ts

**Purpose**: Manage knowledge base documents in vector DB

**Key Functions**:

- `ingestDocument(doc: Document)` - Add document to knowledge base
- `searchKnowledge(query: string, topK: number)` - Semantic search
- `updateDocument(docId: string, content: string)` - Update existing document
- `deleteDocument(docId: string)` - Remove document

**Vector DB Structure**:

- Collection/Index: `knowledge_base`
- Metadata: `{ documentId, source, title, chunkIndex, timestamp }`

---

### Phase 5: Integration & Migration

#### [MODIFY] server/src/index.ts

**Purpose**: Update main entry point to start gateway service

**Changes**:

1. Import gateway instead of direct agent
2. Remove direct LLM calls
3. Keep health check endpoint
4. Add configuration loading

**New Flow**:

```typescript
import { startGateway } from "./gateway/index.js";
import { initializeAgentService } from "./agent-service/index.js";

// Initialize services
await initializeAgentService(); // Start LangGraph, connect to Redis/Vector DB
await startGateway(); // Start Express server
```

---

#### [DELETE] server/src/agent.ts

**Purpose**: Remove after migration to LangGraph

**Migration Path**:

- `generateStream()` → Move streaming logic to `answer.ts` node
- `generateText()` → Used in `answer.ts` node
- `Message` type → Move to `shared/types.ts`
- DeepSeek client → Move to `shared/llm.ts`

---

#### [NEW] server/src/shared/types.ts

**Purpose**: Centralize type definitions used across layers

**Key Types**:

```typescript
export interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface Session {
  id: string;
  userId: string;
  createdAt: Date;
  lastAccessedAt: Date;
  agentState: object;
  metadata: object;
}

export interface ToolResult {
  toolName: string;
  success: boolean;
  data: object;
  error?: string;
  executionTimeMs: number;
}
```

---

#### [NEW] server/src/shared/llm.ts

**Purpose**: Shared DeepSeek OpenAI client configuration

**Functionality**:

- Initialize OpenAI client with DeepSeek endpoint
- Export singleton instance
- Provide helper functions for streaming and non-streaming calls

**Migrated from**: Current `agent.ts` lines 8-11

---

#### [NEW] server/src/shared/config.ts

**Purpose**: Centralized configuration management

**Configuration**:

```typescript
export const config = {
  deepseek: {
    apiKey: process.env.DEEPSEEK_API_KEY,
    baseURL: process.env.DEEPSEEK_BASE_URL,
    model: process.env.DEEPSEEK_MODEL || "deepseek-reasoner",
  },
  redis: {
    host: process.env.REDIS_HOST || "localhost",
    port: parseInt(process.env.REDIS_PORT || "6379"),
    password: process.env.REDIS_PASSWORD,
  },
  vectorDb: {
    type: process.env.VECTOR_DB_TYPE || "pinecone",
    apiKey: process.env.VECTOR_DB_API_KEY,
    endpoint: process.env.VECTOR_DB_ENDPOINT,
  },
  server: {
    port: parseInt(process.env.PORT || "3001"),
    sessionTTL: parseInt(process.env.SESSION_TTL || "86400"), // 24 hours
  },
};
```

---

## Verification Plan

### Automated Tests

Currently no test framework exists. Manual testing will be primary verification method.

**Future Test Automation** (to be added after implementation):

1. Create `server/tests/` directory
2. Add Jest: `npm install -D jest @types/jest ts-jest`
3. Write unit tests for:
   - Session manager
   - Tool wrapper
   - Memory storage/retrieval
4. Run: `npm test` (after adding test script to package.json)

---

### Manual Verification

#### Test 1: Basic Conversation Flow (P1 User Story)

**Purpose**: Verify gateway → agent → LLM → response pipeline works

**Steps**:

1. Start server: `cd server && npm run dev`
2. Open new terminal, test streaming endpoint:
   ```bash
   curl -X POST http://localhost:3001/api/chat/stream \
     -H "Content-Type: application/json" \
     -d '{
       "messages": [
         {"role": "user", "content": "你好，今天天气怎么样？"}
       ]
     }'
   ```
3. **Expected**: See SSE stream with chunks, ends with `done: true`
4. Check console logs for audit trail (user ID, session ID, message, response)

---

#### Test 2: Session Management

**Purpose**: Verify sessions are created and tracked

**Steps**:

1. Make first request, note session ID from response or logs
2. Make second request with same session ID:
   ```bash
   curl -X POST http://localhost:3001/api/chat/stream \
     -H "Content-Type: application/json" \
     -d '{
       "sessionId": "SESSION_ID_FROM_STEP_1",
       "messages": [
         {"role": "user", "content": "刚才我问了什么?"}
       ]
     }'
   ```
3. **Expected**: Agent retrieves conversation history from Redis, responds with context
4. List sessions:
   ```bash
   curl -X GET http://localhost:3001/api/sessions \
     -H "Authorization: Bearer test-user-id"
   ```
5. **Expected**: JSON array with active sessions

---

#### Test 3: Tool Execution (P2 User Story)

**Purpose**: Verify tool calling workflow

**Steps**:

1. Send message that requires a tool (example: time query):
   ```bash
   curl -X POST http://localhost:3001/api/chat/stream \
     -H "Content-Type: application/json" \
     -d '{
       "messages": [
         {"role": "user", "content": "现在几点了?"}
       ]
     }'
   ```
2. **Expected**:
   - Agent detects need for `getCurrentTime` tool
   - Tool executes (visible in logs)
   - Response includes current time
3. Check audit logs for tool execution record

---

#### Test 4: RAG Knowledge Retrieval (P3 User Story)

**Purpose**: Verify knowledge base integration

**Prerequisites**: Ingest test document into vector DB

**Steps**:

1. Create test document ingestion script or API endpoint
2. Ingest sample document (e.g., company policy or FAQ)
3. Query knowledge base:
   ```bash
   curl -X POST http://localhost:3001/api/chat/stream \
     -H "Content-Type: application/json" \
     -d '{
       "messages": [
         {"role": "user", "content": "公司的休假政策是什么?"}
       ]
     }'
   ```
4. **Expected**: Response includes information from ingested document
5. Check logs for RAG node execution and document retrieval

---

#### Test 5: Memory Persistence (P4 User Story)

**Purpose**: Verify short-term and long-term memory

**Steps**:

1. Start conversation with personal information:
   ```bash
   curl -X POST http://localhost:3001/api/chat/stream \
     -H "Content-Type: application/json" \
     -d '{
       "sessionId": "test-session-1",
       "userId": "user-123",
       "messages": [
         {"role": "user", "content": "我的名字是张三，我喜欢编程"}
       ]
     }'
   ```
2. End session, create new session, reference past conversation:
   ```bash
   curl -X POST http://localhost:3001/api/chat/stream \
     -H "Content-Type: application/json" \
     -d '{
       "sessionId": "test-session-2",
       "userId": "user-123",
       "messages": [
         {"role": "user", "content": "你还记得我的名字吗?"}
       ]
     }'
   ```
3. **Expected**: Agent retrieves long-term memory, responds correctly
4. Verify Redis has short-term messages, vector DB has long-term memories

---

#### Test 6: Multi-User Isolation (P5 User Story)

**Purpose**: Verify session isolation between users

**Steps**:

1. Create session for User A:
   ```bash
   curl -X POST http://localhost:3001/api/chat/stream \
     -H "Authorization: Bearer user-a" \
     -d '{"messages": [{"role": "user", "content": "我是A用户"}]}'
   ```
2. Create session for User B:
   ```bash
   curl -X POST http://localhost:3001/api/chat/stream \
     -H "Authorization: Bearer user-b" \
     -d '{"messages": [{"role": "user", "content": "我是B用户"}]}'
   ```
3. Verify User A cannot access User B's sessions:
   ```bash
   curl -X GET http://localhost:3001/api/sessions \
     -H "Authorization: Bearer user-a"
   ```
4. **Expected**: Only User A's sessions returned, no cross-contamination

---

#### Test 7: Error Handling

**Purpose**: Verify graceful error handling across layers

**Steps**:

1. Stop Redis server
2. Send chat request
3. **Expected**: Graceful error message, not crash
4. Check logs for error details
5. Restart Redis, verify recovery

---

#### Test 8: Frontend Integration

**Purpose**: Verify SSE streaming works with existing React frontend

**Steps**:

1. Start both servers (frontend on 4000, backend on 3001)
2. Open browser to http://localhost:4000
3. Send message in chat interface
4. **Expected**: See streaming response render character by character
5. Send follow-up message, verify context maintained
6. Check browser DevTools Network tab for SSE connection

---

### Performance Validation

**Metrics to Measure**:

- Initial response time (<2s goal)
- Tool execution time (<5s goal)
- RAG retrieval time (<1s goal)
- Concurrent user handling (50+ users goal)

**How to Measure**:

- Add timing logs in each node
- Use Apache Bench for load testing:
  ```bash
  ab -n 100 -c 10 -T 'application/json' \
    -p request.json \
    http://localhost:3001/api/chat
  ```

---

## Migration Strategy

To minimize disruption, implement in phases with feature flags:

1. **Phase 1-2** (Gateway Layer): Implement alongside existing code, route through gateway but still call old `agent.ts`
2. **Phase 3** (LangGraph): Implement agent service, add feature flag `USE_LANGGRAPH=false` to toggle between old and new
3. **Phase 4** (Memory): Add memory system, validate with subset of traffic
4. **Phase 5** (Full Cutover): Set `USE_LANGGRAPH=true`, monitor for issues, remove old code after 1 week

This allows rollback at any point if issues arise.

---

## Open Questions for User

1. **Vector Database Choice**: Which vector DB do you prefer? (Pinecone, Qdrant, Weaviate, or local Chroma?)
2. **Redis Setup**: Should I assume Redis is running locally, or provide Docker Compose config?
3. **Authentication**: Which authentication strategy should I implement? (See User Review Required section)
4. **Tool Examples**: What real tools should I implement beyond the time example? (Database queries, specific APIs?)
5. **LangGraph Alternative**: Would you prefer a lighter state machine implementation instead of full LangGraph?

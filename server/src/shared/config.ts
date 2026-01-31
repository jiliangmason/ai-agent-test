import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * Centralized configuration for all services
 */
export const config = {
  // DeepSeek LLM configuration
  deepseek: {
    apiKey: process.env.DEEPSEEK_API_KEY || '',
    baseURL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
    model: process.env.DEEPSEEK_MODEL || 'deepseek-reasoner',
  },

  // Redis configuration for short-term memory
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0'),
  },

  // Vector database configuration
  vectorDb: {
    type: (process.env.VECTOR_DB_TYPE || 'pinecone') as
      | 'pinecone'
      | 'qdrant'
      | 'weaviate',
    apiKey: process.env.VECTOR_DB_API_KEY || '',
    endpoint: process.env.VECTOR_DB_ENDPOINT || '',
    indexName: process.env.VECTOR_DB_INDEX || 'conversational-ai',
  },

  // Server configuration
  server: {
    port: parseInt(process.env.PORT || '3001'),
    sessionTTL: parseInt(process.env.SESSION_TTL || '86400'), // 24 hours in seconds
    maxSessionsPerUser: parseInt(process.env.MAX_SESSIONS_PER_USER || '10'),
  },

  // Agent configuration
  agent: {
    maxConversationTurns: parseInt(process.env.MAX_CONVERSATION_TURNS || '100'),
    toolTimeout: parseInt(process.env.TOOL_TIMEOUT || '5000'), // 5 seconds
    ragTopK: parseInt(process.env.RAG_TOP_K || '3'),
  },
};

/**
 * Validate required configuration
 */
export function validateConfig(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!config.deepseek.apiKey) {
    errors.push('DEEPSEEK_API_KEY is required');
  }

  // Redis and Vector DB are optional for initial development
  // Will validate when memory features are implemented

  return {
    valid: errors.length === 0,
    errors,
  };
}

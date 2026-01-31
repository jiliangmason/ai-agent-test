// Polyfill for Node.js < 18
import {
  ReadableStream,
  WritableStream,
  TransformStream,
} from 'node:stream/web';
if (typeof global.ReadableStream === 'undefined') {
  (global as any).ReadableStream = ReadableStream;
  (global as any).WritableStream = WritableStream;
  (global as any).TransformStream = TransformStream;
}

import { startGateway } from './gateway/index.js';
import { config } from './shared/config.js';
import { initializeAgentService } from './agent-service/index.js';

/**
 * Main entry point for the AI Agent Server
 * Initializes and starts the gateway (BFF) layer and agent service
 */
async function main() {
  try {
    console.log('🔧 Initializing AI Agent Server...');
    console.log(`📦 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🤖 LLM Model: ${config.deepseek.model}`);

    // Initialize agent service (LangGraph)
    await initializeAgentService();

    // Start gateway
    await startGateway();
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n👋 Shutting down gracefully...');
  process.exit(0);
});

// Start the server
main();

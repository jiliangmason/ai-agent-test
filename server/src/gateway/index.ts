import express, { Express } from 'express';
import cors from 'cors';
import { authenticate } from './middleware/auth.js';
import chatRoutes from './routes/chat.js';
import sessionsRoutes from './routes/sessions.js';
import { config, validateConfig } from '../shared/config.js';

/**
 * Initialize and start the Gateway (BFF) layer
 */
export async function startGateway(): Promise<Express> {
  const app = express();

  // Validate configuration
  const configValidation = validateConfig();
  if (!configValidation.valid) {
    console.error('[Gateway] Configuration errors:', configValidation.errors);
    throw new Error('Invalid configuration');
  }

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(authenticate); // Add user authentication to all requests

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      message: 'Gateway运行正常',
      timestamp: new Date().toISOString(),
    });
  });

  // API routes
  app.use('/api/chat', chatRoutes);
  app.use('/api/sessions', sessionsRoutes);

  // Start server
  const PORT = config.server.port;
  app.listen(PORT, () => {
    console.log('='.repeat(60));
    console.log('🚀 AI Agent Gateway 已启动');
    console.log('='.repeat(60));
    console.log(`📍 服务地址: http://localhost:${PORT}`);
    console.log(`📡 流式对话: POST http://localhost:${PORT}/api/chat/stream`);
    console.log(`💬 普通对话: POST http://localhost:${PORT}/api/chat`);
    console.log(`📋 会话管理: GET http://localhost:${PORT}/api/sessions`);
    console.log(`❤️  健康检查: GET http://localhost:${PORT}/health`);
    console.log('='.repeat(60));
  });

  return app;
}

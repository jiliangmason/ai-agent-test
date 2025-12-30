import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { generateStream, generateText } from './agent.js';

// 加载环境变量
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors());
app.use(express.json());

/**
 * 健康检查端点
 */
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', message: 'Agent服务运行正常' });
});

/**
 * SSE对话端点
 * 支持流式传输对话响应
 */
app.post('/api/chat/stream', async (req: Request, res: Response) => {
  // 支持两种请求格式：{ message: string } 或 { query: string, role: 'user' }
  const { message, query } = req.body;
  const userMessage = message || query;

  if (!userMessage || typeof userMessage !== 'string') {
    return res.status(400).json({ error: '请提供有效的消息内容' });
  }

  // 设置SSE响应头
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');

  try {
    // 使用 DeepSeek API 生成流式响应
    const stream = generateStream(userMessage);

    // 发送流式数据（标准SSE格式）
    for await (const chunk of stream) {
      const data = JSON.stringify({
        content: chunk,
        done: false,
      });
      res.write(`data: ${data}\n\n`);
    }

    // 发送完成标记
    const doneData = JSON.stringify({
      content: '',
      done: true,
    });
    res.write(`data: ${doneData}\n\n`);
    res.end();
  } catch (error) {
    console.error('生成响应时出错:', error);
    const errorData = JSON.stringify({
      error: error instanceof Error ? error.message : '生成响应时出错',
      done: true,
    });
    res.write(`data: ${errorData}\n\n`);
    res.end();
  }
});

/**
 * 普通对话端点（非流式）
 */
app.post('/api/chat', async (req: Request, res: Response) => {
  const { message } = req.body;

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: '请提供有效的消息内容' });
  }

  try {
    const response = await generateText(message);
    res.json({
      message: response,
      success: true,
    });
  } catch (error) {
    console.error('生成响应时出错:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : '生成响应时出错',
      success: false,
    });
  }
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`🚀 Agent服务已启动`);
  console.log(`📍 服务地址: http://localhost:${PORT}`);
  console.log(`📡 SSE端点: http://localhost:${PORT}/api/chat/stream`);
  console.log(`💬 普通端点: http://localhost:${PORT}/api/chat`);
});


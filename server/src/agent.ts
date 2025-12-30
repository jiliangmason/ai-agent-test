import OpenAI from 'openai';
import dotenv from 'dotenv';

// 加载环境变量
dotenv.config();

// 初始化 DeepSeek OpenAI 客户端
const openai = new OpenAI({
  baseURL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
  apiKey: process.env.DEEPSEEK_API_KEY || '',
});

const DEFAULT_MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-chat';

/**
 * 流式文本生成
 * 使用 DeepSeek API 生成流式响应
 */
export async function* generateStream(message: string) {
  try {
    if (!process.env.DEEPSEEK_API_KEY) {
      throw new Error('DEEPSEEK_API_KEY 未设置，请在 .env 文件中配置');
    }

    const stream = await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages: [
        { role: 'system', content: '你是一个友好、专业的AI助手。请用简洁明了的方式回答用户的问题，保持对话自然流畅。' },
        { role: 'user', content: message },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        yield content;
      }
    }
  } catch (error) {
    console.error('DeepSeek API 调用失败:', error);
    // 如果 API 调用失败，返回错误信息
    const errorMessage = error instanceof Error ? error.message : 'API 调用失败';
    yield `[错误: ${errorMessage}]`;
  }
}

/**
 * 文本生成（非流式）
 * 使用 DeepSeek API 生成完整响应
 */
export async function generateText(message: string): Promise<string> {
  try {
    if (!process.env.DEEPSEEK_API_KEY) {
      throw new Error('DEEPSEEK_API_KEY 未设置，请在 .env 文件中配置');
    }

    const completion = await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages: [
        { role: 'system', content: '你是一个友好、专业的AI助手。请用简洁明了的方式回答用户的问题，保持对话自然流畅。' },
        { role: 'user', content: message },
      ],
    });

    return completion.choices[0]?.message?.content || '抱歉，无法生成响应。';
  } catch (error) {
    console.error('DeepSeek API 调用失败:', error);
    const errorMessage = error instanceof Error ? error.message : 'API 调用失败';
    throw new Error(`生成响应失败: ${errorMessage}`);
  }
}


import OpenAI from 'openai';
import dotenv from 'dotenv';

// 加载环境变量
dotenv.config();

// 初始化 DeepSeek OpenAI 客户端
const openai = new OpenAI({
  baseURL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
  apiKey: process.env.DEEPSEEK_API_KEY || '',
});

// 支持两种模型：deepseek-chat（普通对话）和 deepseek-reasoner（推理模式）
const DEFAULT_MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-reasoner';

// 系统提示词：包含基本指导和图表生成能力
const SYSTEM_PROMPT = `你是一个友好、专业的AI助手。请用简洁明了的方式回答用户的问题，保持对话自然流畅。

# 图表渲染能力

当需要展示数据可视化时，使用 <chart> 标签：

## 语法
<chart>{"type":"图表类型","title":"标题","xAxisData":["x轴"],"series":[{"name":"名称","data":[数值]}]}</chart>

## 图表类型
- line: 折线图（趋势）
- bar: 柱状图（对比）
- pie: 饼图（占比）
- scatter: 散点图（分布）

## 示例

用户："展示销售数据"
你应该回复：

这是最近6个月的销售数据分析：

<chart>{"type":"bar","title":"月度销售额","xAxisData":["1月","2月","3月","4月","5月","6月"],"series":[{"name":"销售额(万元)","data":[120,145,138,162,178,195]}]}</chart>

从数据可以看出，销售额整体呈上升趋势，6月达到峰值195万元。

## 注意事项
1. JSON 必须在一行内，不要换行
2. 使用小写标签 <chart>
3. 数据必须是数字数组
4. 可以在图表前后添加文字说明`;

/**
 * 消息类型定义
 */
interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

/**
 * 流式文本生成
 * 使用 DeepSeek API 生成流式响应，支持多轮对话
 * @param messages - 完整的对话历史（包含所有用户和助手消息）
 */
export async function* generateStream(messages: Message[]) {
  try {
    if (!process.env.DEEPSEEK_API_KEY) {
      throw new Error('DEEPSEEK_API_KEY 未设置，请在 .env 文件中配置');
    }

    // 使用类型断言来支持 DeepSeek 的 thinking mode
    const stream = (await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
      stream: true,
      extra_body: { thinking: { type: 'enabled' } },
    } as any)) as unknown as AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>;

    // 配置需要缓冲的标签类型（这些标签需要完整内容才能渲染）
    const BUFFERED_TAGS = ['chart', 'table', 'code', 'diagram'];

    // 追踪 reasoning 状态（reasoning 特殊，需要流式显示）
    let isInReasoning = false;
    let hasOutputReasoningEnd = false;

    // 通用缓冲区和状态追踪
    let contentBuffer = '';
    let currentTag: string | null = null; // 当前正在缓冲的标签

    for await (const chunk of stream) {
      // 处理推理内容（thinking/reasoning）- DeepSeek 的思考过程
      const reasoningContent =
        (chunk.choices[0]?.delta as any)?.reasoning_content || '';

      if (reasoningContent) {
        // 如果是第一次遇到 reasoning 内容，输出开始标签
        if (!isInReasoning) {
          yield '<reasoning>';
          isInReasoning = true;
        }
        // 流式输出 reasoning 内容（不带标签）
        yield reasoningContent;
      }

      // 输出正常的响应内容
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        // 如果之前有 reasoning 内容，且还没有输出结束标签，先输出
        if (isInReasoning && !hasOutputReasoningEnd) {
          yield '</reasoning>\n\n';
          hasOutputReasoningEnd = true;
        }

        // 累积内容到缓冲区
        contentBuffer += content;

        // 检查是否进入任何需要缓冲的标签
        if (!currentTag) {
          for (const tag of BUFFERED_TAGS) {
            if (contentBuffer.includes(`<${tag}>`)) {
              currentTag = tag;
              break;
            }
          }
        }

        // 如果在某个标签内，检查是否完整
        if (currentTag) {
          const closeTag = `</${currentTag}>`;
          if (contentBuffer.includes(closeTag)) {
            // 标签完整，输出并清空缓冲区
            yield contentBuffer;
            contentBuffer = '';
            currentTag = null;
          }
          // 否则继续累积，不输出
        } else {
          // 不在任何需要缓冲的标签内，直接输出并清空缓冲区
          yield contentBuffer;
          contentBuffer = '';
        }
      }
    }

    // 流结束时的清理工作
    if (isInReasoning && !hasOutputReasoningEnd) {
      yield '</reasoning>';
    }
    // 如果还有未输出的缓冲内容
    if (contentBuffer) {
      yield contentBuffer;
    }
  } catch (error) {
    console.error('DeepSeek API 调用失败:', error);
    // 如果 API 调用失败，返回错误信息
    const errorMessage =
      error instanceof Error ? error.message : 'API 调用失败';
    yield `[错误: ${errorMessage}]`;
  }
}

/**
 * 文本生成（非流式）
 * 使用 DeepSeek API 生成完整响应，支持多轮对话
 * @param messages - 完整的对话历史（包含所有用户和助手消息）
 */
export async function generateText(messages: Message[]): Promise<string> {
  try {
    if (!process.env.DEEPSEEK_API_KEY) {
      throw new Error('DEEPSEEK_API_KEY 未设置，请在 .env 文件中配置');
    }

    // 使用类型断言来支持 DeepSeek 的 thinking mode
    const completion = await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
      extra_body: { thinking: { type: 'enabled' } },
    } as any);

    // 记录推理过程（如果有）
    const reasoningContent = (completion.choices[0]?.message as any)
      ?.reasoning_content;
    if (reasoningContent) {
      console.log('[DeepSeek 推理]:', reasoningContent);
    }

    return completion.choices[0]?.message?.content || '抱歉，无法生成响应。';
  } catch (error) {
    console.error('DeepSeek API 调用失败:', error);
    const errorMessage =
      error instanceof Error ? error.message : 'API 调用失败';
    throw new Error(`生成响应失败: ${errorMessage}`);
  }
}

export type { Message };

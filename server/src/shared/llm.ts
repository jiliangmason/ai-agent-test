import OpenAI from 'openai';
import { config } from './config.js';

/**
 * Shared DeepSeek OpenAI client
 * Initialized with configuration from environment variables
 */
export const openai = new OpenAI({
  baseURL: config.deepseek.baseURL,
  apiKey: config.deepseek.apiKey,
});

/**
 * System prompt for the AI agent
 * Includes conversation guidelines and chart rendering capabilities
 */
export const SYSTEM_PROMPT = `你是一个友好、专业的AI助手。请用简洁明了的方式回答用户的问题,保持对话自然流畅。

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
 * Generate streaming response from DeepSeek
 * @param messages - Conversation history
 * @param options - Optional configuration (model, temperature, etc.)
 */
export async function* generateStream(
  messages: Array<{ role: string; content: string }>,
  options: {
    model?: string;
    temperature?: number;
    enableReasoning?: boolean;
  } = {}
): AsyncGenerator<string> {
  const {
    model = config.deepseek.model,
    temperature = 0.7,
    enableReasoning = true,
  } = options;

  try {
    const stream = (await openai.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages,
      ] as any,
      stream: true,
      temperature,
      extra_body: enableReasoning
        ? { thinking: { type: 'enabled' } }
        : undefined,
    } as any)) as unknown as AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>;

    // Configuration for buffered tags (need complete content before rendering)
    const BUFFERED_TAGS = ['chart', 'table', 'code', 'diagram'];

    // Track reasoning state
    let isInReasoning = false;
    let hasOutputReasoningEnd = false;

    // Buffer and state tracking
    let contentBuffer = '';
    let currentTag: string | null = null;

    for await (const chunk of stream) {
      // Handle reasoning content (DeepSeek thinking process)
      const reasoningContent =
        (chunk.choices[0]?.delta as any)?.reasoning_content || '';

      if (reasoningContent) {
        if (!isInReasoning) {
          yield '<reasoning>';
          isInReasoning = true;
        }
        yield reasoningContent;
      }

      // Handle normal response content
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        // End reasoning section if transitioning to content
        if (isInReasoning && !hasOutputReasoningEnd) {
          yield '</reasoning>\n\n';
          hasOutputReasoningEnd = true;
        }

        // Add to buffer
        contentBuffer += content;

        // Check if entering a buffered tag
        if (!currentTag) {
          for (const tag of BUFFERED_TAGS) {
            if (contentBuffer.includes(`<${tag}>`)) {
              currentTag = tag;
              break;
            }
          }
        }

        // If in a tag, check if complete
        if (currentTag) {
          const closeTag = `</${currentTag}>`;
          if (contentBuffer.includes(closeTag)) {
            // Tag complete, output and reset
            yield contentBuffer;
            contentBuffer = '';
            currentTag = null;
          }
          // Otherwise continue buffering
        } else {
          // Not in a buffered tag, output immediately
          yield contentBuffer;
          contentBuffer = '';
        }
      }
    }

    // Cleanup at end of stream
    if (isInReasoning && !hasOutputReasoningEnd) {
      yield '</reasoning>';
    }
    if (contentBuffer) {
      yield contentBuffer;
    }
  } catch (error) {
    console.error('DeepSeek API error:', error);
    const errorMessage =
      error instanceof Error ? error.message : 'API call failed';
    yield `[错误: ${errorMessage}]`;
  }
}

/**
 * Generate non-streaming response from DeepSeek
 * @param messages - Conversation history
 * @param options - Optional configuration
 */
export async function generateText(
  messages: Array<{ role: string; content: string }>,
  options: {
    model?: string;
    temperature?: number;
    enableReasoning?: boolean;
  } = {}
): Promise<string> {
  const {
    model = config.deepseek.model,
    temperature = 0.7,
    enableReasoning = true,
  } = options;

  try {
    const completion = await openai.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages,
      ] as any,
      temperature,
      extra_body: enableReasoning
        ? { thinking: { type: 'enabled' } }
        : undefined,
    } as any);

    // Log reasoning if present
    const reasoningContent = (completion.choices[0]?.message as any)
      ?.reasoning_content;
    if (reasoningContent) {
      console.log('[DeepSeek Reasoning]:', reasoningContent);
    }

    return completion.choices[0]?.message?.content || '抱歉，无法生成响应。';
  } catch (error) {
    console.error('DeepSeek API error:', error);
    const errorMessage =
      error instanceof Error ? error.message : 'API call failed';
    throw new Error(`生成响应失败: ${errorMessage}`);
  }
}

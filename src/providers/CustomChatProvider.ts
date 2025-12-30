import { AbstractChatProvider, XRequestOptions } from '@ant-design/x-sdk';
import type { TransformMessage } from '@ant-design/x-sdk';

// 类型定义：自定义聊天系统的输入输出和消息结构
interface CustomInput {
  query: string;
  role: 'user';
  stream?: boolean;
}

interface CustomOutput {
  data: string; // SSE 数据格式: {"content":"chunk","done":false}
}

interface CustomMessage {
  content: string;
  role: 'user' | 'assistant' | 'system';
}

/**
 * 自定义 Chat Provider
 * 适配后台 SSE 服务，将后台返回的数据格式转换为前端可用的消息格式
 */
class CustomChatProvider<
  ChatMessage extends CustomMessage = CustomMessage,
  Input extends CustomInput = CustomInput,
  Output extends CustomOutput = CustomOutput,
> extends AbstractChatProvider<ChatMessage, Input, Output> {
  /**
   * 转换请求参数：将用户输入转换为标准格式
   */
  transformParams(
    requestParams: Partial<Input>,
    options: XRequestOptions<Input, Output>
  ): Input {
    if (typeof requestParams !== 'object') {
      throw new Error('requestParams must be an object');
    }

    return {
      query: requestParams.query || '',
      role: 'user',
      stream: requestParams.stream ?? true,
    } as Input;
  }

  /**
   * 转换本地消息：将请求参数转换为本地消息格式（用户发送的消息）
   */
  transformLocalMessage(requestParams: Partial<Input>): ChatMessage {
    return {
      content: requestParams.query || '',
      role: 'user',
    } as ChatMessage;
  }

  /**
   * 转换消息：处理流式响应数据
   * 后台返回格式: data: {"content":"chunk","done":false}
   */
  transformMessage(info: TransformMessage<ChatMessage, Output>): ChatMessage {
    const { originMessage, chunk } = info || {};
    console.log('transformMessage======>', info);
    // 处理 SSE 数据格式
    // chunk.data 是字符串，格式为: {"content":"chunk","done":false}
    if (!chunk || !chunk?.data) {
      return {
        content: originMessage?.content || '',
        role: 'assistant',
      } as ChatMessage;
    }

    try {
      // 解析 SSE 数据
      // chunk.data 可能是 JSON 字符串或已经是对象
      let parsedData: { content?: string; done?: boolean };

      if (typeof chunk.data === 'string') {
        // 如果是字符串，尝试解析 JSON
        try {
          parsedData = JSON.parse(chunk.data);
        } catch {
          // 如果解析失败，可能是纯文本内容
          const content = originMessage?.content || '';
          return {
            content: `${content}${chunk.data}`,
            role: 'assistant',
          } as ChatMessage;
        }
      } else {
        // 如果已经是对象，直接使用
        parsedData = chunk.data as any;
      }

      // 检查是否完成
      if (parsedData.done) {
        return {
          content: originMessage?.content || '',
          role: 'assistant',
        } as ChatMessage;
      }

      // 累积内容
      const existingContent = originMessage?.content || '';
      const newContent = parsedData.content || '';

      return {
        content: `${existingContent}${newContent}`,
        role: 'assistant',
      } as ChatMessage;
    } catch (error) {
      // 如果解析失败，返回原始消息或空内容
      console.error('解析 SSE 数据失败:', error);
      return {
        content: originMessage?.content || '',
        role: 'assistant',
      } as ChatMessage;
    }
  }
}

export default CustomChatProvider;
export type { CustomInput, CustomOutput, CustomMessage };

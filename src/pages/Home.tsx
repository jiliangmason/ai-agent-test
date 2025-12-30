/* eslint-disable import/no-extraneous-dependencies */
import type { BubbleListProps } from '@ant-design/x';
import { Bubble, Sender } from '@ant-design/x';
import { useXChat, XRequest } from '@ant-design/x-sdk';
import { Button, Flex } from 'antd';
import React from 'react';
import CustomChatProvider, {
  type CustomMessage,
  type CustomInput,
  type CustomOutput,
} from '../providers/CustomChatProvider';

// 消息角色配置：定义不同角色消息的布局和样式
const role: BubbleListProps['role'] = {
  assistant: {
    placement: 'start',
    contentRender(content: CustomMessage) {
      console.log('assistant content======>', content);
      return content?.content;
    },
  },
  user: {
    placement: 'end',
    contentRender(content: CustomMessage) {
      return content?.content;
    },
  },
  system: {
    variant: 'borderless',
    contentRender(content: CustomMessage) {
      return content?.content;
    },
  },
};

const useLocale = () => {
  const isCN = true;
  return {
    abort: isCN ? '中止' : 'abort',
    addUserMessage: isCN ? '添加用户消息' : 'Add a user message',
    addAIMessage: isCN ? '添加AI消息' : 'Add an AI message',
    addSystemMessage: isCN ? '添加系统消息' : 'Add a system message',
    editLastMessage: isCN ? '编辑最后一条消息' : 'Edit the last message',
    placeholder: isCN
      ? '请输入内容，按下 Enter 发送消息'
      : 'Please enter content and press Enter to send message',
    waiting: isCN ? '等待中...' : 'Waiting...',
    mockFailed: isCN
      ? '模拟失败返回，请稍后再试。'
      : 'Mock failed return. Please try again later.',
    historyUserMessage: isCN
      ? '这是一条历史消息'
      : 'This is a historical message',
    historyAIResponse: isCN
      ? '这是一条历史回答消息，请发送新消息。'
      : 'This is a historical response message, please send a new message.',
    editSystemMessage: isCN ? '编辑系统消息' : 'Edit a system message',
    editUserMessage: isCN ? '编辑用户消息' : 'Edit a user message',
    editAIResponse: isCN ? '编辑AI回复' : 'Edit an AI response',
  };
};

function App() {
  const [content, setContent] = React.useState('');
  const locale = useLocale();

  // 使用自定义Provider：创建自定义聊天提供者实例
  const [provider] = React.useState(
    new CustomChatProvider<CustomMessage, CustomInput, CustomOutput>({
      request: XRequest('http://localhost:3001/api/chat/stream', {
        manual: true,
      }),
    })
  );

  // Chat messages
  const { onRequest, messages, abort, isRequesting, setMessages, setMessage } =
    useXChat({
      provider,
      defaultMessages: [
        {
          id: '1',
          message: { content: locale.historyUserMessage, role: 'user' },
          status: 'local',
        },
        {
          id: '2',
          message: { content: locale.historyAIResponse, role: 'assistant' },
          status: 'success',
        },
      ],
      requestPlaceholder: { content: locale.waiting, role: 'assistant' },
      requestFallback: { content: locale.mockFailed, role: 'assistant' },
    });

  const addUserMessage = () => {
    setMessages([
      ...messages,
      {
        id: Date.now(),
        message: { content: locale.addUserMessage, role: 'user' },
        status: 'local',
      },
    ]);
  };

  const addAIMessage = () => {
    setMessages([
      ...messages,
      {
        id: Date.now(),
        message: { content: locale.addAIMessage, role: 'assistant' },
        status: 'success',
      },
    ]);
  };

  const addSystemMessage = () => {
    setMessages([
      ...messages,
      {
        id: Date.now(),
        message: { role: 'system', content: locale.addSystemMessage },
        status: 'success',
      },
    ]);
  };

  const editLastMessage = () => {
    const lastMessage = messages[messages.length - 1];
    const messageRole = lastMessage.message.role;
    if (messageRole === 'system') {
      setMessage(lastMessage.id, {
        message: { role: 'system', content: locale.editSystemMessage },
      });
    } else if (messageRole === 'user') {
      setMessage(lastMessage.id, {
        message: { role: 'user', content: locale.editUserMessage },
      });
    } else if (messageRole === 'assistant') {
      setMessage(lastMessage.id, {
        message: { role: 'assistant', content: locale.editAIResponse },
      });
    }
  };

  return (
    <Flex vertical gap="middle">
      <Flex gap="small">
        <Button disabled={!isRequesting} onClick={abort}>
          {locale.abort}
        </Button>
        <Button onClick={addUserMessage}>{locale.addUserMessage}</Button>
        <Button onClick={addAIMessage}>{locale.addAIMessage}</Button>
        <Button onClick={addSystemMessage}>{locale.addSystemMessage}</Button>
        <Button disabled={!messages.length} onClick={editLastMessage}>
          {locale.editLastMessage}
        </Button>
      </Flex>
      {/* 消息列表：显示所有聊天消息 */}
      <Bubble.List
        role={role}
        style={{ height: 500 }}
        items={messages.map(({ id, message, status }) => ({
          key: id,
          loading: status === 'loading',
          role: message.role,
          content: message,
        }))}
      />
      <Sender
        loading={isRequesting}
        value={content}
        onChange={setContent}
        onCancel={abort}
        placeholder={locale.placeholder}
        onSubmit={(nextContent) => {
          onRequest({
            stream: true,
            role: 'user',
            query: nextContent,
          });
          setContent('');
        }}
      />
    </Flex>
  );
}

export default App;

# Agent 服务

基于 Express 的 Agent 服务，支持 SSE（Server-Sent Events）流式传输，集成 DeepSeek API 进行对话。

## 功能特性

- ✅ 支持 SSE 流式传输对话响应
- ✅ 集成 DeepSeek API（兼容 OpenAI SDK）
- ✅ RESTful API 接口
- ✅ TypeScript 支持
- ✅ 环境变量配置

## 快速开始

### 1. 安装依赖

```bash
cd server
npm install
```

### 2. 配置环境变量

复制 `env.example` 文件为 `.env`，并填入你的 DeepSeek API 密钥：

```bash
cp env.example .env
```

编辑 `.env` 文件：

```
PORT=3001
DEEPSEEK_API_KEY=your_deepseek_api_key_here
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
```

获取 DeepSeek API 密钥：https://platform.deepseek.com/

### 3. 启动服务

开发模式（热重载）：

```bash
npm run dev
```

生产模式：

```bash
npm run build
npm start
```

服务将在 `http://localhost:3001` 启动。

## API 接口

### 健康检查

```
GET /health
```

返回服务状态。

### SSE 流式对话

```
POST /api/chat/stream
Content-Type: application/json

{
  "message": "你好"
}
```

响应格式（SSE）：

```
data: {"content":"你好","done":false}

data: {"content":"！","done":false}

data: {"content":"","done":true}
```

### 普通对话（非流式）

```
POST /api/chat
Content-Type: application/json

{
  "message": "你好"
}
```

响应格式：

```json
{
  "message": "你好！有什么可以帮助你的吗？",
  "success": true
}
```

## 客户端示例

### JavaScript/TypeScript

```typescript
// SSE 流式对话
async function chatWithSSE(message: string) {
  const response = await fetch('http://localhost:3001/api/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ message }),
  });

  const reader = response.body?.getReader();
  const decoder = new TextDecoder();

  if (!reader) return;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = JSON.parse(line.slice(6));
        if (data.done) {
          console.log('对话完成');
        } else {
          process.stdout.write(data.content);
        }
      }
    }
  }
}

// 普通对话
async function chat(message: string) {
  const response = await fetch('http://localhost:3001/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ message }),
  });

  const data = await response.json();
  console.log(data.message);
}
```

### React 示例

```tsx
import { useState } from 'react';

function ChatComponent() {
  const [message, setMessage] = useState('');
  const [response, setResponse] = useState('');

  const handleChat = async () => {
    const res = await fetch('http://localhost:3001/api/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    });

    const reader = res.body?.getReader();
    const decoder = new TextDecoder();
    let fullResponse = '';

    if (!reader) return;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = JSON.parse(line.slice(6));
          if (!data.done) {
            fullResponse += data.content;
            setResponse(fullResponse);
          }
        }
      }
    }
  };

  return (
    <div>
      <input
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="输入消息..."
      />
      <button onClick={handleChat}>发送</button>
      <div>{response}</div>
    </div>
  );
}
```

## 项目结构

```
server/
├── src/
│   ├── index.ts      # 主服务文件
│   └── agent.ts      # Agent 配置
├── .env.example      # 环境变量示例
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

## 注意事项

1. 确保 Node.js 版本 >= 20.0
2. 需要有效的 Gemini API 密钥
3. 生产环境请妥善保管 API 密钥，不要提交到版本控制系统

## 许可证

MIT


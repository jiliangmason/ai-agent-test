# incompleteMarkdownComponentMap 调研结论

## ❌ 不适用于自定义组件

### 问题

用户询问是否可以使用 `incompleteMarkdownComponentMap` 来实现图表标签加载完成之前的 loading 状态。

### 结论

**不可以**。`incompleteMarkdownComponentMap` 只支持 Markdown 的**内置语法类型**，不支持自定义组件。

### 支持的类型（StreamCacheTokenType）

```typescript
type StreamCacheTokenType =
  | 'text' // 纯文本
  | 'link' // 链接语法 [text](url)
  | 'image' // 图片语法 ![alt](src)
  | 'heading' // 标题语法 # ## ###
  | 'emphasis' // 强调语法 *italic* **bold**
  | 'list' // 列表语法 - + *
  | 'table' // 表格语法 | header | content |
  | 'xml'; // XML/HTML 标签 <tag>
```

### 为什么 `<chart>` 不支持？

`<chart>` 是通过 `components` prop 注册的**自定义组件**，不是 Markdown 的内置语法，因此不在 `StreamCacheTokenType` 枚举中。

## ✅ 正确方案：streamStatus

### 实现方式

XMarkdown 会自动向所有自定义组件传递 `streamStatus` prop：

```tsx
// 1. XMarkdown 配置
<XMarkdown
  content={messageContent}
  components={{ chart: ChartComponent }}
  streaming={{ hasNextChunk: isStreaming }}
/>;

// 2. 自定义组件接收 streamStatus
function ChartComponent({ children, streamStatus }) {
  try {
    const data = JSON.parse(children);
    return <Chart data={data} />;
  } catch (error) {
    // 流式加载中 → 显示骨架屏
    if (streamStatus === 'loading') {
      return <Skeleton />;
    }
    // 流式完成但仍失败 → 显示错误
    return <div>图表数据格式错误</div>;
  }
}
```

### streamStatus 值

- `'loading'` - 当前正在流式传输中
- `'done'` - 流式传输已完成

## 📊 两种方案对比

| 方案         | incompleteMarkdownComponentMap | streamStatus          |
| ------------ | ------------------------------ | --------------------- |
| **适用范围** | 仅限 Markdown 内置语法         | ✅ 所有自定义组件     |
| **配置位置** | XMarkdown streaming 配置       | 组件内部逻辑          |
| **灵活性**   | 低（预定义类型）               | ✅ 高（完全自定义）   |
| **适用场景** | link、image 等内置类型         | ✅ chart 等自定义组件 |

## 💡 最佳实践

对于自定义组件（如 `<chart>`），使用 `streamStatus` 是**唯一且最佳**的方案：

```tsx
function ChartComponent({ children, streamStatus }: ComponentProps) {
  try {
    const data = JSON.parse(children);
    // 渲染图表
  } catch (error) {
    if (streamStatus === 'loading') {
      return <Skeleton active />; // ✅ 流式中显示骨架屏
    }
    return <ErrorMessage />; // ❌ 真正的错误
  }
}
```

## 参考文档

- `incompleteMarkdownComponentMap` 仅用于：link、image、heading、emphasis、list、table、xml
- `streamStatus` 自动传递给所有通过 `components` 注册的自定义组件

# XMarkdown 自定义 Chart 组件使用指南

## ✨ 功能说明

已成功集成 XMarkdown 自定义组件模式，AI 现在可以直接返回 `<chart>` 标签来渲染 ECharts 图表，无需使用复杂的 JSON 代码块。

## 🎯 使用方式

### AI 返回格式

AI 只需要在回复中使用 `<chart>` 标签并在标签内放入 JSON 数据即可：

```markdown
这是一个销售数据图表：

<chart>{"type":"bar","title":"月度销售数据","xAxisData":["一月","二月","三月","四月","五月"],"series":[{"name":"销量","data":[120,200,150,180,220]}]}</chart>

可以继续添加其他文本内容...
```

### 多行格式（推荐）

为了更好的可读性，也可以使用多行格式：

```markdown
<chart>
{
  "type": "line",
  "title": "温度变化趋势",
  "xAxisData": ["周一", "周二", "周三", "周四", "周五"],
  "series": [
    {
      "name": "温度",
      "data": [22, 24, 23, 25, 26]
    }
  ]
}
</chart>
```

## 📊 支持的图表类型

- **折线图** (`type: "line"`)
- **柱状图** (`type: "bar"`)
- **饼图** (`type: "pie"`)
- **散点图** (`type: "scatter"`)

## 📝 数据格式

```typescript
{
  type?: 'line' | 'bar' | 'pie' | 'scatter';  // 图表类型，默认 'line'
  title?: string;                              // 图表标题，默认 'Chart'
  xAxisData?: string[];                        // X轴数据（饼图不需要）
  series?: Array<{                             // 数据系列
    name?: string;                             // 系列名称
    data: number[];                            // 数据值
    type?: 'line' | 'bar' | 'pie' | 'scatter'; // 覆盖默认类型
  }>;
}
```

## 🌟 示例

### 1. 柱状图

```markdown
### 产品销量对比

<chart>
{
  "type": "bar",
  "title": "2023-2024 产品销量对比",
  "xAxisData": ["手机", "电脑", "平板", "耳机", "手表"],
  "series": [
    {
      "name": "2023年",
      "data": [320, 280, 150, 200, 120]
    },
    {
      "name": "2024年",
      "data": [420, 380, 220, 280, 180]
    }
  ]
}
</chart>
```

### 2. 折线图

```markdown
### 网站流量趋势

<chart>
{
  "type": "line",
  "title": "网站访问量趋势",
  "xAxisData": ["1月", "2月", "3月", "4月", "5月", "6月"],
  "series": [
    {
      "name": "访问量",
      "data": [1200, 1500, 1800, 2100, 2400, 2800]
    }
  ]
}
</chart>

从图表可以看出，网站访问量呈现稳定增长趋势。
```

### 3. 饼图

```markdown
### 市场份额分布

<chart>
{
  "type": "pie",
  "title": "2024年市场份额",
  "series": [
    {
      "name": "市场份额",
      "data": [
        { "value": 335, "name": "产品A" },
        { "value": 234, "name": "产品B" },
        { "value": 154, "name": "产品C" },
        { "value": 135, "name": "产品D" },
        { "value": 548, "name": "产品E" }
      ]
    }
  ]
}
</chart>
```

## 🔧 技术实现

1. **XMarkdown 组件注册**

   ```tsx
   <XMarkdown
     content={messageContent}
     components={{
       chart: ChartComponent,
     }}
     paragraphTag="div"
   />
   ```

2. **自定义组件解析**
   - `ChartComponent` 接收 `children` 作为 JSON 字符串
   - 自动解析 JSON 并渲染为 ECharts 图表
   - 支持错误处理和友好提示

## 💡 优势

相比之前的 JSON 代码块方式：

### 之前（复杂）

```markdown
这是图表

\`\`\`json
{"type":"bar","data":[...]}
\`\`\`
```

需要手动检测 "chart" 关键字和解析代码块。

### 现在（简洁）

```markdown
这是图表

<chart>{"type":"bar","data":[...]}</chart>
```

使用 XMarkdown 原生自定义组件，更简洁优雅。

## 🎨 扩展性

同样的模式可以轻松扩展其他自定义组件：

```tsx
<XMarkdown
  components={{
    chart: ChartComponent,
    dashboard: DashboardComponent,
    table: TableComponent,
    // 更多自定义组件...
  }}
/>
```

AI 只需返回相应的标签即可：

- `<chart>...</chart>` - 图表
- `<dashboard>...</dashboard>` - 仪表板
- `<table>...</table>` - 表格

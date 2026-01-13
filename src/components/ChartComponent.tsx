import React, { ReactNode } from 'react';
import ReactECharts from 'echarts-for-react';
import { Skeleton } from 'antd';

interface ChartComponentProps {
  children?: ReactNode;
  streamStatus?: 'loading' | 'done'; // XMarkdown 自动传递的流式状态
  [key: string]: unknown;
}

interface SeriesData {
  name?: string;
  data: number[];
  type?: 'line' | 'bar' | 'pie' | 'scatter';
}

interface ChartData {
  type?: 'line' | 'bar' | 'pie' | 'scatter';
  title?: string;
  xAxisData?: string[];
  series?: SeriesData[];
}

// XMarkdown 自定义组件：用于渲染图表
function ChartComponent({ children, streamStatus }: ChartComponentProps) {
  let chartData: ChartData = {};

  try {
    // 将 children 转换为字符串并解析 JSON 数据
    const childrenStr =
      typeof children === 'string' ? children : String(children || '');
    chartData = childrenStr.trim() ? JSON.parse(childrenStr) : {};
  } catch (error) {
    // 如果正在流式加载中，显示骨架屏而不是错误
    if (streamStatus === 'loading') {
      return (
        <div
          style={{
            margin: '16px 0',
            padding: '16px',
            border: '1px solid #f0f0f0',
            borderRadius: '8px',
          }}
        >
          <Skeleton.Node active style={{ width: '100%', height: 400 }}>
            <div
              style={{
                width: '100%',
                height: 400,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#999',
              }}
            >
              📊 图表加载中...
            </div>
          </Skeleton.Node>
        </div>
      );
    }

    // 只在流式完成后仍然解析失败时显示错误
    // eslint-disable-next-line no-console
    console.error('Failed to parse chart data:', error);
    return (
      <div style={{ color: 'red', margin: '16px 0' }}>图表数据格式错误</div>
    );
  }

  const {
    type = 'line',
    title = 'Chart',
    xAxisData = [],
    series = [],
  } = chartData;

  // 构建 ECharts 配置
  const option = {
    title: {
      text: title,
      left: 'center',
    },
    tooltip: {
      trigger: type === 'pie' ? 'item' : 'axis',
    },
    legend: {
      data: series.map((s: SeriesData) => s.name || ''),
      top: 'bottom',
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '10%',
      containLabel: true,
    },
    xAxis:
      type !== 'pie'
        ? {
            type: 'category',
            data: xAxisData,
            boundaryGap: type === 'bar',
          }
        : undefined,
    yAxis:
      type !== 'pie'
        ? {
            type: 'value',
          }
        : undefined,
    series: series.map((s: SeriesData) => ({
      name: s.name || '',
      type: s.type || type,
      data: s.data,
      smooth: type === 'line',
      ...(type === 'pie' && {
        radius: '50%',
        label: {
          show: true,
          formatter: '{b}: {c} ({d}%)',
        },
      }),
    })),
  };

  return (
    <div style={{ margin: '16px 0' }}>
      <ReactECharts
        option={option}
        style={{ height: 400, width: '100%' }}
        notMerge
        lazyUpdate
      />
    </div>
  );
}

export default ChartComponent;

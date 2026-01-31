/**
 * Weather Tool - Mock weather API
 * Demonstrates external API integration pattern
 */

import { Tool, ToolResult } from './tool-interface.js';

// Mock weather database (in production, this would call a real weather API)
const mockWeatherData: Record<
  string,
  { temp: number; condition: string; humidity: number }
> = {
  beijing: { temp: 15, condition: 'Sunny', humidity: 45 },
  shanghai: { temp: 20, condition: 'Cloudy', humidity: 60 },
  guangzhou: { temp: 25, condition: 'Partly Cloudy', humidity: 70 },
  shenzhen: { temp: 24, condition: 'Sunny', humidity: 65 },
  newyork: { temp: 10, condition: 'Rainy', humidity: 75 },
  london: { temp: 8, condition: 'Foggy', humidity: 80 },
  tokyo: { temp: 12, condition: 'Clear', humidity: 50 },
};

export const weatherTool: Tool = {
  name: 'get_weather',
  description:
    'Get current weather information for a specific city. Returns temperature, weather condition, and humidity.',
  parameters: [
    {
      name: 'city',
      type: 'string',
      description:
        'City name in English (e.g., Beijing, Shanghai, NewYork, London)',
      required: true,
    },
  ],
  async execute(params): Promise<ToolResult> {
    const startTime = Date.now();
    const { city } = params;

    if (!city) {
      return {
        success: false,
        error: 'City parameter is required',
        metadata: {
          executionTimeMs: Date.now() - startTime,
          dataSource: 'mock-weather-api',
          timestamp: new Date(),
        },
      };
    }

    // Normalize city name (lowercase, remove spaces)
    const normalizedCity = city.toLowerCase().replace(/\s+/g, '');

    // Simulate API call delay
    await new Promise((resolve) => setTimeout(resolve, 100));

    const weatherData = mockWeatherData[normalizedCity];

    if (!weatherData) {
      return {
        success: false,
        error: `Weather data not available for "${city}". Try cities like Beijing, Shanghai, NewYork, London, or Tokyo.`,
        metadata: {
          executionTimeMs: Date.now() - startTime,
          dataSource: 'mock-weather-api',
          timestamp: new Date(),
        },
      };
    }

    return {
      success: true,
      data: {
        city,
        temperature: weatherData.temp,
        condition: weatherData.condition,
        humidity: weatherData.humidity,
        unit: 'Celsius',
      },
      metadata: {
        executionTimeMs: Date.now() - startTime,
        dataSource: 'mock-weather-api',
        timestamp: new Date(),
      },
    };
  },
};

/**
 * Database Tool - Mock database query interface
 * Demonstrates data retrieval tool pattern
 */

import { Tool, ToolResult } from './tool-interface.js';

// Mock database with sample data
const mockDatabase = {
  users: [
    {
      id: 1,
      name: 'Alice Chen',
      role: 'admin',
      email: 'alice@example.com',
      department: 'Engineering',
    },
    {
      id: 2,
      name: 'Bob Wang',
      role: 'user',
      email: 'bob@example.com',
      department: 'Sales',
    },
    {
      id: 3,
      name: 'Charlie Li',
      role: 'user',
      email: 'charlie@example.com',
      department: 'Marketing',
    },
    {
      id: 4,
      name: 'Diana Zhang',
      role: 'manager',
      email: 'diana@example.com',
      department: 'Engineering',
    },
  ],
  orders: [
    {
      id: 101,
      userId: 1,
      amount: 299.99,
      status: 'completed',
      date: '2026-01-28',
    },
    {
      id: 102,
      userId: 2,
      amount: 149.5,
      status: 'pending',
      date: '2026-01-30',
    },
    {
      id: 103,
      userId: 1,
      amount: 499.0,
      status: 'completed',
      date: '2026-01-29',
    },
    {
      id: 104,
      userId: 3,
      amount: 89.99,
      status: 'shipped',
      date: '2026-01-31',
    },
  ],
};

export const databaseTool: Tool = {
  name: 'query_database',
  description:
    'Query the database for user or order information. Can retrieve all records or a specific record by ID.',
  parameters: [
    {
      name: 'entity',
      type: 'string',
      description: 'Type of entity to query',
      required: true,
      enum: ['users', 'orders'],
    },
    {
      name: 'id',
      type: 'number',
      description:
        'ID of the specific record to retrieve. If not provided, returns all records.',
      required: false,
    },
  ],
  async execute(params): Promise<ToolResult> {
    const startTime = Date.now();
    const { entity, id } = params;

    if (!entity) {
      return {
        success: false,
        error:
          'Entity parameter is required. Must be either "users" or "orders".',
        metadata: {
          executionTimeMs: Date.now() - startTime,
          dataSource: 'mock-database',
          timestamp: new Date(),
        },
      };
    }

    // Validate entity type
    if (!['users', 'orders'].includes(entity)) {
      return {
        success: false,
        error: `Invalid entity type: "${entity}". Must be either "users" or "orders".`,
        metadata: {
          executionTimeMs: Date.now() - startTime,
          dataSource: 'mock-database',
          timestamp: new Date(),
        },
      };
    }

    const table = mockDatabase[entity as keyof typeof mockDatabase];

    // Simulate database query delay
    await new Promise((resolve) => setTimeout(resolve, 50));

    // If ID is provided, find specific record
    if (id !== undefined && id !== null) {
      const record = table.find((row: any) => row.id === id);

      if (!record) {
        return {
          success: false,
          error: `No ${entity} found with ID ${id}`,
          metadata: {
            executionTimeMs: Date.now() - startTime,
            dataSource: 'mock-database',
            timestamp: new Date(),
          },
        };
      }

      return {
        success: true,
        data: {
          entity,
          record,
          count: 1,
        },
        metadata: {
          executionTimeMs: Date.now() - startTime,
          dataSource: 'mock-database',
          timestamp: new Date(),
        },
      };
    }

    // Return all records
    return {
      success: true,
      data: {
        entity,
        records: table,
        count: table.length,
      },
      metadata: {
        executionTimeMs: Date.now() - startTime,
        dataSource: 'mock-database',
        timestamp: new Date(),
      },
    };
  },
};

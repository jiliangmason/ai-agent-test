/**
 * Tools Index - Tool initialization and exports
 */

import { toolRegistry } from './registry.js';
import { weatherTool } from './weather.js';
import { calculatorTool } from './calculator.js';
import { databaseTool } from './database.js';

/**
 * Initialize all tools by registering them with the registry
 */
export function initializeTools(): void {
  console.log('[Tools] Initializing tool registry...');

  try {
    toolRegistry.register(weatherTool);
    toolRegistry.register(calculatorTool);
    toolRegistry.register(databaseTool);

    console.log(
      `[Tools] Successfully registered ${toolRegistry.count()} tools:`
    );
    toolRegistry.getNames().forEach((name) => {
      console.log(`  - ${name}`);
    });
  } catch (error) {
    console.error('[Tools] Error during tool registration:', error);
    throw error;
  }
}

// Export everything
export { toolRegistry };
export * from './tool-interface.js';
export * from './registry.js';

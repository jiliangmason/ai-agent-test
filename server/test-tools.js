/**
 * MVP Test Suite - Phase 4: Tool Integration
 * Test tool calling functionality and workflow routing
 */

import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3001';
const TEST_USER_ID = 'test-user-phase4';

// ANSI color codes
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const BLUE = '\x1b[34m';
const RESET = '\x1b[0m';

let testsRun = 0;
let testsPassed = 0;
let testsFailed = 0;

function logTest(testName, status, message = '') {
  testsRun++;
  if (status === 'pass') {
    testsPassed++;
    console.log(`${GREEN}✓${RESET} Test ${testsRun}: ${testName}`);
    if (message) console.log(`  ${message}`);
  } else if (status === 'fail') {
    testsFailed++;
    console.log(`${RED}✗${RESET} Test ${testsRun}: ${testName}`);
    if (message) console.log(`  ${RED}${message}${RESET}`);
  } else {
    console.log(`${YELLOW}⊘${RESET} Test ${testsRun}: ${testName} - SKIPPED`);
    if (message) console.log(`  ${message}`);
  }
  console.log('');
}

async function runTests() {
  console.log(`${BLUE}============================================${RESET}`);
  console.log(`${BLUE}   Phase 4: Tool Integration Test Suite${RESET}`);
  console.log(`${BLUE}============================================${RESET}\n`);

  // Test 1: Health check
  try {
    const response = await fetch(`${BASE_URL}/health`);
    const data = await response.json();

    if (response.ok && data.status === 'ok') {
      logTest('Health Check', 'pass', 'Server is running');
    } else {
      logTest('Health Check', 'fail', `Status: ${data.status}`);
    }
  } catch (error) {
    logTest('Health Check', 'fail', `Error: ${error.message}`);
  }

  // Test 2: Weather Tool Call
  try {
    const response = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: "What's the weather in Beijing?",
        userId: TEST_USER_ID,
      }),
    });

    const data = await response.json();

    if (
      response.ok &&
      data.toolsCalled &&
      data.toolsCalled.includes('get_weather')
    ) {
      logTest(
        'Weather Tool Call',
        'pass',
        `Tool called: ${data.toolsCalled.join(', ')}\nAnswer: ${data.message.substring(0, 100)}...`
      );
    } else {
      logTest(
        'Weather Tool Call',
        'fail',
        `Expected get_weather tool to be called. Tools called: ${JSON.stringify(data.toolsCalled)}\nAnswer: ${data.message || 'no message'}`
      );
    }
  } catch (error) {
    logTest('Weather Tool Call', 'fail', `Error: ${error.message}`);
  }

  // Test 3: Calculator Tool Call
  try {
    const response = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Calculate 15 * 24',
        userId: TEST_USER_ID,
      }),
    });

    const data = await response.json();

    if (
      response.ok &&
      data.toolsCalled &&
      data.toolsCalled.includes('calculate')
    ) {
      logTest(
        'Calculator Tool Call',
        'pass',
        `Tool called: ${data.toolsCalled.join(', ')}\nAnswer: ${data.message.substring(0, 100)}...`
      );
    } else {
      logTest(
        'Calculator Tool Call',
        'fail',
        `Expected calculate tool to be called. Tools called: ${JSON.stringify(data.toolsCalled)}\nAnswer: ${data.message}`
      );
    }
  } catch (error) {
    logTest('Calculator Tool Call', 'fail', `Error: ${error.message}`);
  }

  // Test 4: Database Tool Call
  try {
    const response = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Show me user with ID 2',
        userId: TEST_USER_ID,
      }),
    });

    const data = await response.json();

    if (
      response.ok &&
      data.toolsCalled &&
      data.toolsCalled.includes('query_database')
    ) {
      logTest(
        'Database Tool Call',
        'pass',
        `Tool called: ${data.toolsCalled.join(', ')}\nAnswer: ${data.message.substring(0, 100)}...`
      );
    } else {
      logTest(
        'Database Tool Call',
        'fail',
        `Expected query_database tool to be called. Tools called: ${JSON.stringify(data.toolsCalled)}\nAnswer: ${data.message}`
      );
    }
  } catch (error) {
    logTest('Database Tool Call', 'fail', `Error: ${error.message}`);
  }

  // Test 5: General Conversation (No Tools)
  try {
    const response = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Tell me a joke about programming',
        userId: TEST_USER_ID,
      }),
    });

    const data = await response.json();

    if (response.ok && (!data.toolsCalled || data.toolsCalled.length === 0)) {
      logTest(
        'General Conversation (No Tools)',
        'pass',
        `No tools called (as expected)\nAnswer: ${data.message.substring(0, 100)}...`
      );
    } else {
      logTest(
        'General Conversation (No Tools)',
        'fail',
        `Expected no tools to be called. Tools called: ${JSON.stringify(data.toolsCalled)}\nAnswer: ${data.message}`
      );
    }
  } catch (error) {
    logTest(
      'General Conversation (No Tools)',
      'fail',
      `Error: ${error.message}`
    );
  }

  // Test 6: Tool Error Handling (Invalid City)
  try {
    const response = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: "What's the weather in Mars?",
        userId: TEST_USER_ID,
      }),
    });

    const data = await response.json();

    if (response.ok && data.message) {
      // Should have a graceful error message
      logTest(
        'Tool Error Handling',
        'pass',
        `Graceful error handling\nAnswer: ${data.message.substring(0, 150)}...`
      );
    } else {
      logTest(
        'Tool Error Handling',
        'fail',
        `Failed to handle error gracefully: ${JSON.stringify(data)}`
      );
    }
  } catch (error) {
    logTest('Tool Error Handling', 'fail', `Error: ${error.message}`);
  }

  // Test 7: Weather Tool - Different City
  try {
    const response = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'How is the weather in Shanghai today?',
        userId: TEST_USER_ID,
      }),
    });

    const data = await response.json();

    if (
      response.ok &&
      data.toolsCalled &&
      data.toolsCalled.includes('get_weather')
    ) {
      logTest(
        'Weather Tool - Shanghai',
        'pass',
        `Tool called: ${data.toolsCalled.join(', ')}\nAnswer: ${data.message.substring(0, 100)}...`
      );
    } else {
      logTest(
        'Weather Tool - Shanghai',
        'fail',
        `Expected get_weather tool. Tools called: ${JSON.stringify(data.toolsCalled)}\nAnswer: ${data.message}`
      );
    }
  } catch (error) {
    logTest('Weather Tool - Shanghai', 'fail', `Error: ${error.message}`);
  }

  // Test 8: Calculator - Complex Expression
  try {
    const response = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Calculate (15 + 3) * 2 - 5',
        userId: TEST_USER_ID,
      }),
    });

    const data = await response.json();

    if (
      response.ok &&
      data.toolsCalled &&
      data.toolsCalled.includes('calculate')
    ) {
      logTest(
        'Calculator - Complex Expression',
        'pass',
        `Tool called: ${data.toolsCalled.join(', ')}\nAnswer: ${data.message.substring(0, 100)}...`
      );
    } else {
      logTest(
        'Calculator - Complex Expression',
        'fail',
        `Expected calculate tool. Tools called: ${JSON.stringify(data.toolsCalled)}\nAnswer: ${data.message}`
      );
    }
  } catch (error) {
    logTest(
      'Calculator - Complex Expression',
      'fail',
      `Error: ${error.message}`
    );
  }

  // Test 9: Database - List All Users
  try {
    const response = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'List all users in the database',
        userId: TEST_USER_ID,
      }),
    });

    const data = await response.json();

    if (
      response.ok &&
      data.toolsCalled &&
      data.toolsCalled.includes('query_database')
    ) {
      logTest(
        'Database - List All Users',
        'pass',
        `Tool called: ${data.toolsCalled.join(', ')}\nAnswer: ${data.message.substring(0, 100)}...`
      );
    } else {
      logTest(
        'Database - List All Users',
        'fail',
        `Expected query_database tool. Tools called: ${JSON.stringify(data.toolsCalled)}\nAnswer: ${data.message}`
      );
    }
  } catch (error) {
    logTest('Database - List All Users', 'fail', `Error: ${error.message}`);
  }

  // Test 10: Context Maintenance with Tool Call
  try {
    // First message
    const response1 = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: "What's the weather in Beijing?",
        userId: TEST_USER_ID,
      }),
    });

    const data1 = await response1.json();

    // Second message referencing first
    const response2 = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'How about Shanghai?',
        userId: TEST_USER_ID,
        conversationHistory: [
          { role: 'user', content: "What's the weather in Beijing?" },
          { role: 'assistant', content: data1.answer },
        ],
      }),
    });

    const data2 = await response2.json();

    if (
      response2.ok &&
      data2.toolsCalled &&
      data2.toolsCalled.includes('get_weather')
    ) {
      logTest(
        'Context Maintenance with Tools',
        'pass',
        `Agent understood context and called weather tool for Shanghai\nAnswer: ${data2.answer.substring(0, 100)}...`
      );
    } else {
      logTest(
        'Context Maintenance with Tools',
        'fail',
        `Expected weather tool for Shanghai. Tools: ${JSON.stringify(data2.toolsCalled)}\nAnswer: ${data2.answer}`
      );
    }
  } catch (error) {
    logTest(
      'Context Maintenance with Tools',
      'fail',
      `Error: ${error.message}`
    );
  }

  // Print summary
  console.log(`${BLUE}============================================${RESET}`);
  console.log(`${BLUE}              Test Summary${RESET}`);
  console.log(`${BLUE}============================================${RESET}`);
  console.log(`Total Tests: ${testsRun}`);
  console.log(`${GREEN}Passed: ${testsPassed}${RESET}`);
  console.log(`${RED}Failed: ${testsFailed}${RESET}`);
  console.log(
    `Success Rate: ${testsRun > 0 ? ((testsPassed / testsRun) * 100).toFixed(1) : 0}%`
  );
  console.log(`${BLUE}============================================${RESET}\n`);

  // Exit with appropriate code
  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runTests().catch((error) => {
  console.error(`${RED}Fatal error running tests:${RESET}`, error);
  process.exit(1);
});

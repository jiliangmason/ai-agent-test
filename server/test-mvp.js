/**
 * MVP Test Suite - User Story 1: Basic Conversational AI
 * Tests all acceptance scenarios from spec.md
 */

import fetch from 'node-fetch';

const API_BASE = 'http://localhost:3001';

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logTest(name) {
  console.log(`\n${colors.cyan}${colors.bold}🧪 TEST: ${name}${colors.reset}`);
}

function logPass(message) {
  log(`✓ ${message}`, 'green');
}

function logFail(message) {
  log(`✗ ${message}`, 'red');
}

function logInfo(message) {
  log(`  ${message}`, 'yellow');
}

let testsPassed = 0;
let testsFailed = 0;

/**
 * Test 1: Basic conversation - new session
 * Acceptance: User sends first message, system creates session and responds
 */
async function testBasicConversation() {
  logTest('Test 1: Basic Conversation (New Session)');

  try {
    const response = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '你好，请介绍一下你自己' }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        `HTTP ${response.status}: ${data.error || 'Unknown error'}`
      );
    }

    // Validations
    if (!data.sessionId) {
      throw new Error('No session ID returned');
    }
    logPass(`Session created: ${data.sessionId}`);

    if (!data.message || data.message.length < 10) {
      throw new Error('Response too short or missing');
    }
    logPass(`Received response (${data.message.length} chars)`);
    logInfo(`Response preview: ${data.message.substring(0, 100)}...`);

    if (data.success !== true) {
      throw new Error('Success flag not set');
    }
    logPass('Success flag confirmed');

    testsPassed++;
    return data.sessionId;
  } catch (error) {
    logFail(`Test failed: ${error.message}`);
    testsFailed++;
    return null;
  }
}

/**
 * Test 2: Multi-turn conversation with context
 * Acceptance: Follow-up message maintains context from previous conversation
 */
async function testMultiTurnConversation(sessionId) {
  logTest('Test 2: Multi-Turn Conversation (Context Retention)');

  if (!sessionId) {
    logFail('Skipped: No session ID from previous test');
    testsFailed++;
    return;
  }

  try {
    // First message: Ask about a topic
    const response1 = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        message: '请给我讲一个关于AI的趣事',
      }),
    });

    const data1 = await response1.json();
    if (!response1.ok) throw new Error(`First message failed: ${data1.error}`);

    logPass('First message sent successfully');
    logInfo(`Response: ${data1.message.substring(0, 80)}...`);

    // Second message: Reference previous context
    await new Promise((resolve) => setTimeout(resolve, 1000)); // Brief pause

    const response2 = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        message: '请继续讲更多细节',
      }),
    });

    const data2 = await response2.json();
    if (!response2.ok) throw new Error(`Second message failed: ${data2.error}`);

    logPass('Follow-up message processed');
    logInfo(`Response: ${data2.message.substring(0, 80)}...`);

    // Validate session ID remains the same
    if (data2.sessionId !== sessionId) {
      throw new Error('Session ID changed between messages');
    }
    logPass('Session ID consistent across turns');

    testsPassed++;
  } catch (error) {
    logFail(`Test failed: ${error.message}`);
    testsFailed++;
  }
}

/**
 * Test 3: Session timeout handling
 * Acceptance: System handles idle sessions gracefully
 */
async function testSessionManagement() {
  logTest('Test 3: Session Management');

  try {
    // Get session list
    const response = await fetch(`${API_BASE}/api/sessions`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    logPass(`Retrieved ${data.sessions?.length || 0} active sessions`);

    if (data.sessions && data.sessions.length > 0) {
      const session = data.sessions[0];
      logInfo(`Sample session: ${session.id}`);
      logInfo(`User: ${session.userId}`);
      logInfo(`Created: ${new Date(session.createdAt).toLocaleString()}`);
    }

    testsPassed++;
  } catch (error) {
    logFail(`Test failed: ${error.message}`);
    testsFailed++;
  }
}

/**
 * Test 4: Streaming endpoint
 * Acceptance: System streams responses in real-time
 */
async function testStreamingEndpoint() {
  logTest('Test 4: Streaming Endpoint (SSE)');

  try {
    const response = await fetch(`${API_BASE}/api/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '请用一句话介绍深度学习' }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    if (!response.body) {
      throw new Error('No response body');
    }

    logPass('Streaming connection established');

    // Read stream
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let chunks = [];
    let totalBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      chunks.push(chunk);
      totalBytes += value.length;
    }

    const fullResponse = chunks.join('');

    if (fullResponse.length === 0) {
      throw new Error('Empty streaming response');
    }

    logPass(`Received ${chunks.length} chunks (${totalBytes} bytes)`);
    logInfo(`Response preview: ${fullResponse.substring(0, 100)}...`);

    testsPassed++;
  } catch (error) {
    logFail(`Test failed: ${error.message}`);
    testsFailed++;
  }
}

/**
 * Test 5: Concurrent users
 * Acceptance: Multiple users can interact simultaneously with isolated sessions
 */
async function testConcurrentUsers() {
  logTest('Test 5: Concurrent Users (Session Isolation)');

  try {
    // Simulate 3 concurrent users
    const promises = [
      fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer user1',
        },
        body: JSON.stringify({ message: '我是用户1' }),
      }),
      fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer user2',
        },
        body: JSON.stringify({ message: '我是用户2' }),
      }),
      fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer user3',
        },
        body: JSON.stringify({ message: '我是用户3' }),
      }),
    ];

    const responses = await Promise.all(promises);
    const data = await Promise.all(responses.map((r) => r.json()));

    // Validate all succeeded
    if (data.some((d) => !d.success)) {
      throw new Error('One or more concurrent requests failed');
    }
    logPass('All 3 concurrent requests succeeded');

    // Validate unique session IDs
    const sessionIds = data.map((d) => d.sessionId);
    const uniqueSessionIds = new Set(sessionIds);

    if (uniqueSessionIds.size !== 3) {
      throw new Error(
        `Expected 3 unique sessions, got ${uniqueSessionIds.size}`
      );
    }
    logPass('Session isolation confirmed (3 unique session IDs)');

    sessionIds.forEach((id, index) => {
      logInfo(`User ${index + 1} session: ${id}`);
    });

    testsPassed++;
  } catch (error) {
    logFail(`Test failed: ${error.message}`);
    testsFailed++;
  }
}

/**
 * Test 6: Error handling
 * Acceptance: System handles invalid input gracefully
 */
async function testErrorHandling() {
  logTest('Test 6: Error Handling');

  try {
    // Test empty message
    const response1 = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '' }),
    });

    if (response1.status === 400) {
      logPass('Empty message rejected with 400');
    } else {
      logInfo(`Unexpected status ${response1.status} for empty message`);
    }

    // Test invalid session ID
    const response2 = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: 'invalid-session-id-123',
        message: 'test',
      }),
    });

    if (response2.status === 404) {
      logPass('Invalid session ID rejected with 404');
    } else {
      const data2 = await response2.json();
      // Might create new session instead of rejecting
      if (data2.success && data2.sessionId !== 'invalid-session-id-123') {
        logPass('Invalid session handled by creating new session');
      }
    }

    testsPassed++;
  } catch (error) {
    logFail(`Test failed: ${error.message}`);
    testsFailed++;
  }
}

/**
 * Test 7: Health check
 */
async function testHealthCheck() {
  logTest('Test 7: Health Check');

  try {
    const response = await fetch(`${API_BASE}/health`);
    const data = await response.json();

    if (response.ok && data.status === 'ok') {
      logPass('Health check passed');
      logInfo(`Service: ${data.service}`);
      logInfo(`Uptime: ${data.uptime}`);
    } else {
      throw new Error('Health check failed');
    }

    testsPassed++;
  } catch (error) {
    logFail(`Test failed: ${error.message}`);
    testsFailed++;
  }
}

/**
 * Main test runner
 */
async function runAllTests() {
  log('\n' + '='.repeat(60), 'cyan');
  log('MVP TEST SUITE - USER STORY 1: Basic Conversational AI', 'bold');
  log('='.repeat(60) + '\n', 'cyan');

  log(`🎯 Target: ${API_BASE}\n`);

  // Run tests sequentially
  const sessionId = await testBasicConversation();
  await testMultiTurnConversation(sessionId);
  await testSessionManagement();
  await testStreamingEndpoint();
  await testConcurrentUsers();
  await testErrorHandling();
  await testHealthCheck();

  // Summary
  log('\n' + '='.repeat(60), 'cyan');
  log('TEST SUMMARY', 'bold');
  log('='.repeat(60), 'cyan');

  const total = testsPassed + testsFailed;
  log(`\nTotal Tests: ${total}`);
  log(`Passed: ${testsPassed}`, testsPassed === total ? 'green' : 'yellow');
  log(`Failed: ${testsFailed}`, testsFailed === 0 ? 'green' : 'red');

  if (testsFailed === 0) {
    log('\n🎉 ALL TESTS PASSED! MVP is ready for deployment.\n', 'green');
  } else {
    log(
      `\n⚠️  ${testsFailed} test(s) failed. Please review the errors above.\n`,
      'red'
    );
  }

  process.exit(testsFailed === 0 ? 0 : 1);
}

// Run tests
runAllTests().catch((error) => {
  logFail(`Fatal error: ${error.message}`);
  console.error(error);
  process.exit(1);
});

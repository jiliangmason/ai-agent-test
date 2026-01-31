import { Response } from 'express';

/**
 * SSE Stream Relay Service
 * Relays LangGraph streaming responses to frontend via Server-Sent Events
 */
export class StreamRelay {
  /**
   * Initialize SSE response headers
   */
  initializeSSE(res: Response): void {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');
  }

  /**
   * Send a chunk of data via SSE
   */
  sendChunk(res: Response, content: string, done: boolean = false): void {
    const data = JSON.stringify({ content, done });
    res.write(`data: ${data}\n\n`);
  }

  /**
   * Send error via SSE
   */
  sendError(res: Response, error: string): void {
    const data = JSON.stringify({ error, done: true });
    res.write(`data: ${data}\n\n`);
  }

  /**
   * End SSE stream
   */
  endStream(res: Response): void {
    res.end();
  }

  /**
   * Relay async generator to SSE response
   * Main relay function that forwards agent stream to frontend
   */
  async relayStream(
    res: Response,
    stream: AsyncGenerator<string>,
    onError?: (error: Error) => void
  ): Promise<void> {
    this.initializeSSE(res);

    try {
      for await (const chunk of stream) {
        this.sendChunk(res, chunk, false);
      }

      // Send completion marker
      this.sendChunk(res, '', true);
      this.endStream(res);
    } catch (error) {
      console.error('[StreamRelay] Error during streaming:', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Streaming error';
      this.sendError(res, errorMessage);
      this.endStream(res);

      if (onError) {
        onError(error as Error);
      }
    }
  }

  /**
   * Relay with timeout protection
   */
  async relayStreamWithTimeout(
    res: Response,
    stream: AsyncGenerator<string>,
    timeoutMs: number = 30000, // 30 seconds default
    onError?: (error: Error) => void
  ): Promise<void> {
    const timeout = setTimeout(() => {
      this.sendError(res, 'Stream timeout');
      this.endStream(res);
    }, timeoutMs);

    try {
      await this.relayStream(res, stream, onError);
    } finally {
      clearTimeout(timeout);
    }
  }
}

// Singleton instance
export const streamRelay = new StreamRelay();

/**
 * Local Embeddings using Transformers.js
 * Provides LangChain-compatible embeddings without external API calls
 */

import { pipeline } from '@xenova/transformers';
import { Embeddings, EmbeddingsParams } from '@langchain/core/embeddings';

export interface LocalEmbeddingsParams extends EmbeddingsParams {
  modelName?: string;
}

export class LocalEmbeddings extends Embeddings {
  modelName: string;
  private pipelineInstance: any = null;

  constructor(params?: LocalEmbeddingsParams) {
    super(params ?? {});
    this.modelName = params?.modelName || 'Xenova/all-MiniLM-L6-v2';
  }

  async initialize(): Promise<void> {
    if (!this.pipelineInstance) {
      console.log(`[LocalEmbeddings] Loading model: ${this.modelName}...`);
      console.log(
        '[LocalEmbeddings] First run will download model (~90MB), subsequent runs use cache'
      );

      this.pipelineInstance = await pipeline(
        'feature-extraction',
        this.modelName
      );

      console.log('[LocalEmbeddings] Model loaded successfully');
    }
  }

  async embedDocuments(texts: string[]): Promise<number[][]> {
    if (!this.pipelineInstance) {
      await this.initialize();
    }

    const embeddings: number[][] = [];

    for (const text of texts) {
      const output = await this.pipelineInstance(text, {
        pooling: 'mean',
        normalize: true,
      });

      // Convert tensor to array
      const embedding = Array.from(output.data as number[]);
      embeddings.push(embedding);
    }

    return embeddings;
  }

  async embedQuery(text: string): Promise<number[]> {
    if (!this.pipelineInstance) {
      await this.initialize();
    }

    const output = await this.pipelineInstance(text, {
      pooling: 'mean',
      normalize: true,
    });

    return Array.from(output.data as number[]);
  }
}

/**
 * In-Memory Vector Database
 * Uses local embeddings for semantic similarity search
 */

import { MemoryVectorStore } from '@langchain/classic/vectorstores/memory';
import { Document } from '@langchain/core/documents';
import { LocalEmbeddings } from './local-embeddings.js';

export interface StoredDocument {
  id: string;
  content: string;
  metadata: {
    source: string;
    title?: string;
    author?: string;
    date?: string;
    page?: number;
    section?: string;
    [key: string]: any;
  };
}

class VectorDatabase {
  private store: MemoryVectorStore | null = null;
  private embeddings: LocalEmbeddings;
  private documents: Map<string, StoredDocument> = new Map();

  constructor() {
    this.embeddings = new LocalEmbeddings({
      modelName: 'Xenova/all-MiniLM-L6-v2',
    });
  }

  async initialize(): Promise<void> {
    console.log(
      '[VectorDB] Initializing vector store with local embeddings...'
    );

    // Initialize embeddings model
    await this.embeddings.initialize();

    // Create vector store
    this.store = new MemoryVectorStore(this.embeddings);

    console.log('[VectorDB] Vector store ready');
  }

  async addDocument(doc: StoredDocument): Promise<void> {
    if (!this.store) throw new Error('Vector store not initialized');

    const langchainDoc = new Document({
      pageContent: doc.content,
      metadata: { ...doc.metadata, id: doc.id },
    });

    await this.store.addDocuments([langchainDoc]);
    this.documents.set(doc.id, doc);

    console.log(`[VectorDB] Added document: ${doc.id}`);
  }

  async addDocuments(docs: StoredDocument[]): Promise<void> {
    if (!this.store) throw new Error('Vector store not initialized');

    const langchainDocs = docs.map(
      (doc) =>
        new Document({
          pageContent: doc.content,
          metadata: { ...doc.metadata, id: doc.id },
        })
    );

    await this.store.addDocuments(langchainDocs);

    docs.forEach((doc) => this.documents.set(doc.id, doc));

    console.log(`[VectorDB] Added ${docs.length} documents`);
  }

  async similaritySearch(
    query: string,
    topK: number = 5,
    minScore: number = 0.5 // Lower threshold for local embeddings
  ): Promise<Array<{ document: StoredDocument; score: number }>> {
    if (!this.store) throw new Error('Vector store not initialized');

    const results = await this.store.similaritySearchWithScore(query, topK);

    console.log(
      `[VectorDB] Raw similarity scores: ${results.map(([_, s]) => s.toFixed(4)).join(', ')}`
    );

    // MemoryVectorStore returns cosine similarity (0-1, higher is better)
    return results
      .filter(([_, score]: [any, number]) => score >= minScore)
      .map(([doc, score]: [any, number]) => ({
        document: {
          id: doc.metadata.id,
          content: doc.pageContent,
          metadata: doc.metadata,
        },
        score,
      }));
  }

  getDocumentCount(): number {
    return this.documents.size;
  }

  getDocument(id: string): StoredDocument | undefined {
    return this.documents.get(id);
  }

  clear(): void {
    this.documents.clear();
    this.store = new MemoryVectorStore(this.embeddings);
    console.log('[VectorDB] Vector store cleared');
  }
}

// Singleton instance
export const vectorDB = new VectorDatabase();

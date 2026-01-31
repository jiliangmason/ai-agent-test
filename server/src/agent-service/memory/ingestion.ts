/**
 * Document Ingestion Pipeline
 * Handles chunking and ingestion of documents into vector store
 */

import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { vectorDB, StoredDocument } from './vector-store.js';
import { v4 as uuidv4 } from 'uuid';

interface DocumentSource {
  content: string;
  metadata: {
    source: string;
    title?: string;
    author?: string;
    date?: string;
  };
}

export class DocumentIngestion {
  private textSplitter: RecursiveCharacterTextSplitter;

  constructor() {
    this.textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000, // ~250 tokens per chunk
      chunkOverlap: 200, // Maintain context between chunks
      separators: ['\n\n', '\n', '. ', ' ', ''],
    });
  }

  async ingestDocument(doc: DocumentSource): Promise<number> {
    console.log(
      `[Ingestion] Processing document: ${doc.metadata.title || doc.metadata.source}`
    );

    // Split document into chunks
    const chunks = await this.textSplitter.createDocuments(
      [doc.content],
      [doc.metadata]
    );

    // Convert to StoredDocument format
    const storedDocs: StoredDocument[] = chunks.map(
      (chunk: any, index: number) => ({
        id: uuidv4(),
        content: chunk.pageContent,
        metadata: {
          ...doc.metadata,
          section: `chunk_${index + 1}`,
          totalChunks: chunks.length,
        },
      })
    );

    // Add to vector store
    await vectorDB.addDocuments(storedDocs);

    console.log(`[Ingestion] Created ${chunks.length} chunks from document`);
    return chunks.length;
  }

  async ingestMultiple(docs: DocumentSource[]): Promise<number> {
    let totalChunks = 0;

    for (const doc of docs) {
      const chunkCount = await this.ingestDocument(doc);
      totalChunks += chunkCount;
    }

    console.log(
      `[Ingestion] Ingested ${docs.length} documents (${totalChunks} total chunks)`
    );
    return totalChunks;
  }
}

export const documentIngestion = new DocumentIngestion();

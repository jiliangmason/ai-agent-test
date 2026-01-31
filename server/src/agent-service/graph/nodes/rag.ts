/**
 * RAG (Retrieval-Augmented Generation) Node
 * Retrieves relevant documents from knowledge base and synthesizes answers
 */

import { GraphState } from '../state.js';
import { vectorDB } from '../../memory/vector-store.js';
import { generateText } from '../../../shared/llm.js';
import { Message } from '../../../shared/types.js';

export async function ragNode(state: GraphState): Promise<Partial<GraphState>> {
  console.log('[RAGNode] Retrieving knowledge base documents...');

  try {
    // Perform similarity search
    const results = await vectorDB.similaritySearch(
      state.userMessage,
      5, // Retrieve top 5 most relevant chunks
      0.3 // Minimum similarity threshold (lower for local embeddings)
    );

    if (results.length === 0) {
      console.log('[RAGNode] No relevant documents found');
      return {
        knowledgeContext: null,
        retrievedDocuments: [],
        citations: [],
        currentNode: 'rag',
      };
    }

    console.log(`[RAGNode] Retrieved ${results.length} relevant documents`);

    // Format context from retrieved documents
    const context = results
      .map((result, index) => {
        return `[Document ${index + 1}] (Source: ${result.document.metadata.source}, Relevance: ${(result.score * 100).toFixed(1)}%)\n${result.document.content}`;
      })
      .join('\n\n---\n\n');

    // Generate answer using RAG
    const ragPrompt = `You are a helpful AI assistant. Answer the user's question based on the following knowledge base documents. Always cite your sources by referring to the document numbers.

Retrieved Documents:
${context}

User Question: "${state.userMessage}"

Instructions:
1. Answer the question using ONLY information from the retrieved documents
2. If the documents don't contain sufficient information, say so explicitly
3. Cite sources by referencing [Document N]
4. Be concise but comprehensive
5. If multiple documents provide relevant information, synthesize them

Generate your answer:`;

    const messages: Message[] = [{ role: 'user', content: ragPrompt }];
    const answer = await generateText(messages, {
      enableReasoning: false,
      temperature: 0.3, // Lower temperature for factual accuracy
    });

    console.log('[RAGNode] Generated answer from knowledge base');

    // Extract citations
    const citations = results.map((result, index) => ({
      documentId: result.document.id,
      source: result.document.metadata.source,
      title: result.document.metadata.title,
      relevance: result.score,
      snippet: result.document.content.substring(0, 200) + '...',
    }));

    return {
      finalAnswer: answer,
      knowledgeContext: context,
      retrievedDocuments: results.map((r) => r.document),
      citations,
      currentNode: 'rag',
    };
  } catch (error) {
    console.error('[RAGNode] Error:', error);
    return {
      knowledgeContext: null,
      retrievedDocuments: [],
      citations: [],
      currentNode: 'rag',
      error: error instanceof Error ? error.message : 'RAG retrieval failed',
    };
  }
}

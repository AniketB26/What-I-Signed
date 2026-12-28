import { generateSingleEmbedding } from '../ai/embedding.service.js';
import { retrieveRelevantChunks } from './retriever.service.js';
import { generateText, streamText } from '../ai/llm.provider.js';
import logger from '../../utils/logger.js';

const COMPARE_SYSTEM_PROMPT = `You are a legal document comparison expert. Compare the two documents based on the given topic.

Structure your comparison as follows:
1. **Overview**: Brief summary of each document's position on the topic
2. **Key Differences**: Point-by-point comparison of differences
3. **Key Similarities**: Common clauses or terms
4. **Which is more favorable?**: Assessment of which document is more favorable to the user on this topic, and why
5. **Red Flags**: Any concerning discrepancies or clauses in either document
6. **Recommendation**: Practical advice based on the comparison

Rules:
- Cite specific clauses from each document with document names
- Be objective and thorough
- Use simple, accessible language
- If information is missing from one document, note it explicitly`;

const buildComparePrompt = (chunksA, chunksB, topic, fallbackNameA, fallbackNameB) => {
  const contextA = chunksA
    .map((c, i) => `[Doc A - Excerpt ${i + 1}, Page ${c.metadata?.pageNumber || '?'}]\n${c.text}`)
    .join('\n\n');

  const contextB = chunksB
    .map((c, i) => `[Doc B - Excerpt ${i + 1}, Page ${c.metadata?.pageNumber || '?'}]\n${c.text}`)
    .join('\n\n');

  const docAName = chunksA[0]?.metadata?.docName || fallbackNameA || 'Document A';
  const docBName = chunksB[0]?.metadata?.docName || fallbackNameB || 'Document B';

  return {
    docAName,
    docBName,
    userPrompt: `Compare these two documents on the topic: "${topic}"

--- Document A: "${docAName}" ---
${contextA || 'No relevant excerpts found for this topic.'}

--- Document B: "${docBName}" ---
${contextB || 'No relevant excerpts found for this topic.'}`,
  };
};

const retrieveCompareChunks = async (docIdA, docIdB, topic, userId) => {
  const topicEmbedding = generateSingleEmbedding(topic);
  const [chunksA, chunksB] = await Promise.all([
    retrieveRelevantChunks(topicEmbedding, userId, { documentId: docIdA }, 8, { queryText: topic }),
    retrieveRelevantChunks(topicEmbedding, userId, { documentId: docIdB }, 8, { queryText: topic }),
  ]);
  return { chunksA, chunksB };
};

/**
 * Compare two documents on a specific topic.
 * Embeds the topic, retrieves relevant chunks from both documents, and generates a comparison.
 * @param {string} docIdA - First document ID
 * @param {string} docIdB - Second document ID
 * @param {string} topic - Topic to compare on
 * @param {string} userId - User ID for data isolation
 * @param {{ nameA?: string, nameB?: string }} [names]
 * @returns {Promise<string>} Comparison analysis text
 */
export const compareDocuments = async (docIdA, docIdB, topic, userId, names = {}) => {
  const { chunksA, chunksB } = await retrieveCompareChunks(docIdA, docIdB, topic, userId);
  const { userPrompt } = buildComparePrompt(chunksA, chunksB, topic, names.nameA, names.nameB);

  const comparison = await generateText(COMPARE_SYSTEM_PROMPT, userPrompt, {
    temperature: 0.3,
    maxTokens: 4096,
  });

  logger.info('Document comparison complete', {
    docIdA,
    docIdB,
    topic,
    chunksA: chunksA.length,
    chunksB: chunksB.length,
  });

  return comparison;
};

/**
 * Stream a comparison so the client can render incrementally and keep the HTTP
 * connection alive on hosts with short request timeouts (e.g. Render).
 */
export async function* streamCompareDocuments(docIdA, docIdB, topic, userId, names = {}) {
  const { chunksA, chunksB } = await retrieveCompareChunks(docIdA, docIdB, topic, userId);
  const { userPrompt } = buildComparePrompt(chunksA, chunksB, topic, names.nameA, names.nameB);

  logger.info('Streaming document comparison', {
    docIdA,
    docIdB,
    topic,
    chunksA: chunksA.length,
    chunksB: chunksB.length,
  });

  yield* streamText(COMPARE_SYSTEM_PROMPT, userPrompt, {
    temperature: 0.3,
    maxTokens: 4096,
  });
}

import { queryVectors } from '../vector/pinecone.service.js';
import Chunk from '../../models/Chunk.js';
import logger from '../../utils/logger.js';
import { searchKeywordChunks } from './keyword.service.js';
import { reciprocalRankFusion } from './fusion.service.js';

const enrichChunks = async (results, userId, hybrid) => {
  const pineconeIds = results.filter((result) => !result.text).map((result) => result.id);
  if (!pineconeIds.length) return results;

  let chunks = [];
  try {
    chunks = await Chunk.find({ pineconeId: { $in: pineconeIds }, userId }).lean();
  } catch (error) {
    if (!hybrid) throw error;
    logger.warn('Chunk enrichment failed; using Pinecone excerpts', { error: error.message });
  }

  const chunkMap = new Map(chunks.map((chunk) => [chunk.pineconeId, chunk]));
  return results.map((result) => {
    if (result.text) return result;
    const storedChunk = chunkMap.get(result.id);
    return {
      ...result,
      text: storedChunk?.text ?? result.metadata?.text ?? '',
      metadata: {
        ...result.metadata,
        docName: storedChunk?.metadata?.docName ?? result.metadata?.docName ?? '',
        docType: storedChunk?.metadata?.docType ?? result.metadata?.docType ?? '',
        pageNumber: storedChunk?.metadata?.pageNumber ?? result.metadata?.pageNumber,
        chunkIndex: storedChunk?.metadata?.chunkIndex ?? result.metadata?.chunkIndex,
      },
    };
  });
};

/**
 * Retrieve Pinecone matches and optionally fuse with BM25 keyword matches.
 * @param {number[] | Promise<number[]>} queryEmbedding - Query embedding or pending embedding
 * @param {string} userId - User ID for filtering
 * @param {{ documentId?: string, docType?: string }} [filters={}] - Optional filters
 * @param {number} [topK=10] - Number of top results
 * @param {{ queryText?: string }} [options]
 */
export const retrieveRelevantChunks = async (queryEmbedding, userId, filters = {}, topK = 10, options = {}) => {
  const { queryText } = options;
  if (!queryText?.trim()) {
    const results = await queryVectors(await queryEmbedding, userId, filters, topK);
    return enrichChunks(results, userId, false);
  }

  const candidateK = Math.max(topK * 2, 20);
  const [semantic, keyword] = await Promise.allSettled([
    Promise.resolve(queryEmbedding).then((embedding) => queryVectors(embedding, userId, filters, candidateK)),
    searchKeywordChunks(queryText, userId, filters, candidateK),
  ]);

  if (semantic.status === 'rejected') {
    logger.warn('Semantic retrieval failed', { error: semantic.reason?.message });
  }
  if (keyword.status === 'rejected') {
    logger.warn('Keyword retrieval failed', { error: keyword.reason?.message });
  }
  if (semantic.status === 'rejected' && keyword.status === 'rejected') {
    throw new AggregateError([semantic.reason, keyword.reason], 'Both retrieval branches failed');
  }

  const results = reciprocalRankFusion(semantic.value ?? [], keyword.value ?? [], { k: topK, topK });
  return enrichChunks(results, userId, true);
};

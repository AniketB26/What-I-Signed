import { GoogleGenerativeAI, TaskType } from '@google/generative-ai';
import logger from '../../utils/logger.js';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const EMBEDDING_MODEL = 'gemini-embedding-001';
const OUTPUT_DIMENSIONALITY = 768;
const BATCH_SIZE = 50;

export const normalizeVector = (vector) => {
  const norm = Math.hypot(...vector);
  return norm === 0 ? vector : vector.map((value) => value / norm);
};

/**
 * Generate embeddings for multiple texts in batches of 50.
 * @param {string[]} texts - Array of text strings to embed
 * @param {{ taskType?: TaskType }} [options]
 * @returns {Promise<number[][]>} Array of embedding vectors
 */
export const generateEmbeddings = async (texts, { taskType = TaskType.RETRIEVAL_DOCUMENT } = {}) => {
  const model = genAI.getGenerativeModel({ model: EMBEDDING_MODEL });
  const allEmbeddings = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);

    const result = await model.batchEmbedContents({
      requests: batch.map((text) => ({
        content: { parts: [{ text }] },
        taskType,
        outputDimensionality: OUTPUT_DIMENSIONALITY,
      })),
    });

    const batchEmbeddings = result.embeddings.map((e) => normalizeVector(e.values));
    allEmbeddings.push(...batchEmbeddings);

    logger.debug(`Embedded batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(texts.length / BATCH_SIZE)}`);
  }

  logger.info('Batch embedding complete', { totalTexts: texts.length, totalEmbeddings: allEmbeddings.length });
  return allEmbeddings;
};

/**
 * Generate a single embedding for one text.
 * @param {string} text - Text to embed
 * @param {{ taskType?: TaskType }} [options]
 * @returns {Promise<number[]>} Embedding vector
 */
export const generateSingleEmbedding = async (text, { taskType = TaskType.RETRIEVAL_QUERY } = {}) => {
  const model = genAI.getGenerativeModel({ model: EMBEDDING_MODEL });

  const result = await model.embedContent({
    content: { parts: [{ text }] },
    taskType,
    outputDimensionality: OUTPUT_DIMENSIONALITY,
  });

  return normalizeVector(result.embedding.values);
};

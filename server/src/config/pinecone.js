import { Pinecone } from '@pinecone-database/pinecone';
import logger from '../utils/logger.js';

let pineconeIndex;

/**
 * Get the Pinecone index reference.
 * @returns {import('@pinecone-database/pinecone').Index}
 */
export const getPineconeIndex = () => {
  if (pineconeIndex) return pineconeIndex;
  const apiKey = process.env.PINECONE_API_KEY?.trim();
  if (!apiKey) throw new Error('PINECONE_API_KEY is not configured');
  const indexName = process.env.PINECONE_INDEX || 'wdis-documents';
  pineconeIndex = new Pinecone({ apiKey }).index(indexName);
  logger.info(`Using Pinecone index: ${indexName}`);
  return pineconeIndex;
};

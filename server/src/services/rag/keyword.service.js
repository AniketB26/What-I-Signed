import Chunk from '../../models/Chunk.js';

const STOP_WORDS = new Set(
  'a an and are as at be been but by do does for from had has have how i in is it its me my of on or our that the their them there these they this to was were what when where which who will with would you your'.split(' ')
);
const TOKEN_PATTERN = /(?:\p{Sc}\d+(?:,\d{3})*(?:\.\d+)?|\d+(?:,\d{3})*(?:\.\d+)?%|\d+(?:\.[\p{L}\p{N}]+)*(?:\([a-z0-9]+\))+|\d+(?:\.[\p{L}\p{N}]+)+|[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*)/gu;
const IDENTIFIER_PATTERN = /^(?:\p{Sc}|\d+(?:[.%(]|,\d{3}))/u;
const WHOLE_CURRENCY_PATTERN = /^(\p{Sc}\d+)\.0+$/u;

const rawTokens = (text) => ((text ?? '')
  .toLowerCase()
  .replace(/[\u2014\u2015]/g, ' ')
  .replace(/[\u2010-\u2013\u2212\ufe58\ufe63\uff0d]/g, '-')
  .replace(/\b\d{1,3}(?:,\d{3})+(?!\d|,\d)/g, (number) => number.replaceAll(',', ''))
  .match(TOKEN_PATTERN) ?? [])
  .map((token) => token.replace(WHOLE_CURRENCY_PATTERN, '$1'));

export const tokenize = (text) => rawTokens(text).filter((token) => !STOP_WORDS.has(token));

const phrasePairs = (tokens) => {
  const pairs = [];
  let previous = -1;
  for (let i = 0; i < tokens.length; i++) {
    if (STOP_WORDS.has(tokens[i])) continue;
    if (previous >= 0) pairs.push(tokens.slice(previous, i + 1).join(' '));
    previous = i;
  }
  return pairs;
};

export const scoreChunksBM25 = (query, chunks, { k1 = 1.5, b = 0.75 } = {}) => {
  const queryTokens = rawTokens(query);
  const terms = new Set(queryTokens.filter((term) => !STOP_WORDS.has(term)));
  if (terms.size === 0 || chunks.length === 0) return [];

  const queryPairs = new Set(phrasePairs(queryTokens));
  const documentFrequencies = new Map();
  let totalLength = 0;
  const corpus = chunks.map((chunk) => {
    const textTokens = rawTokens(chunk.text);
    const nameTokens = rawTokens(chunk.metadata?.docName);
    const frequencies = new Map();
    let length = 0;

    for (const token of [...textTokens, ...nameTokens]) {
      if (STOP_WORDS.has(token)) continue;
      length++;
      if (terms.has(token)) frequencies.set(token, (frequencies.get(token) ?? 0) + 1);
    }
    for (const term of frequencies.keys()) {
      documentFrequencies.set(term, (documentFrequencies.get(term) ?? 0) + 1);
    }
    totalLength += length;
    return { chunk, textTokens, nameTokens, frequencies, length };
  });

  if (totalLength === 0) return [];
  const avgLength = totalLength / corpus.length;
  const idf = new Map([...documentFrequencies].map(([term, count]) => [
    term,
    Math.log1p((corpus.length - count + 0.5) / (count + 0.5)),
  ]));

  return corpus.flatMap(({ chunk, textTokens, nameTokens, frequencies, length }) => {
    if (frequencies.size === 0) return [];
    const lengthPenalty = k1 * (1 - b + b * (length / avgLength));
    let score = 0;
    for (const [term, frequency] of frequencies) {
      score += idf.get(term) * (frequency * (k1 + 1)) / (frequency + lengthPenalty);
    }

    const exactIdentifier = [...frequencies.keys()].some((term) => IDENTIFIER_PATTERN.test(term));
    const exactPhrase = queryPairs.size > 0 && (
      phrasePairs(textTokens).some((pair) => queryPairs.has(pair)) ||
      phrasePairs(nameTokens).some((pair) => queryPairs.has(pair))
    );
    return [{ ...chunk, score: score * (1 + 0.1 * Number(exactIdentifier) + 0.1 * Number(exactPhrase)) }];
  }).sort((a, b) => b.score - a.score);
};

export const searchKeywordChunks = async (queryText, userId, filters = {}, topK = 20) => {
  if (!tokenize(queryText).length || topK <= 0) return [];

  const scope = { userId };
  if (filters.documentId) scope.documentId = filters.documentId;
  if (filters.docType) scope['metadata.docType'] = filters.docType;
  const chunks = await Chunk.find(scope, { text: 1, pineconeId: 1, documentId: 1, metadata: 1 }).lean();

  return scoreChunksBM25(queryText, chunks).slice(0, topK).map((chunk) => ({
    id: chunk.pineconeId,
    score: chunk.score,
    text: chunk.text,
    metadata: { ...chunk.metadata, documentId: chunk.documentId.toString() },
  }));
};

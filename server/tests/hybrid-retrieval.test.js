import test from 'node:test';
import assert from 'node:assert/strict';
import { TaskType } from '@google/generative-ai';
import Chunk from '../src/models/Chunk.js';
import { generateEmbeddings, generateSingleEmbedding, normalizeVector } from '../src/services/ai/embedding.service.js';
import { reciprocalRankFusion } from '../src/services/rag/fusion.service.js';
import { scoreChunksBM25, searchKeywordChunks, tokenize } from '../src/services/rag/keyword.service.js';

process.env.PINECONE_API_KEY ||= 'test-key';
const { getPineconeIndex } = await import('../src/config/pinecone.js');
const pineconeIndex = getPineconeIndex();
const { retrieveRelevantChunks } = await import('../src/services/rag/retriever.service.js');

const userId = '000000000000000000000001';
const documentId = '000000000000000000000002';
const filters = { documentId, docType: 'lease' };
const embedding = [0.6, 0.8];
const chunk = (pineconeId, text, docName = '') => ({
  pineconeId, text, documentId,
  metadata: { docName, docType: 'lease', pageNumber: 1, chunkIndex: 0 },
});
const match = (id, score = 0.9) => ({ id, score, metadata: { documentId, text: 'Stored excerpt' } });

test('normalizes vectors without mutating them and leaves zero/empty vectors safe', () => {
  const original = [3, 4];
  assert.deepEqual(normalizeVector(original), embedding);
  assert.deepEqual(original, [3, 4]);
  assert.ok(Math.abs(Math.hypot(...normalizeVector([2, -3, 4])) - 1) <= Number.EPSILON);
  assert.deepEqual(normalizeVector([0, 0]), [0, 0]);
  assert.deepEqual(normalizeVector([]), []);
});

test('Gemini requests retain 768 dimensions and use role-specific task types with overrides', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async (_url, init) => {
    const body = JSON.parse(init.body);
    return new Response(JSON.stringify(body.requests
      ? { embeddings: body.requests.map(() => ({ values: [3, 4] })) }
      : { embedding: { values: [3, 4] } }));
  });
  assert.deepEqual(await generateEmbeddings(['clause']), [embedding]);
  assert.deepEqual(await generateSingleEmbedding('question'), embedding);
  await generateEmbeddings(['clause'], { taskType: TaskType.SEMANTIC_SIMILARITY });
  await generateSingleEmbedding('question', { taskType: TaskType.SEMANTIC_SIMILARITY });
  assert.deepEqual(await generateEmbeddings([]), []);
  const bodies = fetch.mock.calls.map(({ arguments: [, init] }) => JSON.parse(init.body));
  assert.deepEqual(bodies.map((body) => (body.requests?.[0] ?? body).taskType), [
    TaskType.RETRIEVAL_DOCUMENT, TaskType.RETRIEVAL_QUERY, TaskType.SEMANTIC_SIMILARITY, TaskType.SEMANTIC_SIMILARITY,
  ]);
  for (const body of bodies) assert.equal((body.requests?.[0] ?? body).outputDimensionality, 768);
  assert.equal(bodies[0].requests[0].model, 'models/gemini-embedding-001');
});

test('legal tokenization retains exact identifiers, hyphens, currency, and percentages', () => {
  assert.deepEqual(tokenize('What is non-compete or auto‑renewal in §14.2 and 3.1.a at $1,500.25 or 30%?'), [
    'non-compete', 'auto-renewal', '14.2', '3.1.a', '$1500.25', '30%',
  ]);
  assert.deepEqual(tokenize(''), []);
});

test('BM25 matches grouped currency and Unicode dashes in both query and text', () => {
  const corpus = [
    chunk('fee', 'The fee is $1,500.00.'),
    chunk('bigger', 'The fee is $1,500,000.00.'),
    chunk('restriction', 'There is a non–compete clause.'),
  ];
  for (const [query, expected] of [
    ['$1500.00', 'fee'],
    ['$1,500.00', 'fee'],
    ['$1500000.00', 'bigger'],
    ['non-compete', 'restriction'],
  ]) {
    assert.deepEqual(scoreChunksBM25(query, corpus).map(({ pineconeId }) => pineconeId), [expected]);
  }
  assert.deepEqual(tokenize('1, 500'), ['1', '500']);
});

test('BM25 separates em dashes and horizontal bars but preserves en-dash compounds', () => {
  const corpus = [
    chunk('em', 'Notice—termination requires consent'),
    chunk('bar', 'Notice―termination requires consent'),
    chunk('compound', 'There is a non–compete clause.'),
  ];
  assert.deepEqual(scoreChunksBM25('termination', corpus).map(({ pineconeId }) => pineconeId), ['em', 'bar']);
  assert.deepEqual(scoreChunksBM25('non-compete', corpus).map(({ pineconeId }) => pineconeId), ['compound']);
  assert.deepEqual(scoreChunksBM25('non—compete', corpus), []);
});

test('BM25 boosts adjacent phrases and exact identifiers without matching numeric prefixes', () => {
  const scores = scoreChunksBM25('early termination', [
    chunk('separate', 'early notice termination'),
    chunk('adjacent', 'early termination notice'),
  ]);
  assert.deepEqual(scores.map(({ pineconeId }) => pineconeId), ['adjacent', 'separate']);
  assert.ok(scores[0].score > scores[1].score);
  const legalPhrase = scoreChunksBM25('termination for convenience', [
    chunk('separate', 'termination and convenience'),
    chunk('exact', 'termination for convenience'),
  ]);
  assert.ok(legalPhrase[0].score > legalPhrase[1].score);
  assert.equal(legalPhrase[0].pineconeId, 'exact');
  const exact = scoreChunksBM25('14.2', [chunk('other', '14.21'), chunk('exact', '14.2')]);
  assert.deepEqual(exact.map(({ pineconeId }) => pineconeId), ['exact']);
  assert.equal(exact[0].score, 1.1 * Math.log(2));
});

test('BM25 matches equivalent whole currency amounts in either direction', () => {
  const corpus = [
    chunk('decimal', 'The fee is $1,500.00.'),
    chunk('whole', 'The fee is $1,500.'),
    chunk('fractional', 'The fee is $1,500.50.'),
  ];
  for (const query of ['$1,500', '$1,500.00']) {
    const ids = scoreChunksBM25(query, corpus).map(({ pineconeId }) => pineconeId);
    assert.deepEqual(ids.sort(), ['decimal', 'whole']);
  }
  assert.deepEqual(tokenize('1500.00 $1500.50 14.0(a)'), ['1500.00', '$1500.50', '14.0(a)']);
});

test('BM25 keeps dotted section numbers distinct from plain numbers', () => {
  const corpus = [
    chunk('days', 'Notice is due within 14 days.'),
    chunk('section', 'Section 14.0 applies to written notices.'),
  ];
  assert.deepEqual(scoreChunksBM25('14.0', corpus).map(({ pineconeId }) => pineconeId), ['section']);
  assert.deepEqual(scoreChunksBM25('14', corpus).map(({ pineconeId }) => pineconeId), ['days']);
});

test('BM25 preserves nested subsection IDs and excludes shorter sibling subsections', () => {
  assert.deepEqual(tokenize('§14.2(a), §3(b), and §14.2(a)(i)'), ['14.2(a)', '3(b)', '14.2(a)(i)']);
  const results = scoreChunksBM25('14.2(a)', [
    chunk('sibling', '14.2(b) Notice'),
    chunk('exact', '14.2(a) Written notice requires prior approval from both parties.'),
    chunk('nested', '14.2(a)(i) Written notice.'),
    chunk('parent', '14.2 Notice'),
  ]);
  assert.deepEqual(results.map(({ pineconeId }) => pineconeId), ['exact']);
});

test('BM25 scores titles, favors shorter matches, and omits non-matches and empty inputs', () => {
  const corpus = [
    chunk('long', 'indemnity notice term payment liability'),
    chunk('short', 'indemnity notice'),
    chunk('title', 'notice', 'Indemnity'),
    chunk('none', 'renewal'),
  ];
  assert.deepEqual(scoreChunksBM25('indemnity', corpus).map(({ pineconeId }) => pineconeId), ['short', 'title', 'long']);
  assert.deepEqual(scoreChunksBM25('indemnity', corpus, { b: 0 }).map(({ pineconeId }) => pineconeId), ['long', 'short', 'title']);
  for (const query of ['', 'in the and', 'assignability']) assert.deepEqual(scoreChunksBM25(query, corpus), []);
  assert.deepEqual(scoreChunksBM25('indemnity', []), []);
});

test('keyword search scopes MongoDB to the user and filters and returns positive matches in retriever shape', async (t) => {
  const find = t.mock.method(Chunk, 'find', () => ({
    lean: async () => [chunk('exact', '14.2 notice', 'My lease'), chunk('none', '14.21 notice')],
  }));
  const results = await searchKeywordChunks('14.2', userId, filters, 1);
  assert.deepEqual(find.mock.calls[0].arguments[0], { userId, documentId, 'metadata.docType': 'lease' });
  assert.equal(results.length, 1);
  assert.ok(results[0].score > 0);
  assert.deepEqual({ ...results[0], score: 1 }, {
    id: 'exact', score: 1, text: '14.2 notice',
    metadata: { documentId, docName: 'My lease', docType: 'lease', pageNumber: 1, chunkIndex: 0 },
  });
  assert.deepEqual(await searchKeywordChunks('and the', userId), []);
  assert.equal(find.mock.callCount(), 1);
});

test('RRF merges ranks, preserves full text, and counts a duplicate at most once per source', () => {
  const [both, semanticOnly, keywordOnly] = reciprocalRankFusion(
    [match('semantic'), match('both', 0.8), match('both', 0.7)],
    [{ id: 'both', score: 4, text: 'Full text' }, { id: 'keyword', score: 3 }],
  );
  assert.deepEqual(both, {
    ...match('both'), text: 'Full text', score: 0.6 / 62 + 0.4 / 61, rrfScore: 0.6 / 62 + 0.4 / 61,
    semanticScore: 0.8, keywordScore: 4, semanticRank: 2, keywordRank: 1, retrievalSources: ['semantic', 'keyword'],
  });
  assert.deepEqual(semanticOnly.retrievalSources, ['semantic']);
  assert.equal(semanticOnly.keywordScore, null);
  assert.deepEqual(keywordOnly.retrievalSources, ['keyword']);
  assert.equal(keywordOnly.semanticRank, null);
});

test('RRF supports custom weights, topK, and empty results', () => {
  assert.deepEqual(reciprocalRankFusion([], []), []);
  const [hit] = reciprocalRankFusion([match('s')], [match('k', 2)], {
    k: 10, semanticWeight: 0.2, keywordWeight: 0.8, topK: 1,
  });
  assert.equal(hit.id, 'k');
  assert.equal(hit.score, 0.8 / 11);
});

test('hybrid searches while embedding is pending, widens candidates, and enriches only semantic-only hits', async (t) => {
  let resolveEmbedding;
  const query = new Promise((resolve) => { resolveEmbedding = resolve; });
  const find = t.mock.method(Chunk, 'find', (scope) => ({
    lean: async () => {
      if (scope.pineconeId) return [chunk('semantic', 'Full semantic text')];
      resolveEmbedding(embedding);
      return [chunk('both', 'Full 14.2 text'), chunk('keyword', '14.2')];
    },
  }));
  const semantic = t.mock.method(pineconeIndex, 'query', async () => ({
    matches: [match('semantic'), match('both')],
  }));
  const results = await retrieveRelevantChunks(query, userId, filters, 11, { queryText: '14.2' });
  assert.deepEqual(semantic.mock.calls[0].arguments[0], {
    vector: embedding, topK: 22, includeMetadata: true,
    filter: { userId: { $eq: userId }, documentId: { $eq: documentId }, docType: { $eq: 'lease' } },
  });
  assert.deepEqual(results.map(({ id, text }) => [id, text]), [
    ['both', 'Full 14.2 text'], ['semantic', 'Full semantic text'], ['keyword', '14.2'],
  ]);
  assert.equal(results[1].metadata.chunkIndex, 0);
  assert.equal(find.mock.callCount(), 2);
  assert.deepEqual(find.mock.calls[1].arguments[0], { userId, pineconeId: { $in: ['semantic'] } });
});

test('hybrid degrades to keyword for Pinecone errors and embedding errors', async (t) => {
  t.mock.method(Chunk, 'find', () => ({ lean: async () => [chunk('keyword', 'Clause 14.2')] }));
  const pinecone = t.mock.method(pineconeIndex, 'query', async () => { throw new Error('offline'); });
  for (const vector of [embedding, { then: (_resolve, reject) => reject(new Error('embedding unavailable')) }]) {
    const results = await retrieveRelevantChunks(vector, userId, {}, 1, { queryText: '14.2' });
    assert.deepEqual(results.map(({ id, retrievalSources }) => [id, retrievalSources]), [['keyword', ['keyword']]]);
  }
  assert.equal(pinecone.mock.callCount(), 1);
  assert.equal(pinecone.mock.calls[0].arguments[0].topK, 20);
});

test('a leading exact keyword hit reaches the final shortlist even when Pinecone fills its candidate pool', async (t) => {
  t.mock.method(Chunk, 'find', (scope) => ({
    lean: async () => scope.pineconeId ? [] : [chunk('keyword', 'Section 14.2')],
  }));
  t.mock.method(pineconeIndex, 'query', async () => ({
    matches: Array.from({ length: 20 }, (_, i) => match(`semantic-${i}`)),
  }));
  const results = await retrieveRelevantChunks(embedding, userId, {}, 10, { queryText: '14.2' });
  assert.equal(results.length, 10);
  assert.deepEqual(results.find(({ id }) => id === 'keyword')?.retrievalSources, ['keyword']);
});

test('hybrid keeps semantic excerpts when MongoDB keyword search and enrichment fail', async (t) => {
  t.mock.method(Chunk, 'find', () => ({ lean: async () => { throw new Error('offline'); } }));
  t.mock.method(pineconeIndex, 'query', async () => ({ matches: [match('semantic'), match('lower')] }));
  const results = await retrieveRelevantChunks(embedding, userId, {}, 1, { queryText: '14.2' });
  assert.deepEqual(results.map(({ id, text, retrievalSources }) => [id, text, retrievalSources]), [
    ['semantic', 'Stored excerpt', ['semantic']],
  ]);
});

test('semantic-only calls keep the original topK, shape and vector score', async (t) => {
  const find = t.mock.method(Chunk, 'find', () => ({ lean: async () => [chunk('semantic', 'Full text')] }));
  const semantic = t.mock.method(pineconeIndex, 'query', async () => ({ matches: [match('semantic')] }));
  const results = await retrieveRelevantChunks(embedding, userId, {}, 3);
  assert.equal(semantic.mock.calls[0].arguments[0].topK, 3);
  assert.deepEqual(find.mock.calls[0].arguments[0], { userId, pineconeId: { $in: ['semantic'] } });
  assert.deepEqual(results, [{
    ...match('semantic'), text: 'Full text',
    metadata: { ...match('semantic').metadata, docName: '', docType: 'lease', pageNumber: 1, chunkIndex: 0 },
  }]);
});

test('empty hybrid results do not enrich; two failed branches report an error', async (t) => {
  const find = t.mock.method(Chunk, 'find', () => ({ lean: async () => [] }));
  const semantic = t.mock.method(pineconeIndex, 'query', async () => ({ matches: [] }));
  assert.deepEqual(await retrieveRelevantChunks(embedding, userId, {}, 3, { queryText: '14.2' }), []);
  assert.equal(find.mock.callCount(), 1);
  semantic.mock.mockImplementation(async () => { throw new Error('Pinecone offline'); });
  find.mock.mockImplementation(() => { throw new Error('MongoDB offline'); });
  await assert.rejects(retrieveRelevantChunks(embedding, userId, {}, 3, { queryText: '14.2' }), {
    name: 'AggregateError', message: 'Both retrieval branches failed',
  });
});

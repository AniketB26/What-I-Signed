import assert from 'node:assert/strict';
import test from 'node:test';
import { generateText, streamText } from '../src/services/ai/llm.provider.js';
import { queryVectors } from '../src/services/vector/pinecone.service.js';

test('Express imports without optional providers, which fail only if called', async (t) => {
  const previousKeys = Object.fromEntries(['PINECONE_API_KEY', 'GROQ_API_KEY'].map((key) => [key, process.env[key]]));
  for (const key of Object.keys(previousKeys)) delete process.env[key];
  t.after(() => {
    for (const [key, value] of Object.entries(previousKeys)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  const { default: app } = await import('../src/app.js');
  assert.equal(typeof app.listen, 'function');
  await assert.rejects(queryVectors([1], 'user'), /PINECONE_API_KEY is not configured/);
  t.mock.method(globalThis, 'fetch', async () => Response.json({ error: { message: 'Busy' } }, { status: 503 }));
  await assert.rejects(generateText('system', 'question'), /GROQ_API_KEY is not configured/);
  await assert.rejects(streamText('system', 'question').next(), /GROQ_API_KEY is not configured/);
});

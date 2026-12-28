import api from './api';
import useAuthStore from '../store/authStore';
import { apiPath } from '../utils/apiBase';

async function authorizedPost(path, body) {
  const { accessToken, sessionVersion, refresh } = useAuthStore.getState();
  const doFetch = (authToken) =>
    fetch(apiPath(path), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      credentials: 'include',
      body: JSON.stringify(body),
    });

  if (!accessToken) return { error: 'Session expired. Please log in again.' };
  let response = await doFetch(accessToken);

  if (response.status === 401) {
    const current = useAuthStore.getState();
    if (current.sessionVersion !== sessionVersion) {
      return { error: 'Session expired. Please log in again.' };
    }
    const newToken = current.accessToken !== accessToken ? current.accessToken : await refresh();
    if (!newToken || useAuthStore.getState().sessionVersion !== sessionVersion) {
      return { error: 'Session expired. Please log in again.' };
    }
    response = await doFetch(newToken);
  }

  return { response };
}

async function readSseStream(response, { onEvent, onDone, onError }) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    let currentEvent = 'message';
    for (const line of lines) {
      if (line.startsWith('event: ')) {
        currentEvent = line.slice(7).trim();
      } else if (line.startsWith('data: ')) {
        const data = line.slice(6).trim();
        if (data === '[DONE]') {
          onDone?.();
          return;
        }
        try {
          const parsed = JSON.parse(data);
          if (currentEvent === 'error') {
            onError?.(parsed.message || 'Unknown error');
            return;
          }
          if (currentEvent === 'done') {
            onDone?.(parsed);
            return;
          }
          onEvent?.(currentEvent, parsed);
        } catch {
          if (currentEvent === 'answer') onEvent?.('answer', { text: data });
        }
        currentEvent = 'message';
      }
    }
  }

  onDone?.();
}

export const queryService = {
  sendQuery: async (question, filters = {}, onChunk, onSources, onDone, onError) => {
    try {
      const { response, error } = await authorizedPost('/api/query', { question, ...filters });
      if (error) {
        onError?.(error);
        return;
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Query failed');
      }

      await readSseStream(response, {
        onEvent: (event, parsed) => {
          switch (event) {
            case 'answer':
              onChunk?.(parsed.text || '');
              break;
            case 'sources':
              onSources?.(parsed.sources || []);
              break;
            default:
              if (parsed.type === 'chunk' || parsed.token) {
                onChunk?.(parsed.token || parsed.content || '');
              } else if (parsed.type === 'sources' || parsed.sources) {
                onSources?.(parsed.sources || []);
              }
              break;
          }
        },
        onDone,
        onError,
      });
    } catch (error) {
      onError?.(error.message);
      throw error;
    }
  },

  compareDocuments: async (docIdA, docIdB, topic, { onChunk, onMeta, onDone, onError } = {}) => {
    try {
      const { response, error } = await authorizedPost('/api/query/compare', {
        docIdA,
        docIdB,
        topic,
      });
      if (error) {
        onError?.(error);
        return;
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const details = errorData.errors?.map((e) => e.message).join(', ');
        throw new Error(details || errorData.message || 'Comparison failed');
      }

      await readSseStream(response, {
        onEvent: (event, parsed) => {
          if (event === 'meta') onMeta?.(parsed);
          if (event === 'answer') onChunk?.(parsed.text || '');
        },
        onDone,
        onError,
      });
    } catch (error) {
      onError?.(error.message);
      throw error;
    }
  },

  getQueryHistory: async () => {
    const response = await api.get('/api/query/history');
    return response.data;
  },
};

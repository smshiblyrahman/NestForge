import { normalizeEmbeddings, normalizeResponse, textStreamEvents } from './adapter-utils';
import { NormalizedAIError } from '../ai-core/errors';

describe('provider stream and response normalization', () => {
  it('normalizes OpenAI streaming deltas and terminal event', () => {
    const events = textStreamEvents('openai', 'openai:test', Buffer.from('data: {"choices":[{"delta":{"content":"Hi"}}]}\n\ndata: [DONE]\n'));
    expect(events).toEqual([
      { type: 'start', requestId: expect.any(String), provider: 'openai', model: 'openai:test' },
      { type: 'text_delta', delta: 'Hi' },
      { type: 'done', finishReason: 'stop' },
    ]);
  });

  it('normalizes Anthropic stream text and provider finish reason', () => {
    const events = textStreamEvents('anthropic', 'anthropic:test', Buffer.from('{"delta":{"text":"Hello"}}\n'));
    expect(events[1]).toEqual({ type: 'text_delta', delta: 'Hello' });
    expect(events[events.length - 1]).toEqual({ type: 'done', finishReason: 'stop' });
  });

  it('normalizes Ollama stream response chunks', () => {
    const events = textStreamEvents('ollama', 'ollama:test', Buffer.from('{"response":"one"}\n{"response":"two"}\n'));
    expect(events.filter((event) => event.type === 'text_delta')).toEqual([
      { type: 'text_delta', delta: 'one' },
      { type: 'text_delta', delta: 'two' },
    ]);
  });

  it('skips malformed and incomplete stream records without leaking payloads', () => {
    const events = textStreamEvents('openai', 'openai:test', Buffer.from('data: not-json\ndata: {"choices":[]}\n'));
    expect(events).toHaveLength(2);
    expect(JSON.stringify(events)).not.toContain('secret');
  });

  it('normalizes tool calls and usage metadata', () => {
    const response = normalizeResponse('openai', 'openai:test', {
      choices: [{ finish_reason: 'tool_calls', message: { content: '', tool_calls: [{ id: 'call-1', function: { name: 'lookup', arguments: '{"q":"x"}' } }] } }],
      usage: { prompt_tokens: 4, completion_tokens: 6, total_tokens: 10 },
    });
    expect(response.toolCalls).toEqual([{ id: 'call-1', name: 'lookup', arguments: '{"q":"x"}' }]);
    expect(response.usage).toEqual({ inputTokens: 4, outputTokens: 6, totalTokens: 10 });
    expect(response.finishReason).toBe('tool_calls');
  });

  it('normalizes embedding vectors and dimensions', () => {
    expect(normalizeEmbeddings('openai', 'openai:test', { data: [{ index: 1, embedding: [3, 4] }, { index: 0, embedding: [1, 2] }] })).toMatchObject({ vectors: [[1, 2], [3, 4]], dimensions: 2 });
    expect(() => normalizeEmbeddings('openai', 'openai:test', { data: [{ embedding: ['secret'] }] })).toThrow(NormalizedAIError);
  });
});

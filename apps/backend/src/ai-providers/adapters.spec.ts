import { emptyCapabilities } from '../ai-core/capabilities';
import { ModelDefinition } from '../ai-core';
import { NormalizedAIError } from '../ai-core/errors';
import { AnthropicAdapter } from './anthropic.adapter';
import { OllamaAdapter } from './ollama.adapter';
import { OpenAIAdapter } from './openai.adapter';
import { normalizeResponse, providerError } from './adapter-utils';

const policy = { allowedSchemes: ['https'], allowedHosts: ['api.example.com'], allowedPorts: [443], allowPrivateOllama: false, trustedLocalHosts: [] };
const model: ModelDefinition = { id: 'openai:test', provider: 'openai', displayName: 'Test', verified: true, metadataSource: 'static', capabilities: { ...emptyCapabilities(), chat: 'supported', streaming: 'supported', embeddings: 'supported', tool_calling: 'supported', structured_output: 'supported', multimodal: 'unknown' } };

describe('provider adapters', () => {
  it('translate normalized chat and embedding requests', () => {
    const openai = new OpenAIAdapter('https://api.example.com', 'secret', policy, model);
    expect(openai.buildChat({ messages: [{ role: 'user', content: 'hello' }], privacy: { sensitivity: 'public', allowCrossProviderFallback: false } }, false).body).toMatchObject({ model: 'test', stream: false });
    expect(openai.buildEmbeddings({ input: 'hello' }).body).toMatchObject({ model: 'test', input: 'hello' });
    expect(new OllamaAdapter('https://api.example.com', policy, { ...model, id: 'ollama:test', provider: 'ollama' }).id).toBe('ollama');
    expect(new AnthropicAdapter('https://api.example.com', 'secret', policy, { ...model, id: 'anthropic:test', provider: 'anthropic' }).id).toBe('anthropic');
  });

  it('normalizes provider response without exposing credentials', () => {
    const result = normalizeResponse('openai', 'openai:test', { id: 'req-1', choices: [{ message: { content: 'ok' }, finish_reason: 'stop' }] });
    expect(result.text).toBe('ok');
    expect(JSON.stringify(result)).not.toContain('secret');
  });

  it('normalizes authentication, rate limit, and timeout errors', () => {
    expect(providerError(401, {}).code).toBe('AUTHENTICATION_FAILED');
    expect(providerError(429, {}).code).toBe('RATE_LIMITED');
    expect(providerError(504, {}).code).toBe('REQUEST_TIMEOUT');
  });

  it('rejects malformed responses and unknown capabilities', async () => {
    expect(() => normalizeResponse('openai', 'openai:test', { choices: [] })).toThrow(NormalizedAIError);
    const unknown = new OpenAIAdapter('https://api.example.com', 'secret', policy, { ...model, capabilities: { ...model.capabilities, chat: 'unknown' } });
    await expect(unknown.chat({ messages: [], privacy: { sensitivity: 'public', allowCrossProviderFallback: false } }, new AbortController().signal)).rejects.toMatchObject({ code: 'CAPABILITY_UNSUPPORTED' });
  });
});

/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChatRequest, EmbeddingRequest, ModelDefinition } from '../ai-core';
import { HttpProviderAdapter } from './http-adapter-base';
import { requestHeaders } from './adapter-utils';

export class AnthropicAdapter extends HttpProviderAdapter {
  readonly id = 'anthropic' as const;
  constructor(baseUrl: string, apiKey: string | undefined, policy: any, model: ModelDefinition) { super(baseUrl, apiKey, policy, model); }
  buildChat(request: ChatRequest, stream: boolean) {
    const system = request.messages.filter((message) => message.role === 'system').map((message) => typeof message.content === 'string' ? message.content : '').join('\n');
    const messages = request.messages.filter((message) => message.role !== 'system').map((message) => ({ role: message.role === 'tool' ? 'user' : message.role, content: message.content }));
    return { path: '/v1/messages', headers: requestHeaders(this.apiKey, { 'x-api-key': this.apiKey ?? '', 'anthropic-version': '2023-06-01' }), body: { model: this.model.id.split(':').slice(1).join(':'), max_tokens: request.maxOutputTokens ?? 1024, system, messages, temperature: request.temperature, stream } };
  }
  buildEmbeddings(_request: EmbeddingRequest) { return { path: '/v1/embeddings', headers: requestHeaders(this.apiKey), body: {} }; }
}

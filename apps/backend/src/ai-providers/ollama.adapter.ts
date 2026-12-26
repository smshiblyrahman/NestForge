/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChatRequest, EmbeddingRequest, ModelDefinition } from '../ai-core';
import { HttpProviderAdapter } from './http-adapter-base';
import { requestHeaders } from './adapter-utils';

export class OllamaAdapter extends HttpProviderAdapter {
  readonly id = 'ollama' as const;
  constructor(baseUrl: string, policy: any, model: ModelDefinition) { super(baseUrl, undefined, policy, model); }
  buildChat(request: ChatRequest, stream: boolean) { return { path: '/api/chat', headers: requestHeaders(), body: { model: this.model.id.split(':').slice(1).join(':'), messages: request.messages, stream, options: { temperature: request.temperature } } }; }
  buildEmbeddings(request: EmbeddingRequest) { return { path: '/api/embed', headers: requestHeaders(), body: { model: this.model.id.split(':').slice(1).join(':'), input: typeof request.input === 'string' ? [request.input] : request.input } }; }
}

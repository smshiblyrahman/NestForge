/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChatRequest, EmbeddingRequest, ModelDefinition } from '../ai-core';
import { HttpProviderAdapter } from './http-adapter-base';
import { requestHeaders } from './adapter-utils';

export class OpenAIAdapter extends HttpProviderAdapter {
  readonly id = 'openai' as const;
  constructor(baseUrl: string, apiKey: string | undefined, policy: any, model: ModelDefinition) { super(baseUrl, apiKey, policy, model); }
  buildChat(request: ChatRequest, stream: boolean) {
    return { path: '/v1/chat/completions', headers: requestHeaders(this.apiKey), body: { model: this.model.id.split(':').slice(1).join(':'), messages: request.messages, temperature: request.temperature, max_tokens: request.maxOutputTokens, stream, tools: request.tools?.map((tool) => ({ type: 'function', function: { name: tool.name, description: tool.description, parameters: tool.inputSchema } })) } };
  }
  buildEmbeddings(request: EmbeddingRequest) { return { path: '/v1/embeddings', headers: requestHeaders(this.apiKey), body: { model: this.model.id.split(':').slice(1).join(':'), input: request.input } }; }
}

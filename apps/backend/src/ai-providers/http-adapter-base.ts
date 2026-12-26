/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChatRequest, ChatResponse, EmbeddingRequest, EmbeddingResponse, ModelDefinition, ProviderAdapter, StreamEvent } from '../ai-core';
import { safeRequest } from '../ai-transport/pinned-http';
import { NormalizedAIError } from '../ai-core/errors';
import { assertCapabilities } from '../ai-core/capabilities';
import { parseJson, providerError, normalizeResponse, normalizeEmbeddings, textStreamEvents } from './adapter-utils';

export abstract class HttpProviderAdapter implements ProviderAdapter {
  abstract readonly id: 'openai' | 'anthropic' | 'ollama';
  constructor(protected readonly baseUrl: string, protected readonly apiKey: string | undefined, protected readonly policy: any, protected readonly model: ModelDefinition) {}
  abstract buildChat(request: ChatRequest, stream: boolean): { path: string; headers: Record<string, string>; body: Record<string, unknown> };
  abstract buildEmbeddings(request: EmbeddingRequest): { path: string; headers: Record<string, string>; body: Record<string, unknown> };

  async chat(request: ChatRequest, signal: AbortSignal): Promise<ChatResponse> {
    assertCapabilities(this.model, ['chat', ...(request.tools?.length ? ['tool_calling' as const] : []), ...(request.structuredOutput ? ['structured_output' as const] : [])]);
    const built = this.buildChat(request, false);
    const response = await safeRequest(new URL(built.path, this.baseUrl).toString(), { method: 'POST', headers: built.headers, body: JSON.stringify(built.body), signal, policy: this.policy });
    if (response.statusCode < 200 || response.statusCode >= 300) throw providerError(response.statusCode, response.body.toString());
    return normalizeResponse(this.id, this.model.id, parseJson(response.body));
  }

  async *stream(request: ChatRequest, signal: AbortSignal): AsyncIterable<StreamEvent> {
    assertCapabilities(this.model, ['chat', 'streaming']);
    const built = this.buildChat(request, true);
    const response = await safeRequest(new URL(built.path, this.baseUrl).toString(), { method: 'POST', headers: built.headers, body: JSON.stringify(built.body), signal, policy: this.policy });
    if (response.statusCode < 200 || response.statusCode >= 300) throw providerError(response.statusCode, response.body.toString());
    for (const event of textStreamEvents(this.id, this.model.id, response.body)) {
      if (signal.aborted) throw new NormalizedAIError('CLIENT_DISCONNECTED', 'AI stream cancelled', false);
      yield event;
    }
  }

  async embeddings(request: EmbeddingRequest, signal: AbortSignal): Promise<EmbeddingResponse> {
    assertCapabilities(this.model, ['embeddings']);
    const built = this.buildEmbeddings(request);
    const response = await safeRequest(new URL(built.path, this.baseUrl).toString(), { method: 'POST', headers: built.headers, body: JSON.stringify(built.body), signal, policy: this.policy });
    if (response.statusCode < 200 || response.statusCode >= 300) throw providerError(response.statusCode, response.body.toString());
    return normalizeEmbeddings(this.id, this.model.id, parseJson(response.body));
  }
}

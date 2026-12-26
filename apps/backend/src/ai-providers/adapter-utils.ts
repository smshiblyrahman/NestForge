/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChatRequest, ChatResponse, EmbeddingRequest, EmbeddingResponse, ModelDefinition, ModelId, ProviderId, StreamEvent, ToolCall, Usage } from '../ai-core';
import { assertCapabilities } from '../ai-core/capabilities';
import { NormalizedAIError } from '../ai-core/errors';

export function requireModel(model: ModelDefinition | undefined, required: Parameters<typeof assertCapabilities>[1]): ModelDefinition {
  if (!model) throw new NormalizedAIError('MODEL_NOT_FOUND', 'Configured AI model was not found', false);
  assertCapabilities(model, required);
  return model;
}

export function normalizeUsage(value: any): Usage | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const inputTokens = value.input_tokens ?? value.prompt_tokens ?? value.prompt_eval_count;
  const outputTokens = value.output_tokens ?? value.completion_tokens ?? value.eval_count;
  const totalTokens = value.total_tokens ?? (inputTokens !== undefined && outputTokens !== undefined ? inputTokens + outputTokens : undefined);
  return inputTokens === undefined && outputTokens === undefined && totalTokens === undefined ? undefined : { inputTokens, outputTokens, totalTokens };
}

export function normalizeResponse(provider: ProviderId, model: ModelId, payload: any): ChatResponse {
  const choice = payload?.choices?.[0];
  const message = choice?.message ?? payload?.message ?? {};
  const text = typeof message.content === 'string' ? message.content : Array.isArray(message.content) ? message.content.filter((part: any) => typeof part?.text === 'string').map((part: any) => part.text).join('') : typeof payload?.response === 'string' ? payload.response : '';
  const toolCalls: ToolCall[] = Array.isArray(message.tool_calls) ? message.tool_calls.map((call: any) => ({ id: String(call.id ?? ''), name: String(call.function?.name ?? call.name ?? ''), arguments: String(call.function?.arguments ?? call.arguments ?? '') })) : [];
  if (!text && !toolCalls.length) throw new NormalizedAIError('INTERNAL_AI_ERROR', 'Provider returned malformed chat response', false);
  return { text, finishReason: String(choice?.finish_reason ?? payload?.stop_reason ?? 'unknown'), toolCalls, usage: normalizeUsage(payload?.usage), provider, model, metadata: { metadataSource: 'provider', requestId: typeof payload?.id === 'string' ? payload.id : undefined } };
}

export function normalizeEmbeddings(provider: ProviderId, model: ModelId, payload: any): EmbeddingResponse {
  const data = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload?.embeddings) ? payload.embeddings.map((embedding: number[], index: number) => ({ embedding, index })) : [];
  const vectors = data.sort((a: any, b: any) => (a.index ?? 0) - (b.index ?? 0)).map((item: any) => item.embedding ?? item);
  if (!vectors.length || !vectors.every((vector: any) => Array.isArray(vector) && vector.every((value: any) => typeof value === 'number'))) throw new NormalizedAIError('INTERNAL_AI_ERROR', 'Provider returned malformed embedding response', false);
  return { vectors, dimensions: vectors[0].length, usage: normalizeUsage(payload?.usage), provider, model };
}

export function providerError(status: number, payload: any): NormalizedAIError {
  if (status === 401 || status === 403) return new NormalizedAIError('AUTHENTICATION_FAILED', 'Provider authentication failed', false);
  if (status === 408 || status === 504) return new NormalizedAIError('REQUEST_TIMEOUT', 'Provider request timed out', true);
  if (status === 429) return new NormalizedAIError('RATE_LIMITED', 'Provider rate limit reached', true);
  if (status >= 500) return new NormalizedAIError('PROVIDER_UNAVAILABLE', 'Provider is unavailable', true);
  return new NormalizedAIError('INTERNAL_AI_ERROR', 'Provider request failed', false, payload);
}

export function parseJson(body: Buffer): any {
  try { return JSON.parse(body.toString('utf8')); } catch { throw new NormalizedAIError('INTERNAL_AI_ERROR', 'Provider returned malformed JSON', false); }
}

export function textStreamEvents(provider: ProviderId, model: ModelId, body: Buffer): StreamEvent[] {
  const events: StreamEvent[] = [{ type: 'start', requestId: `${provider}:${Date.now()}`, provider, model }];
  for (const line of body.toString('utf8').split(/\r?\n/)) {
    const data = line.startsWith('data:') ? line.slice(5).trim() : line.trim();
    if (!data || data === '[DONE]') continue;
    let parsed: any;
    try { parsed = JSON.parse(data); } catch { continue; }
    const delta = parsed?.choices?.[0]?.delta?.content ?? parsed?.delta?.text ?? parsed?.response;
    if (typeof delta === 'string' && delta) events.push({ type: 'text_delta', delta });
  }
  events.push({ type: 'done', finishReason: 'stop' });
  return events;
}

export function requestHeaders(apiKey?: string, extra: Record<string, string> = {}): Record<string, string> {
  return { 'content-type': 'application/json', ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}), ...extra };
}

export function messageText(request: ChatRequest): string {
  return request.messages.map((message) => typeof message.content === 'string' ? message.content : message.content.map((part) => part.type === 'text' ? part.text : `[${part.type}]`).join('')).join('\n');
}

export function embeddingInput(request: EmbeddingRequest): string[] { return typeof request.input === 'string' ? [request.input] : [...request.input]; }

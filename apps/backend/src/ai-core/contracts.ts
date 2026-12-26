export type ProviderId = string;

export type ModelId = `${ProviderId}:${string}`;

export type CapabilityState = 'supported' | 'unsupported' | 'unknown';

export type Capability =
  | 'chat'
  | 'streaming'
  | 'tool_calling'
  | 'structured_output'
  | 'multimodal'
  | 'embeddings';

export type CapabilityMap = Readonly<Record<Capability, CapabilityState>>;

export type ChatRole = 'system' | 'user' | 'assistant' | 'tool';

export interface TextContentPart {
  readonly type: 'text';
  readonly text: string;
}

export interface ImageContentPart {
  readonly type: 'image_url';
  readonly url: string;
  readonly detail?: 'auto' | 'low' | 'high';
}

export interface AudioContentPart {
  readonly type: 'audio_url';
  readonly url: string;
}

export type ContentPart = TextContentPart | ImageContentPart | AudioContentPart;

export interface ChatMessage {
  readonly role: ChatRole;
  readonly content: string | readonly ContentPart[];
  readonly name?: string;
  readonly toolCallId?: string;
}

export interface ToolDefinition {
  readonly name: string;
  readonly description?: string;
  readonly inputSchema: Record<string, unknown>;
}

export interface ToolCall {
  readonly id: string;
  readonly name: string;
  readonly arguments: string;
}

export interface ToolResult {
  readonly toolCallId: string;
  readonly content: string | readonly ContentPart[];
  readonly isError?: boolean;
}

export interface StructuredOutput {
  readonly name: string;
  readonly schema: Record<string, unknown>;
  readonly strict?: boolean;
}

export type RequestSensitivity = 'public' | 'internal' | 'sensitive';

export interface PrivacyPolicy {
  readonly sensitivity: RequestSensitivity;
  readonly allowCrossProviderFallback: boolean;
}

export interface ChatRequest {
  readonly messages: readonly ChatMessage[];
  readonly model?: ModelId;
  readonly provider?: ProviderId;
  readonly task?: string;
  readonly temperature?: number;
  readonly maxOutputTokens?: number;
  readonly tools?: readonly ToolDefinition[];
  readonly toolResults?: readonly ToolResult[];
  readonly structuredOutput?: StructuredOutput;
  readonly timeoutMs?: number;
  readonly privacy: PrivacyPolicy;
}

export interface Usage {
  readonly inputTokens?: number;
  readonly outputTokens?: number;
  readonly totalTokens?: number;
}

export interface SafeProviderMetadata {
  readonly requestId?: string;
  readonly modelRevision?: string;
  readonly latencyClass?: string;
  readonly metadataSource: 'static' | 'discovery' | 'provider';
}

export interface ChatResponse {
  readonly text: string;
  readonly finishReason: string;
  readonly toolCalls: readonly ToolCall[];
  readonly usage?: Usage;
  readonly provider: ProviderId;
  readonly model: ModelId;
  readonly metadata: SafeProviderMetadata;
}

export interface EmbeddingRequest {
  readonly input: string | readonly string[];
  readonly model?: ModelId;
  readonly provider?: ProviderId;
  readonly timeoutMs?: number;
}

export interface EmbeddingResponse {
  readonly vectors: readonly (readonly number[])[];
  readonly dimensions: number;
  readonly usage?: Usage;
  readonly provider: ProviderId;
  readonly model: ModelId;
}

export interface StreamStartEvent {
  readonly type: 'start';
  readonly requestId: string;
  readonly provider: ProviderId;
  readonly model: ModelId;
}

export interface StreamTextDeltaEvent {
  readonly type: 'text_delta';
  readonly delta: string;
}

export interface StreamToolCallDeltaEvent {
  readonly type: 'tool_call_delta';
  readonly index: number;
  readonly id?: string;
  readonly name?: string;
  readonly argumentsDelta: string;
}

export interface StreamUsageEvent {
  readonly type: 'usage';
  readonly usage: Usage;
}

export interface StreamErrorEvent {
  readonly type: 'error';
  readonly code: string;
  readonly message: string;
  readonly retryable: boolean;
}

export interface StreamDoneEvent {
  readonly type: 'done';
  readonly finishReason: string;
  readonly usage?: Usage;
}

export type StreamEvent =
  | StreamStartEvent
  | StreamTextDeltaEvent
  | StreamToolCallDeltaEvent
  | StreamUsageEvent
  | StreamErrorEvent
  | StreamDoneEvent;

export interface ModelDefinition {
  readonly id: ModelId;
  readonly provider: ProviderId;
  readonly displayName: string;
  readonly capabilities: CapabilityMap;
  readonly verified: boolean;
  readonly metadataSource: 'static' | 'discovery' | 'conflict';
  readonly discoveredAt?: string;
  readonly expiresAt?: string;
}

export interface ProviderDefinition {
  readonly id: ProviderId;
  readonly enabled: boolean;
  readonly configured: boolean;
  readonly baseUrl: string;
  readonly models: readonly ModelDefinition[];
}

export interface RoutingPolicy {
  readonly defaultProvider?: ProviderId;
  readonly defaultModel?: ModelId;
  readonly fallbackProviders: readonly ProviderId[];
}

export interface ProviderAdapter {
  readonly id: ProviderId;
  chat(request: ChatRequest, signal: AbortSignal): Promise<ChatResponse>;
  stream(request: ChatRequest, signal: AbortSignal): AsyncIterable<StreamEvent>;
  embeddings(request: EmbeddingRequest, signal: AbortSignal): Promise<EmbeddingResponse>;
}

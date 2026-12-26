export type NormalizedAIErrorCode =
  | 'PROVIDER_NOT_FOUND'
  | 'PROVIDER_DISABLED'
  | 'PROVIDER_NOT_CONFIGURED'
  | 'AUTHENTICATION_FAILED'
  | 'MODEL_NOT_FOUND'
  | 'CAPABILITY_UNSUPPORTED'
  | 'RATE_LIMITED'
  | 'PROVIDER_UNAVAILABLE'
  | 'REQUEST_TIMEOUT'
  | 'INVALID_REQUEST'
  | 'SSRF_BLOCKED'
  | 'CLIENT_DISCONNECTED'
  | 'INTERNAL_AI_ERROR';

export class NormalizedAIError extends Error {
  constructor(
    readonly code: NormalizedAIErrorCode,
    message: string,
    readonly retryable: boolean,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'NormalizedAIError';
  }
}

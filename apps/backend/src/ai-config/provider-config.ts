import { UrlPolicyOptions } from '../ai-transport/url-policy';

export interface ProviderConfig {
  readonly id: 'openai' | 'anthropic' | 'ollama';
  readonly enabled: boolean;
  readonly apiKey?: string;
  readonly baseUrl: string;
  readonly defaultModel: string;
}

export interface AIConfig {
  readonly providers: Readonly<Record<ProviderConfig['id'], ProviderConfig>>;
  readonly urlPolicy: UrlPolicyOptions;
  readonly timeoutMs: number;
  readonly maxRetries: number;
}

function booleanEnv(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return value.toLowerCase() === 'true';
}

function listEnv(value: string | undefined): string[] {
  return (value ?? '').split(',').map((item) => item.trim().toLowerCase()).filter(Boolean);
}

export function loadAIConfig(env: NodeJS.ProcessEnv = process.env): AIConfig {
  const allowedHosts = listEnv(env.AI_ALLOWED_BASE_URLS).map((value) => {
    try { return new URL(value).hostname.toLowerCase(); } catch { return value; }
  });
  const allowedPorts = listEnv(env.AI_ALLOWED_PORTS).map(Number).filter(Number.isInteger);
  const allowedSchemes = listEnv(env.AI_ALLOWED_SCHEMES);
  const defaultPorts = allowedPorts.length ? allowedPorts : [443];
  const schemes = allowedSchemes.length ? allowedSchemes : ['https'];

  return {
    providers: {
      openai: { id: 'openai', enabled: booleanEnv(env.OPENAI_ENABLED, Boolean(env.OPENAI_API_KEY)), apiKey: env.OPENAI_API_KEY, baseUrl: env.OPENAI_BASE_URL ?? 'https://api.openai.com', defaultModel: env.OPENAI_DEFAULT_MODEL ?? 'gpt-4o-mini' },
      anthropic: { id: 'anthropic', enabled: booleanEnv(env.ANTHROPIC_ENABLED, Boolean(env.ANTHROPIC_API_KEY)), apiKey: env.ANTHROPIC_API_KEY, baseUrl: env.ANTHROPIC_BASE_URL ?? 'https://api.anthropic.com', defaultModel: env.ANTHROPIC_DEFAULT_MODEL ?? 'claude-3-5-sonnet-latest' },
      ollama: { id: 'ollama', enabled: booleanEnv(env.OLLAMA_ENABLED, false), baseUrl: env.OLLAMA_BASE_URL ?? 'http://127.0.0.1:11434', defaultModel: env.OLLAMA_DEFAULT_MODEL ?? 'llama3' },
    },
    urlPolicy: {
      allowedSchemes: schemes,
      allowedHosts,
      allowedPorts: defaultPorts,
      allowPrivateOllama: booleanEnv(env.OLLAMA_ALLOW_PRIVATE_URL, false),
      trustedLocalHosts: listEnv(env.OLLAMA_TRUSTED_LOCAL_HOSTS),
    },
    timeoutMs: Number(env.AI_TIMEOUT_MS ?? 30000),
    maxRetries: Number(env.AI_MAX_RETRIES ?? 0),
  };
}

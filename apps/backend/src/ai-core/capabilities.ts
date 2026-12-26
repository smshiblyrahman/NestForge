import { Capability, CapabilityMap, CapabilityState, ModelDefinition } from './contracts';
import { NormalizedAIError } from './errors';

export const CAPABILITIES: readonly Capability[] = [
  'chat',
  'streaming',
  'tool_calling',
  'structured_output',
  'multimodal',
  'embeddings',
];

export function emptyCapabilities(): CapabilityMap {
  return {
    chat: 'unknown',
    streaming: 'unknown',
    tool_calling: 'unknown',
    structured_output: 'unknown',
    multimodal: 'unknown',
    embeddings: 'unknown',
  };
}

export function assertCapabilities(
  model: ModelDefinition,
  required: readonly Capability[],
): void {
  for (const capability of required) {
    const state: CapabilityState = model.capabilities[capability];
    if (state !== 'supported') {
      throw new NormalizedAIError(
        'CAPABILITY_UNSUPPORTED',
        `Model ${model.id} does not verify capability ${capability}`,
        false,
      );
    }
  }
}

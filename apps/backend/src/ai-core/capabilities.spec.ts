import { assertCapabilities, emptyCapabilities } from './capabilities';
import { ModelDefinition } from './contracts';
import { NormalizedAIError } from './errors';

const model: ModelDefinition = {
  id: 'openai:test',
  provider: 'openai',
  displayName: 'Test model',
  capabilities: {
    ...emptyCapabilities(),
    chat: 'supported',
    embeddings: 'unknown',
  },
  verified: true,
  metadataSource: 'static',
};

describe('AI capability model', () => {
  it('accepts only explicitly supported capabilities', () => {
    expect(() => assertCapabilities(model, ['chat'])).not.toThrow();
  });

  it('rejects unknown capabilities', () => {
    expect(() => assertCapabilities(model, ['embeddings'])).toThrow(NormalizedAIError);
    expect(() => assertCapabilities(model, ['embeddings'])).toThrow(
      'does not verify capability embeddings',
    );
  });

  it('rejects unsupported capabilities', () => {
    const unsupported = {
      ...model,
      capabilities: { ...model.capabilities, chat: 'unsupported' as const },
    };
    expect(() => assertCapabilities(unsupported, ['chat'])).toThrow('CAPABILITY_UNSUPPORTED');
  });
});

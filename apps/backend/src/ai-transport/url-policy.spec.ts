import { assertAllAddressesSafe, isPublicAddress, normalizeProviderUrl, SSRFBlockedError } from './url-policy';

describe('provider URL security', () => {
  const policy = { allowedSchemes: ['https'], allowedHosts: ['api.example.com'], allowedPorts: [443], allowPrivateOllama: false, trustedLocalHosts: [] };

  it('classifies unsafe IPv4, IPv6, and mapped IPv6 addresses', () => {
    for (const address of ['127.0.0.1', '10.0.0.1', '169.254.169.254', '::1', 'fc00::1', '::ffff:127.0.0.1']) expect(isPublicAddress(address)).toBe(false);
    expect(isPublicAddress('8.8.8.8')).toBe(true);
  });

  it('enforces scheme, host, port, credentials, and query policy', () => {
    expect(() => normalizeProviderUrl('http://api.example.com', policy)).toThrow(SSRFBlockedError);
    expect(() => normalizeProviderUrl('https://other.example.com', policy)).toThrow(SSRFBlockedError);
    expect(() => normalizeProviderUrl('https://user:pass@api.example.com', policy)).toThrow(SSRFBlockedError);
    expect(() => normalizeProviderUrl('https://api.example.com/?token=secret', policy)).toThrow(SSRFBlockedError);
  });

  it('rejects any unsafe DNS result instead of checking only first result', () => {
    expect(() => assertAllAddressesSafe(['8.8.8.8', '10.0.0.1'], false)).toThrow(SSRFBlockedError);
  });

  it('requires explicit trusted local Ollama policy', () => {
    const local = { ...policy, allowedSchemes: ['http'], allowedHosts: ['127.0.0.1'], allowedPorts: [11434], allowPrivateOllama: false };
    expect(() => normalizeProviderUrl('http://127.0.0.1:11434', local)).toThrow(SSRFBlockedError);
    expect(normalizeProviderUrl('http://127.0.0.1:11434', { ...local, allowPrivateOllama: true, trustedLocalHosts: ['127.0.0.1'] }).hostname).toBe('127.0.0.1');
  });
});

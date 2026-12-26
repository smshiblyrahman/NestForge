import { isIP } from 'node:net';

export interface UrlPolicyOptions {
  readonly allowedSchemes: readonly string[];
  readonly allowedHosts: readonly string[];
  readonly allowedPorts: readonly number[];
  readonly allowPrivateOllama: boolean;
  readonly trustedLocalHosts: readonly string[];
}

export class SSRFBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SSRFBlockedError';
  }
}

export function normalizeProviderUrl(raw: string, policy: UrlPolicyOptions): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new SSRFBlockedError('Provider URL is invalid');
  }

  const scheme = url.protocol.slice(0, -1).toLowerCase();
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  const port = url.port ? Number(url.port) : scheme === 'https' ? 443 : 80;

  if (!policy.allowedSchemes.includes(scheme)) {
    throw new SSRFBlockedError('Provider URL scheme is not allowed');
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new SSRFBlockedError('Provider URL contains forbidden credentials or components');
  }
  if (!policy.allowedHosts.includes(hostname)) {
    const localAllowed = policy.allowPrivateOllama && policy.trustedLocalHosts.includes(hostname);
    if (!localAllowed) throw new SSRFBlockedError('Provider URL host is not allowed');
  }
  if (!policy.allowedPorts.includes(port)) {
    throw new SSRFBlockedError('Provider URL port is not allowed');
  }
  if (isIP(hostname) && !isPublicAddress(hostname) && !policy.allowPrivateOllama) {
    throw new SSRFBlockedError('Provider URL address is unsafe');
  }
  url.protocol = `${scheme}:`;
  url.hostname = hostname;
  url.port = String(port);
  return url;
}

export function isPublicAddress(address: string): boolean {
  const normalized = address.toLowerCase().replace(/^\[|\]$/g, '').split('%')[0];
  const version = isIP(normalized);
  if (version === 4) {
    const octets = normalized.split('.').map(Number);
    const [a, b] = octets;
    if (a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return false;
    if (a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 198 && (b === 18 || b === 19)) || (a === 192 && b === 0)) return false;
    return true;
  }
  if (version === 6) {
    const value = normalized.replace(/^::ffff:/, '');
    if (value !== normalized && isIP(value) === 4) return isPublicAddress(value);
    if (normalized === '::' || normalized === '::1' || normalized.startsWith('fc') || normalized.startsWith('fd') || normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb') || normalized.startsWith('ff')) return false;
    return true;
  }
  return false;
}

export function assertAllAddressesSafe(addresses: readonly string[], allowPrivate: boolean): void {
  if (!addresses.length) throw new SSRFBlockedError('Provider hostname resolved to no addresses');
  if (addresses.some((address) => isAlwaysBlockedAddress(address))) {
    throw new SSRFBlockedError('Provider hostname resolved to a reserved or metadata address');
  }
  if (!allowPrivate && addresses.some((address) => !isPublicAddress(address))) {
    throw new SSRFBlockedError('Provider hostname resolved to an unsafe address');
  }
}

function isAlwaysBlockedAddress(address: string): boolean {
  const normalized = address.toLowerCase().replace(/^\[|\]$/g, '').split('%')[0];
  const version = isIP(normalized);
  if (version === 4) {
    const [a, b] = normalized.split('.').map(Number);
    return a === 169 && b === 254 || a >= 224 || (a === 198 && (b === 18 || b === 19));
  }
  return version === 6 && (normalized.startsWith('ff') || normalized === '::');
}

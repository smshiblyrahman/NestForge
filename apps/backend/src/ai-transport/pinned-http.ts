import { request as httpRequest, RequestOptions as HttpRequestOptions } from 'node:http';
import { request as httpsRequest, RequestOptions as HttpsRequestOptions } from 'node:https';
import { lookup } from 'node:dns/promises';
import { connect as tcpConnect } from 'node:net';
import { connect as tlsConnect } from 'node:tls';
import { normalizeProviderUrl, assertAllAddressesSafe, SSRFBlockedError, UrlPolicyOptions } from './url-policy';

export interface SafeRequestOptions {
  readonly method?: string;
  readonly headers?: Record<string, string>;
  readonly body?: string;
  readonly signal?: AbortSignal;
  readonly policy: UrlPolicyOptions;
  readonly maxRedirects?: number;
}

export interface SafeResponse {
  readonly statusCode: number;
  readonly headers: Record<string, string | string[] | undefined>;
  readonly body: Buffer;
}

export async function safeRequest(rawUrl: string, options: SafeRequestOptions): Promise<SafeResponse> {
  let current = normalizeProviderUrl(rawUrl, options.policy);
  const maximum = options.maxRedirects ?? 0;

  for (let redirect = 0; ; redirect += 1) {
    const addresses = await lookup(current.hostname, { all: true, verbatim: true });
    const safeAddresses = addresses.map((entry) => entry.address);
    assertAllAddressesSafe(safeAddresses, options.policy.allowPrivateOllama);
    const response = await requestPinned(current, safeAddresses[0], options);
    if (![301, 302, 303, 307, 308].includes(response.statusCode)) return response;
    if (redirect >= maximum) throw new SSRFBlockedError('Provider redirect is not allowed');
    const location = response.headers.location;
    if (typeof location !== 'string') throw new SSRFBlockedError('Provider redirect has no location');
    current = normalizeProviderUrl(new URL(location, current).toString(), options.policy);
  }
}

function requestPinned(url: URL, address: string, options: SafeRequestOptions): Promise<SafeResponse> {
  return new Promise((resolve, reject) => {
    const secure = url.protocol === 'https:';
    const port = Number(url.port);
    const requestOptions = {
      protocol: url.protocol,
      hostname: address,
      port,
      method: options.method ?? 'GET',
      path: `${url.pathname}${url.search}`,
      headers: { ...options.headers, host: url.host },
      agent: false,
      ...(secure ? { servername: url.hostname, rejectUnauthorized: true } : {}),
    } as HttpRequestOptions & HttpsRequestOptions;

    const request = (secure ? httpsRequest : httpRequest)(requestOptions, (response) => {
      const chunks: Buffer[] = [];
      response.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
      response.on('end', () => resolve({ statusCode: response.statusCode ?? 0, headers: response.headers, body: Buffer.concat(chunks) }));
      response.on('error', reject);
    });
    request.on('error', reject);
    if (options.signal) {
      if (options.signal.aborted) request.destroy(new Error('Request aborted'));
      options.signal.addEventListener('abort', () => request.destroy(new Error('Request aborted')), { once: true });
    }
    if (options.body) request.write(options.body);
    request.end();
  });
}

export function createPinnedTlsSocket(hostname: string, address: string, port: number) {
  return tlsConnect({ host: address, port, servername: hostname, rejectUnauthorized: true });
}

export function createPinnedTcpSocket(address: string, port: number) {
  return tcpConnect({ host: address, port });
}

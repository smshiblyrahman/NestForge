import { lookup } from 'node:dns/promises';
import { request as httpRequest, ClientRequest, IncomingMessage } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { assertAllAddressesSafe, normalizeProviderUrl, UrlPolicyOptions } from './url-policy';

export interface SDKFetchOptions {
  readonly policy: UrlPolicyOptions;
}

export type SecureFetch = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

function requestUrl(input: RequestInfo | URL): string {
  if (input instanceof URL) return input.toString();
  if (typeof input === 'string') return input;
  return input.url;
}

function requestInit(input: RequestInfo | URL, init?: RequestInit): RequestInit {
  if (init) return init;
  if (typeof Request !== 'undefined' && input instanceof Request) {
    return { method: input.method, headers: input.headers, body: input.body, signal: input.signal };
  }
  return {};
}

function headersToRecord(headers: HeadersInit | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!headers) return result;
  new Headers(headers).forEach((value, key) => { result[key] = value; });
  return result;
}

function responseHeaders(headers: IncomingMessage['headers']): Headers {
  const result = new Headers();
  for (const [name, value] of Object.entries(headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) result.append(name, item);
    } else {
      result.append(name, value);
    }
  }
  return result;
}

function bodyBuffer(body: BodyInit | null | undefined): Buffer | undefined {
  if (body === null || body === undefined) return undefined;
  if (typeof body === 'string') return Buffer.from(body);
  if (body instanceof ArrayBuffer) return Buffer.from(body);
  if (ArrayBuffer.isView(body)) return Buffer.from(body.buffer, body.byteOffset, body.byteLength);
  throw new TypeError('Secure SDK fetch supports only replayable request bodies');
}

function abortError(): Error {
  return new DOMException('The operation was aborted', 'AbortError');
}

function abortRequest(request: ClientRequest, response?: IncomingMessage): void {
  response?.destroy(abortError());
  request.destroy(abortError());
}

async function lookupWithAbort(hostname: string, signal?: AbortSignal): Promise<string[]> {
  if (signal?.aborted) throw abortError();
  let settled = false;
  let onAbort: (() => void) | undefined;
  const dnsResult = lookup(hostname, { all: true, verbatim: true }).then((entries) => entries.map((entry) => entry.address));
  const abortResult = new Promise<string[]>((_, reject) => {
    onAbort = () => reject(abortError());
    signal?.addEventListener('abort', onAbort, { once: true });
  });
  try {
    const addresses = await Promise.race([dnsResult, abortResult]);
    settled = true;
    if (signal?.aborted) throw abortError();
    return addresses;
  } finally {
    settled = true;
    if (onAbort && signal) signal.removeEventListener('abort', onAbort);
    void settled;
  }
}

export function createSecureSDKFetch(options: SDKFetchOptions): SecureFetch {
  return async (input, suppliedInit): Promise<Response> => {
    const init = requestInit(input, suppliedInit);
    const url = normalizeProviderUrl(requestUrl(input), options.policy);
    const signal = init.signal;
    if (signal?.aborted) throw abortError();

    const addresses = await lookupWithAbort(url.hostname, signal);
    if (signal?.aborted) throw abortError();
    assertAllAddressesSafe(addresses, options.policy.allowPrivateOllama);
    if (signal?.aborted) throw abortError();
    const address = addresses[0];
    const body = bodyBuffer(init.body);
    const headers = headersToRecord(init.headers);
    if (body && !headers['content-length']) headers['content-length'] = String(body.length);

    return new Promise<Response>((resolve, reject) => {
      let responseMessage: IncomingMessage | undefined;
      let streamController: ReadableStreamDefaultController<Uint8Array> | undefined;
      let settled = false;
      let cleaned = false;
      const onAbort = () => {
        if (settled) return;
        settled = true;
        cleanup();
        streamController?.error(abortError());
        abortRequest(request, responseMessage);
      };
      let onData: ((chunk: Buffer) => void) | undefined;
      let onEnd: (() => void) | undefined;
      let onResponseError: ((error: Error) => void) | undefined;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        if (signal) signal.removeEventListener('abort', onAbort);
        if (responseMessage) {
          if (onData) responseMessage.removeListener('data', onData);
          if (onEnd) responseMessage.removeListener('end', onEnd);
          if (onResponseError) responseMessage.removeListener('error', onResponseError);
        }
      };
      const secure = url.protocol === 'https:';
      const requestOptions = {
        protocol: url.protocol,
        hostname: address,
        port: Number(url.port),
        method: init.method ?? 'GET',
        path: `${url.pathname}${url.search}`,
        headers: { ...headers, host: url.host },
        agent: false,
        ...(secure ? { servername: url.hostname, rejectUnauthorized: true } : {}),
      };
      const request = (secure ? httpsRequest : httpRequest)(requestOptions, (response) => {
        responseMessage = response;
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            streamController = controller;
            onData = (chunk: Buffer) => {
              if (settled) return;
              controller.enqueue(new Uint8Array(chunk));
              response.pause();
            };
            onEnd = () => {
              if (settled) return;
              settled = true;
              cleanup();
              controller.close();
            };
            onResponseError = (error: Error) => {
              if (settled) return;
              settled = true;
              cleanup();
              controller.error(error);
            };
            response.on('data', onData);
            response.once('end', onEnd);
            response.once('error', onResponseError);
          },
          pull() { if (!settled) response.resume(); },
          cancel(reason) {
            if (settled) return;
            settled = true;
            cleanup();
            response.destroy(reason instanceof Error ? reason : abortError());
            request.destroy(reason instanceof Error ? reason : abortError());
          },
        });
        resolve(new Response(stream, { status: response.statusCode ?? 0, statusText: response.statusMessage ?? '', headers: responseHeaders(response.headers) }));
      });

      signal?.addEventListener('abort', onAbort, { once: true });
      request.once('error', (error) => {
        if (!settled) { settled = true; cleanup(); reject(signal?.aborted ? abortError() : error); }
      });
      request.once('close', cleanup);
      if (body) request.write(body);
      request.end();
    });
  };
}

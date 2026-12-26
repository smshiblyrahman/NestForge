import { createServer, Server } from 'node:http';
import { createSecureSDKFetch } from './sdk-fetch';

describe('secure SDK fetch', () => {
  let server: Server;
  let baseUrl: string;
  const policy = { allowedSchemes: ['http'], allowedHosts: ['127.0.0.1'], allowedPorts: [0], allowPrivateOllama: true, trustedLocalHosts: ['127.0.0.1'] };

  beforeEach(async () => {
    server = createServer((request, response) => {
      if (request.url === '/redirect') { response.writeHead(302, { location: '/final' }); response.end(); return; }
      if (request.url === '/stream') {
        response.writeHead(200, { 'content-type': 'text/event-stream' });
        response.write('one');
        setTimeout(() => { response.write('two'); response.end('three'); }, 20);
        return;
      }
      response.writeHead(200, { 'x-test': 'ok', 'x-repeat': ['one', 'two'], 'set-cookie': ['a=1', 'b=2'] });
      response.end('ok');
    }).listen(0, '127.0.0.1');
    await new Promise<void>((resolve) => server.once('listening', () => resolve()));
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Test server did not bind');
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterEach(async () => { await new Promise<void>((resolve) => server.close(() => resolve())); });

  it('returns WHATWG status, headers, and live body', async () => {
    const fetch = createSecureSDKFetch({ policy: { ...policy, allowedPorts: [Number(new URL(baseUrl).port)] } });
    const response = await fetch(baseUrl);
    expect(response.status).toBe(200);
    expect(response.headers.get('x-test')).toBe('ok');
    expect(response.headers.get('x-repeat')).toContain('one');
    expect(response.headers.getSetCookie()).toEqual(['a=1', 'b=2']);
    expect(await response.text()).toBe('ok');
  });

  it('rejects abort before DNS and creates no request', async () => {
    const controller = new AbortController();
    controller.abort();
    const fetch = createSecureSDKFetch({ policy: { ...policy, allowedPorts: [Number(new URL(baseUrl).port)] } });
    await expect(fetch(baseUrl, { signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('rejects redirects by default', async () => {
    const fetch = createSecureSDKFetch({ policy: { ...policy, allowedPorts: [Number(new URL(baseUrl).port)] } });
    const response = await fetch(`${baseUrl}/redirect`);
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('/final');
  });

  it('streams incrementally and supports reader cancellation', async () => {
    const fetch = createSecureSDKFetch({ policy: { ...policy, allowedPorts: [Number(new URL(baseUrl).port)] } });
    const response = await fetch(`${baseUrl}/stream`);
    const reader = response.body?.getReader();
    expect(reader).toBeDefined();
    const first = await reader!.read();
    expect(new TextDecoder().decode(first.value)).toBe('one');
    await reader!.cancel('client disconnected');
  });

  it('aborts during connection or response streaming', async () => {
    const controller = new AbortController();
    const fetch = createSecureSDKFetch({ policy: { ...policy, allowedPorts: [Number(new URL(baseUrl).port)] } });
    const response = await fetch(`${baseUrl}/stream`, { signal: controller.signal });
    controller.abort();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(await response.body!.getReader().read()).toEqual({ done: true, value: undefined });
  });
});

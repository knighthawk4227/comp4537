import dns from 'dns';
import https from 'https';
import { BlockList, isIP, LookupFunction } from 'net';
import { isValidShopDomain } from './domain';

// SSRF guard for requests to user-supplied store domains:
// HTTPS only, public hostnames only, every resolved address checked at connect time
// (so DNS rebinding can't swap in a private IP), no redirects, hard timeout and size cap.

const blocked = new BlockList();
for (const [net, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3],
] as const) blocked.addSubnet(net, prefix, 'ipv4');
for (const [net, prefix] of [
  ['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8], ['64:ff9b::', 96],
] as const) blocked.addSubnet(net, prefix, 'ipv6');

export function isPublicAddress(addr: string): boolean {
  const mapped = addr.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i); // IPv4-mapped IPv6
  if (mapped) addr = mapped[1];
  const family = isIP(addr);
  if (!family) return false;
  return !blocked.check(addr, family === 4 ? 'ipv4' : 'ipv6');
}

const guardedLookup: LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, '', 0);
    const list = addresses as dns.LookupAddress[];
    const bad = list.find((a) => !isPublicAddress(a.address));
    if (!list.length || bad) return callback(new Error(`Blocked address for ${hostname}`), '', 0);
    if ((options as dns.LookupAllOptions).all) return (callback as any)(null, list);
    callback(null, list[0].address, list[0].family);
  });
};

export class FetchError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

export interface SafeRequest {
  method?: 'GET' | 'POST';
  body?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  maxBytes?: number;
}

export function safeFetchJson(rawUrl: string, req: SafeRequest = {}): Promise<unknown> {
  const url = new URL(rawUrl);
  if (url.protocol !== 'https:') return Promise.reject(new FetchError('HTTPS only'));
  if (url.port || url.username || url.password) return Promise.reject(new FetchError('Bad URL'));
  if (!isValidShopDomain(url.hostname)) return Promise.reject(new FetchError('Bad host'));
  const maxBytes = req.maxBytes ?? 2 * 1024 * 1024;

  return new Promise((resolve, reject) => {
    const r = https.request(
      url,
      {
        method: req.method ?? 'GET',
        lookup: guardedLookup,
        timeout: req.timeoutMs ?? 5000,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'WatchAlerts/1.0 (+https://api.mitchellschoolwork.net)',
          ...(req.body ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(req.body) } : {}),
          ...req.headers,
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status < 200 || status >= 300) {
          res.resume();
          return reject(new FetchError(`HTTP ${status}`, status));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on('data', (c: Buffer) => {
          size += c.length;
          if (size > maxBytes) {
            r.destroy(new FetchError('Response too large'));
          } else chunks.push(c);
        });
        res.on('end', () => {
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
          } catch {
            reject(new FetchError('Invalid JSON'));
          }
        });
        res.on('error', reject);
      },
    );
    r.on('timeout', () => r.destroy(new FetchError('Timeout')));
    r.on('error', reject);
    if (req.body) r.write(req.body);
    r.end();
  });
}

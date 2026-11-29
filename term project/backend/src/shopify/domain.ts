import { isIP } from 'net';

// Public DNS hostname only: no IPs, ports, userinfo, or single-label hosts (localhost etc.).
const HOSTNAME = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export function isValidShopDomain(host: string): boolean {
  if (isIP(host)) return false;
  if (!HOSTNAME.test(host)) return false;
  return !/(^|\.)(localhost|local|internal|lan|home|arpa)$/.test(host);
}

import { createHash } from 'node:crypto';
import type { Request } from 'express';

export interface ParsedUserAgent {
  deviceType: 'mobile' | 'tablet' | 'desktop' | 'bot' | 'unknown';
  os: string;
  browser: string;
}

export interface ExtractedGeo {
  country: string;
  region: string | null;
  city: string | null;
}

export function parseUserAgent(ua: string | undefined): ParsedUserAgent {
  if (!ua) {
    return { deviceType: 'unknown', os: 'unknown', browser: 'unknown' };
  }

  const lower = ua.toLowerCase();

  let deviceType: ParsedUserAgent['deviceType'] = 'desktop';
  if (/bot|crawl|spider|slurp|curl|wget|python-requests|postman/i.test(ua)) {
    deviceType = 'bot';
  } else if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    deviceType = 'tablet';
  } else if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua)) {
    deviceType = 'mobile';
  }

  let os = 'other';
  if (/windows nt/i.test(ua)) os = 'Windows';
  else if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/mac os x|macintosh/i.test(ua)) os = 'macOS';
  else if (/linux/i.test(ua)) os = 'Linux';

  let browser = 'other';
  if (/edg\//i.test(ua)) browser = 'Edge';
  else if (/opr\/|opera/i.test(ua)) browser = 'Opera';
  else if (/chrome|crios/i.test(ua) && !/edg\//i.test(ua)) browser = 'Chrome';
  else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
  else if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) browser = 'Safari';
  else if (lower.includes('curl')) browser = 'curl';

  return { deviceType, os, browser };
}

function firstHeader(req: Request, names: string[]): string | null {
  for (const name of names) {
    const val = req.headers[name];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
    if (Array.isArray(val) && val[0]?.trim()) {
      return val[0].trim();
    }
  }
  return null;
}

export function extractGeo(req: Request): ExtractedGeo {
  const country =
    firstHeader(req, [
      'cf-ipcountry',
      'x-vercel-ip-country',
      'x-country-code',
      'x-geo-country',
    ]) ?? 'unknown';

  const region = firstHeader(req, [
    'x-vercel-ip-country-region',
    'cf-region-code',
    'x-geo-region',
  ]);

  const city = firstHeader(req, [
    'x-vercel-ip-city',
    'cf-ipcity',
    'x-geo-city',
  ]);

  return { country, region, city };
}

export function extractReferrerHost(req: Request): string | null {
  const ref = firstHeader(req, ['referer', 'referrer']);
  if (!ref) return null;
  try {
    return new URL(ref).hostname || ref;
  } catch {
    return ref.slice(0, 200);
  }
}

export function hashClientIp(req: Request): string | null {
  const forwarded = firstHeader(req, ['x-forwarded-for', 'cf-connecting-ip']);
  const ip = forwarded ? forwarded.split(',')[0].trim() : req.ip;
  if (!ip) return null;
  return createHash('sha256').update(ip).digest('hex').slice(0, 16);
}

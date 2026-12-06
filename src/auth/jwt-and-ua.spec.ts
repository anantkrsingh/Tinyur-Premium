import { createHmac } from 'node:crypto';
import { extractCookie, verifyHs256Jwt } from './jwt.util';
import { parseUserAgent } from '../analytics/ua-parser.util';

function signTestJwt(payload: Record<string, unknown>, secret: string): string {
  const header = Buffer.from(
    JSON.stringify({ alg: 'HS256', typ: 'JWT' }),
  ).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', secret)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${sig}`;
}

describe('Auth & Analytics utilities', () => {
  it('verifies a valid HS256 JWT and rejects expired or tampered tokens', () => {
    const secret = 'tinyur-dev-auth-secret-change-me';
    const valid = signTestJwt(
      {
        sub: 'user123',
        email: 'a@b.com',
        name: 'Test',
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
      secret,
    );
    expect(verifyHs256Jwt(valid)).toEqual({
      sub: 'user123',
      email: 'a@b.com',
      name: 'Test',
      exp: expect.any(Number),
    });

    const expired = signTestJwt(
      {
        sub: 'user123',
        email: 'a@b.com',
        name: 'Test',
        exp: Math.floor(Date.now() / 1000) - 10,
      },
      secret,
    );
    expect(verifyHs256Jwt(expired)).toBeNull();
    expect(verifyHs256Jwt(`${valid}x`)).toBeNull();
  });

  it('extracts cookie by name', () => {
    expect(
      extractCookie('foo=bar; tinyur_session=abc.def.ghi; x=1', 'tinyur_session'),
    ).toBe('abc.def.ghi');
    expect(extractCookie('foo=bar', 'tinyur_session')).toBeNull();
  });

  it('parses user agent into device, os, and browser', () => {
    expect(
      parseUserAgent(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
      ),
    ).toEqual({
      deviceType: 'mobile',
      os: 'iOS',
      browser: 'Safari',
    });

    expect(
      parseUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      ),
    ).toEqual({
      deviceType: 'desktop',
      os: 'Windows',
      browser: 'Chrome',
    });
  });
});

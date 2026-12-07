import { parseUserAgent } from './ua-parser.util';

describe('parseUserAgent', () => {
  it('parses mobile and desktop user agents', () => {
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

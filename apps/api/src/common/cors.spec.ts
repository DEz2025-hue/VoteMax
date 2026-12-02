import { describe, expect, it } from 'vitest';
import { parseAllowedOrigins } from './cors';

describe('allowed browser origins', () => {
  it('falls back to the single web origin, then to localhost', () => {
    expect(parseAllowedOrigins({ WEB_ORIGIN: 'https://pga.example/' })).toEqual(['https://pga.example']);
    expect(parseAllowedOrigins({})).toEqual(['http://localhost:3000']);
  });

  it('accepts a comma-separated list and ignores spaces, trailing slashes and blanks', () => {
    expect(parseAllowedOrigins({ CORS_ORIGINS: 'https://a.example, https://www.a.example/ ,, https://b.vercel.app' }))
      .toEqual(['https://a.example', 'https://www.a.example', 'https://b.vercel.app']);
  });

  it('prefers CORS_ORIGINS over WEB_ORIGIN', () => {
    expect(parseAllowedOrigins({ CORS_ORIGINS: 'https://a.example', WEB_ORIGIN: 'https://b.example' })).toEqual(['https://a.example']);
  });
});

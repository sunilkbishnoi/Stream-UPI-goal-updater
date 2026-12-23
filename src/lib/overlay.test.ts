import { describe, expect, it } from 'vitest';
import { buildOverlayPath, isOverlayToken, readOverlayToken } from './overlay';

const TOKEN = '123e4567-e89b-42d3-a456-426614174000';

describe('overlay token helpers', () => {
  it('reads a UUID overlay token from the query string', () => {
    expect(readOverlayToken(`?overlay=${TOKEN}`)).toBe(TOKEN);
    expect(readOverlayToken('?overlay=not-a-token')).toBeNull();
    expect(isOverlayToken(TOKEN)).toBe(true);
  });

  it('builds overlay paths with the token', () => {
    expect(buildOverlayPath('/qr', TOKEN)).toBe(`/qr?overlay=${TOKEN}`);
  });
});

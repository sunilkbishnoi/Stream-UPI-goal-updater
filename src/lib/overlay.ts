const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isOverlayToken(value: string | null | undefined): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

export function readOverlayToken(search: string): string | null {
  const token = new URLSearchParams(search).get('overlay');
  return isOverlayToken(token) ? token : null;
}

export function buildOverlayPath(path: '/qr' | '/top-donors', token: string): string {
  return `${path}?overlay=${encodeURIComponent(token)}`;
}

export function createOverlayToken(): string {
  return crypto.randomUUID();
}

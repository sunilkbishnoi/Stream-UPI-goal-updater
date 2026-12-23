import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function read(name) {
  return readFileSync(join(root, name), 'utf8');
}

describe('extension runtime contract', () => {
  test('content script does not reload the Freecharge page or auto-sync on a timer', () => {
    const content = read('content.js');
    expect(content).not.toMatch(/location\.reload/);
    expect(content).not.toMatch(/setInterval/);
    expect(content).not.toMatch(/initAutoSync/);
    expect(content).toMatch(/MANUAL_SYNC/);
  });

  test('content script does not invent time-based transaction IDs or use the broad fallback scraper', () => {
    const content = `${read('content.js')}\n${read('parser.js')}`;
    expect(content).not.toMatch(/FC_\$\{Date\.now\(\)/);
    expect(content).not.toMatch(/scrapeTransactionsAlternative/);
  });

  test('content scripts load as classic scripts with the parser first', () => {
    const manifest = JSON.parse(read('manifest.json'));
    const entry = manifest.content_scripts[0];
    expect(entry.type).toBeUndefined();
    expect(entry.js).toEqual(['parser.js', 'content.js']);
    expect(read('content.js')).not.toMatch(/^\s*import\s/m);
    expect(read('parser.js')).not.toMatch(/^\s*export\s/m);
  });

  test('popup signs in with email and password and does not assign untrusted innerHTML', () => {
    const popupJs = read('popup.js');
    const popupHtml = read('popup.html');
    expect(popupHtml).toMatch(/type="email"/);
    expect(popupHtml).toMatch(/type="password"/);
    expect(popupJs).toMatch(/signInWithPassword|grant_type=password|email/);
    expect(popupJs).not.toMatch(/innerHTML\s*=/);
  });

  test('manifest declares the current Supabase host and does not embed secrets', () => {
    const manifest = JSON.parse(read('manifest.json'));
    const joined = JSON.stringify(manifest);
    expect(manifest.host_permissions).toEqual(
      expect.arrayContaining([
        'https://www.freecharge.in/*',
        'https://xwkkfzjxhsyotabzbeow.supabase.co/*',
      ]),
    );
    expect(joined).not.toMatch(/service.role/i);
    expect(read('content.js')).not.toMatch(/ukztixhjtgewjmkpulgp/);
    expect(read('config.js')).not.toMatch(/ukztixhjtgewjmkpulgp/);
  });

  test('background worker has no dead action click handler', () => {
    expect(read('background.js')).not.toMatch(/chrome\.action\.onClicked/);
  });

  test('extension README uses the real folder name and current project', () => {
    const readme = read('README.md');
    expect(readme).not.toMatch(/replace your existing README/i);
    expect(readme).not.toMatch(/extension\/content\.js/);
    expect(readme).toMatch(/Freecharge extension/);
    expect(readme).toMatch(/xwkkfzjxhsyotabzbeow/);
    expect(readme).not.toMatch(/DEFAULT_PROJECT_REF = 'tbgqyxhgkhtirxuccipd'/);
    expect(readme).toMatch(/email/i);
    expect(readme).toMatch(/explicit/i);
  });
});

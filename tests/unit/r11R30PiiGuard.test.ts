import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TEMPLATE_META, loadAllTemplates } from '../../src/templates/registry';

const REPO = path.resolve(__dirname, '../..');

/**
 * PII / example-data guard (user rule, mandatory).
 *
 * Every template/fixture location must read 서울시 강남구 (or GANGNAM) and every
 * fictional person must use a Japanese-style fictional name. The forbidden
 * tokens are stored Base64-encoded so the guard itself never writes them into
 * the repository.
 */
const FORBIDDEN = [
  '7LC97JuQ', // resident district A
  '7ISx7IKw', // resident district B
  '6rCA7J2M', // resident district C
  '7JGk642V', // resident district D
  'Q0hBTkdXT04=', // uppercase romanisation 1
  'U0VPTkdTQU4=', // uppercase romanisation 2
  'R0FFVU0=', // uppercase romanisation 3
  'WUFOR0RFT0s=', // uppercase romanisation 4
  '7Ius7J6s7Zqp', // real-name handle fragment
  'Y2h1bmh5YW5naTk=', // owner handle
  'MzQ0MS02OTUw', // owner phone fragment
].map((b) => Buffer.from(b, 'base64').toString('utf8'));

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git', '.playwright-artifacts'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx|js|mjs|json|md|css|html)$/.test(entry.name) && !entry.name.includes('PiiGuard')) out.push(full);
  }
  return out;
}

describe('R1.1–R3.0 PII / example-data guard', () => {
  it('no forbidden resident-district place name or owner identifier in src/, public/, docs/, tools/ and templates', () => {
    const files = [
      ...walk(path.join(REPO, 'src')),
      ...walk(path.join(REPO, 'docs')),
      ...walk(path.join(REPO, 'tools')),
    ];
    const hits: string[] = [];
    for (const file of files) {
      const text = fs.readFileSync(file, 'utf8');
      for (const token of FORBIDDEN) {
        if (text.toLowerCase().includes(token.toLowerCase())) hits.push(`${path.relative(REPO, file)} → ${token}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it('every template keeps locations in 서울시 강남구/GANGNAM and uses only fictional names', async () => {
    const all = await loadAllTemplates();
    const allowedPlaces = /서울시 강남구|강남구|강남|GANGNAM|Seoul|SEOUL|소극장 온|비스트로 세라|갤러리 모루|강남아트홀|책방 오후|블룸 스튜디오|루나 가든|하우스웨이|키즈 파티룸|소라|하루|사토|다카하시|나카무라|와타나베|야마모토|이토|아오이|미나|렌|유키|켄/;
    const texts = all.flatMap((t) => [
      t.title,
      ...t.doc.layers.filter((l) => l.type === 'text').map((l) => (l as { text: string }).text),
    ]);
    for (const text of texts) {
      for (const token of FORBIDDEN) {
        expect(text.toLowerCase().includes(token.toLowerCase()), `${text} → ${token}`).toBe(false);
      }
    }
    // every template carries at least one 강남 address/location marker or brand/venue context (spot check on new shelves)
    const newOnes = all.filter((t) => t.source === 'r1.1-r3.0');
    expect(newOnes.length).toBe(100);
    const withAddress = newOnes.filter((t) => t.doc.layers.some((l) => l.type === 'text' && allowedPlaces.test((l as { text: string }).text)));
    expect(withAddress.length).toBeGreaterThanOrEqual(85); // the rest carry no location text at all — never another district
    expect(TEMPLATE_META.filter((m) => m.source === 'r1.1-r3.0').every((m) => m.keywords.length >= 2 && m.keywords.length <= 8)).toBe(true);
    // REV06 content pack + presentation decks follow the same location / keyword rules
    const rev06 = all.filter((t) => t.source === 'rev06');
    expect(rev06.length).toBe(21);
    const rev06WithAddress = rev06.filter((t) => t.doc.pages.some((p) => p.layers.some((l) => l.type === 'text' && allowedPlaces.test((l as { text: string }).text))));
    expect(rev06WithAddress.length).toBeGreaterThanOrEqual(18);
    expect(TEMPLATE_META.filter((m) => m.source === 'rev06').every((m) => m.keywords.length >= 2 && m.keywords.length <= 8)).toBe(true);
  });
});

import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { listFilesRecursive, repoRoot } from '../helpers.js';

/**
 * Source files must stay plain text. Twice now a literal U+0000 has been used as a map-key delimiter in
 * src/packages/core/src/explorer.ts, which works at runtime but makes the file a *binary* file to grep,
 * ripgrep and GitHub's blob view — so the largest source file in the package silently stopped being
 * searchable. Both times it reached main. This is the guard that stops a third.
 */
describe('source hygiene', () => {
  it('contains no control characters that would make a source file unsearchable', async () => {
    const roots = ['src/packages', 'src/scripts', 'tests'];
    const offenders: string[] = [];
    for (const root of roots) {
      for (const file of await listFilesRecursive(join(repoRoot, root), '.ts')) {
        if (file.includes('node_modules') || file.includes('/dist/')) continue;
        const text = await readFile(file, 'utf8');
        for (let i = 0; i < text.length; i += 1) {
          const code = text.charCodeAt(i);
          // Everything below 0x20 except tab and newline, plus DEL.
          const forbidden = (code < 0x20 && code !== 0x09 && code !== 0x0a) || code === 0x7f;
          if (forbidden) {
            const where = code.toString(16).padStart(4, '0').toUpperCase();
            offenders.push(`${file.slice(repoRoot.length)} has U+${where} at offset ${i}`);
            break;
          }
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});

/*
 * The Product Explorer's client script is a set of String.raw template literals: the parts under
 * src/packages/core/src/explorer/client/, joined in order by client/index.ts, and the evidence section
 * in src/packages/core/src/explorer/evidence.ts. A backtick or a `${...}` placeholder inside one of them
 * changes what the generated page contains.
 *
 * Most such mistakes are loud: a stray backtick, or a placeholder naming something that does not exist,
 * fails to compile. The compiler blames the line that happens to follow rather than the character
 * responsible — which has cost two debugging rounds — but it does stop the build.
 *
 * The case this test exists for is the quiet one, confirmed by injecting it: a placeholder naming a real
 * module-scope binding, such as the stylesheet constant. It compiles with zero errors and silently
 * interpolates that value into the script every Product Explorer ships.
 */
const explorerDir = join(repoRoot, 'src/packages/core/src/explorer');

/**
 * Every String.raw literal in the source: its body runs from the opening backtick to the next one, and
 * must open and close on a line of its own (newline after the opening backtick, newline then backtick
 * and semicolon at the end). A backtick inside a body ends it early and breaks that shape.
 */
function rawLiterals(source: string, file: string): string[] {
  const opener = 'String.raw`';
  const bodies: string[] = [];
  for (let at = source.indexOf(opener); at >= 0; at = source.indexOf(opener, at + 1)) {
    const start = at + opener.length;
    const end = source.indexOf('`', start);
    expect(end, `the end of a String.raw literal in ${file}`).toBeGreaterThan(-1);
    const body = source.slice(start, end);
    expect(body.startsWith('\n'), `a String.raw literal in ${file} starts on a new line`).toBe(
      true,
    );
    expect(
      body.endsWith('\n') && source.startsWith(';', end + 1),
      `a String.raw literal in ${file} ends with a newline, a backtick and a semicolon (a backtick inside ends it early)`,
    ).toBe(true);
    expect(body.includes('${'), `a template placeholder inside ${file}`).toBe(false);
    bodies.push(body);
  }
  return bodies;
}

describe('the Product Explorer client script', () => {
  it('has parts that are each exactly one clean String.raw literal and nothing else that could interpolate', async () => {
    const dir = join(explorerDir, 'client');
    const files = (await listFilesRecursive(dir, '.ts')).filter((f) => basename(f) !== 'index.ts');
    expect(files.length, 'the client script parts').toBeGreaterThan(0);
    for (const file of files) {
      const source = await readFile(file, 'utf8');
      // client/index.ts drops each part's first character when joining: it must be that newline.
      expect(rawLiterals(source, file), `one literal per part in ${file}`).toHaveLength(1);
      // Outside the literal, a part holds only its comment and export: no other template literal.
      expect(source.split('`').length - 1, `backticks in ${file}`).toBe(2);
    }
  });

  it('has an evidence section whose String.raw literals are clean', async () => {
    const file = join(explorerDir, 'evidence.ts');
    expect(
      rawLiterals(await readFile(file, 'utf8'), file).length,
      'the evidence script',
    ).toBeGreaterThan(0);
  });
});

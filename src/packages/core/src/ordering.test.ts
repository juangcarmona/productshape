import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * QR-DETERMINISM: the same input gives the same output on every machine. `localeCompare` follows
 * the language of the machine (in Czech, `CH` sorts after `H`), so a generated file could change
 * without a change in the model.
 */
describe('ordering', () => {
  it('never depends on the language of the machine', async () => {
    const packages = join(import.meta.dirname, '..', '..');
    const offenders: string[] = [];
    for (const name of await readdir(packages)) {
      const source = join(packages, name, 'src');
      const files = await readdir(source, { recursive: true }).catch(() => []);
      for (const file of files) {
        if (!file.endsWith('.ts') || file.endsWith('.test.ts')) continue;
        if ((await readFile(join(source, file), 'utf8')).includes('localeCompare(')) {
          offenders.push(`${name}/${file}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});

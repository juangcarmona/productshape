import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openRepository, validateBaseline } from '@prodshape/core';
import { describe, expect, it } from 'vitest';
import { listFilesRecursive, repoRoot, validateMarkdownDocument } from '../helpers.js';

describe('examples', () => {
  it('every artifact in examples/minimal validates without diagnostics', async () => {
    const files = await listFilesRecursive(
      join(repoRoot, 'examples', 'minimal', 'product', 'model'),
      '.md',
    );
    expect(files).toHaveLength(9);
    for (const file of files) {
      const result = await validateMarkdownDocument(file);
      expect.soft(result.diagnostics, result.file).toEqual([]);
    }
  });

  it('the examples/shop model validates without diagnostics under PDaC 0.5.0', async () => {
    const repo = await openRepository(join(repoRoot, 'examples', 'shop'), undefined, '0.5.0');
    const baseline = await validateBaseline(repo);
    expect(baseline.artifacts).toHaveLength(45);
    expect(baseline.diagnostics).toEqual([]);
  });

  it('the tests in examples/shop pass and record evidence for the artifacts they cite', async () => {
    const shop = join(repoRoot, 'examples', 'shop');
    const result = spawnSync(process.execPath, ['tests/record-evidence.mjs', '--allow-dirty'], {
      cwd: shop,
      encoding: 'utf8',
    });
    expect(result.status, result.stderr).toBe(0);
    const file = join(shop, 'evidence', 'verification-evidence.json');
    const evidence = JSON.parse(await readFile(file, 'utf8')) as {
      results: { outcome: string }[];
    };
    expect(evidence.results).toHaveLength(10);
    expect(evidence.results.every((entry) => entry.outcome === 'passed')).toBe(true);
  });

  it.each([
    ['actor-wrong-prefix.md', 'PRODUCT004'],
    ['bounded-context-owns-terms.md', 'PRODUCT002'],
  ])('examples/invalid/%s stays broken with %s', async (fileName, expectedCode) => {
    const result = await validateMarkdownDocument(join(repoRoot, 'examples', 'invalid', fileName));
    expect(result.diagnostics.map((d) => d.code)).toContain(expectedCode);
  });
});

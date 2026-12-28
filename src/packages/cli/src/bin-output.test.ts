import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const repoRoot = fileURLToPath(new URL('../../../..', import.meta.url));
const bin = fileURLToPath(new URL('../dist/bin.js', import.meta.url));

it('flushes complete large JSON citation reports to a pipe before exiting', async () => {
  const root = await mkdtemp(join(tmpdir(), 'productshape-json-output-'));
  try {
    await mkdir(join(root, '.product'), { recursive: true });
    await writeFile(join(root, '.product/config.yaml'), 'version: v1alpha1\n');
    await cp(join(repoRoot, 'examples/minimal/product/model'), join(root, 'docs/product/model'), {
      recursive: true,
    });
    await mkdir(join(root, 'specs'));
    const digest = 'sha256:' + '0'.repeat(64);
    const citations = Array.from(
      { length: 1200 },
      (_, i) => `<!-- pdac:cite id="FR-MISSING-${i}" digest="${digest}" -->`,
    ).join('\n');
    await writeFile(join(root, 'specs/consumer.md'), citations);
    const run = spawnSync(
      process.execPath,
      [bin, 'citations', 'verify', 'specs', '--format', 'json'],
      { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 },
    );
    expect(run.error).toBeUndefined();
    expect(run.status).toBe(1);
    expect(Buffer.byteLength(run.stdout)).toBeGreaterThan(200_000);
    const report = JSON.parse(run.stdout);
    expect(report.summary.total).toBe(1200);
    expect(report.summary.unresolved).toBe(1200);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

import { spawn, spawnSync } from 'node:child_process';
import { closeSync, openSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, expect, it } from 'vitest';

const repoRoot = fileURLToPath(new URL('../../../..', import.meta.url));
const bin = fileURLToPath(new URL('../dist/bin.js', import.meta.url));

// Every citation is unresolved, so the command writes a report far larger than a pipe holds and
// ends with exit code 1.
const args = [bin, 'citations', 'verify', 'specs', '--format', 'json'];
let root: string;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'productshape-json-output-'));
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
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

it('flushes complete large JSON citation reports to a pipe before exiting', () => {
  const run = spawnSync(process.execPath, args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  });
  expect(run.error).toBeUndefined();
  expect(run.status).toBe(1);
  expect(Buffer.byteLength(run.stdout)).toBeGreaterThan(200_000);
  const report = JSON.parse(run.stdout);
  expect(report.summary.total).toBe(1200);
  expect(report.summary.unresolved).toBe(1200);
}, 30_000);

it('writes the same bytes to a pipe as to a file, with the same exit code', async () => {
  const file = join(root, 'report.json');
  const fd = openSync(file, 'w');
  const toFile = spawnSync(process.execPath, args, { cwd: root, stdio: ['ignore', fd, 'pipe'] });
  closeSync(fd);
  const toPipe = spawnSync(process.execPath, args, { cwd: root, maxBuffer: 8 * 1024 * 1024 });
  const written = await readFile(file);
  expect(written.length).toBeGreaterThan(200_000);
  expect(toPipe.stdout.length).toBe(written.length);
  expect(toPipe.stdout.equals(written)).toBe(true);
  expect(toPipe.status).toBe(toFile.status);
}, 30_000);

it('ends quietly when the reader closes the pipe early', async () => {
  const child = spawn(process.execPath, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  let errors = '';
  child.stderr.setEncoding('utf8').on('data', (text: string) => (errors += text));
  // Like `| head -1`: take the first chunk and close, with most of the report still unwritten.
  child.stdout.once('data', () => child.stdout.destroy());
  // A process that never ended would run into this test's timeout.
  const signal = await new Promise<NodeJS.Signals | null>((resolve, reject) => {
    child.once('error', reject);
    child.once('close', (_code, killedBy) => resolve(killedBy));
  });
  expect(signal).toBeNull();
  expect(errors).not.toMatch(/EPIPE|Unhandled|^\s+at /m);
}, 30_000);

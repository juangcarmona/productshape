import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runCli } from '../program.js';

const fixture = fileURLToPath(
  new URL('../../../../../tests/fixtures/evidence-coverage/repo', import.meta.url),
);
let work: string;

async function run(...argv: string[]) {
  const out: string[] = [];
  const err: string[] = [];
  const code = await runCli(argv, { cwd: work, out: (l) => out.push(l), err: (l) => err.push(l) });
  return { code, out: out.join('\n'), err: err.join('\n') };
}
const read = (path: string) => readFile(join(work, path), 'utf8');

beforeEach(async () => {
  work = await mkdtemp(join(tmpdir(), 'prodshape-cited-impact-'));
  await cp(fixture, work, { recursive: true });
  await mkdir(join(work, 'src'));
  await mkdir(join(work, 'e2e'));
  await writeFile(join(work, 'src/links.ts'), 'export const links = [];\n');
  await writeFile(join(work, 'src/links.test.ts'), '// neighbour\n');
  await writeFile(join(work, 'e2e/links.spec.ts'), '// a test\n');
});
afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

describe('cite --to', () => {
  it('writes a sidecar that verifies, keeps other entries and never touches the file', async () => {
    const before = await read('e2e/links.spec.ts');
    const dry = await run('cite', '--id', 'FR-SHORTEN', '--to', 'e2e/links.spec.ts', '--dry-run');
    expect(dry.code).toBe(0);
    await expect(read('e2e/links.spec.citations.yml')).rejects.toThrow();
    expect((await run('cite', '--id', 'FR-SHORTEN', '--to', 'e2e/links.spec.ts')).code).toBe(0);
    const first = await read('e2e/links.spec.citations.yml');
    expect(dry.out).toContain(first.trimEnd());
    expect((await run('cite', '--id', 'FR-EXPIRY', '--to', 'e2e/links.spec.ts')).code).toBe(0);
    const both = await read('e2e/links.spec.citations.yml');
    expect(both.startsWith(first)).toBe(true);
    expect(await read('e2e/links.spec.ts')).toBe(before);
    expect((await run('citations', 'verify', '.')).out).toContain('2 citation(s): 2 current');
  });

  it('refreshes one digest, and changes no byte when the citation is current', async () => {
    await run('cite', '--id', 'FR-SHORTEN', '--to', 'src/links.ts');
    const current = await read('src/links.citations.yml');
    const authored = current.replace(/  - id: (\S+)/, '  # why\n  -   id: "$1"');
    await writeFile(join(work, 'src/links.citations.yml'), authored);
    await run('cite', '--id', 'FR-SHORTEN', '--to', 'src/links.ts');
    expect(await read('src/links.citations.yml')).toBe(authored);
    await writeFile(
      join(work, 'src/links.citations.yml'),
      current.replace(/sha256:\w+/, `sha256:${'0'.repeat(64)}`),
    );
    await run('cite', '--id', 'FR-SHORTEN', '--to', 'src/links.ts');
    expect(await read('src/links.citations.yml')).toBe(current);
  });

  it('refuses what it cannot record and writes nothing', async () => {
    const broken = 'citations: [\n';
    await writeFile(join(work, 'src/links.citations.yml'), broken);
    expect((await run('cite', '--id', 'FR-SHORTEN', '--to', 'src/links.ts')).code).toBe(1);
    expect(await read('src/links.citations.yml')).toBe(broken);
    await writeFile(join(work, 'spec.md'), '# x\n');
    for (const [id, to, code] of [
      ['FR-NOPE', 'e2e/links.spec.ts', 1],
      ['FR-SHORTEN', '../x.ts', 2],
      ['FR-SHORTEN', 'missing.ts', 2],
      ['FR-SHORTEN', 'spec.md', 2],
    ] as const)
      expect((await run('cite', '--id', id, '--to', to)).code).toBe(code);
    const anchor = ['cite', '--id', 'FR-SHORTEN', '--anchor', 'S99', '--to', 'e2e/links.spec.ts'];
    expect((await run(...anchor)).code).toBe(1);
    await expect(read('e2e/links.spec.citations.yml')).rejects.toThrow();
  });
});

describe('impact --consumers', () => {
  const impact = async (...extra: string[]) =>
    JSON.parse((await run('impact', 'UC-SHORTEN', '--format', 'json', ...extra)).out);

  it('lists nothing about files unless asked', async () => {
    expect(await impact()).not.toHaveProperty('consumers');
    expect((await run('impact', 'UC-SHORTEN', '--code', 'src')).code).toBe(2);
  });

  it('names the file a sidecar speaks for, with the reason, and leaves the rest out', async () => {
    const questioned = (await impact()).questioned.map((q: { id: string }) => q.id);
    expect(questioned).toContain('FR-SHORTEN');
    await run('cite', '--id', 'UC-SHORTEN', '--to', 'src/links.ts');
    await run('cite', '--id', 'FR-SHORTEN', '--to', 'e2e/links.spec.ts');
    await writeFile(join(work, 'src/other.ts'), '// UC-SHORTEN\n');
    // A citation inside the product definition is not a consumer.
    await mkdir(join(work, 'product/changes/active/chg-x'), { recursive: true });
    const { files } = (await impact('--consumers')).consumers;
    expect(files).toEqual([
      {
        file: 'src/links.ts',
        group: 'code',
        because: [
          {
            id: 'UC-SHORTEN',
            relation: 'changed',
            reference: 'current',
            sidecar: 'src/links.citations.yml',
          },
        ],
      },
      {
        file: 'e2e/links.spec.ts',
        group: 'tests',
        because: [
          {
            id: 'FR-SHORTEN',
            relation: 'questioned',
            reference: 'current',
            sidecar: 'e2e/links.spec.citations.yml',
          },
        ],
      },
    ]);
    const mentioned = (await impact('--consumers', '--code', 'src')).consumers.files;
    expect(mentioned.find((f: { file: string }) => f.file === 'src/other.ts').because).toEqual([
      { id: 'UC-SHORTEN', relation: 'changed', reference: 'mention' },
    ]);
    const text = (await run('impact', 'UC-SHORTEN', '--consumers', '--depth', '1')).out;
    expect(text).toContain('a listed file may need no change');
    expect(text).toContain('e2e/links.spec.ts  cites FR-SHORTEN (put in question)');
  });

  it('counts archived changes and marks a stale citation', async () => {
    await run('cite', '--id', 'UC-SHORTEN', '--to', 'src/links.ts');
    const digest = /sha256:\w+/.exec(await read('src/links.citations.yml'))![0];
    const stale = `sha256:${'0'.repeat(64)}`;
    await writeFile(
      join(work, 'src/links.citations.yml'),
      `citations:\n  - id: UC-SHORTEN\n    digest: ${stale}\n`,
    );
    await mkdir(join(work, 'openspec/changes/archive/2026-01-01-x'), { recursive: true });
    await writeFile(
      join(work, 'openspec/changes/archive/2026-01-01-x/proposal.md'),
      `<!-- pdac:cite id="UC-SHORTEN" digest="${digest}" -->\n`,
    );
    const { consumers } = await impact('--consumers');
    expect(consumers.archived).toBe(1);
    expect(consumers.files.map((f: { file: string }) => f.file)).toEqual(['src/links.ts']);
    expect(consumers.files[0].because[0].reference).toBe('stale');
  });
});

import { execFileSync } from 'node:child_process';
import { access, cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addOpenSpecIntegration } from '@prodshape/integration-openspec';
import { addSpecKitIntegration } from '@prodshape/integration-speckit';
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
const json = async (...argv: string[]) => JSON.parse((await run(...argv, '--format', 'json')).out);
const git = (...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], {
    cwd: work,
    encoding: 'utf8',
  });
const commit = () => {
  git('add', '-A');
  git('commit', '-qm', 'x');
};
async function put(path: string, content: string) {
  await mkdir(dirname(join(work, path)), { recursive: true });
  await writeFile(join(work, path), content);
}
const read = (path: string) => readFile(join(work, path), 'utf8');
const exists = (path: string) =>
  access(join(work, path)).then(
    () => true,
    () => false,
  );

const spec = `# Shorten

## Purpose

Links never expire by surprise.

## Requirements

### Requirement: Shorten a link
The system SHALL shorten a link. See FR-SHORTEN.

#### Scenario: A valid link
- **WHEN** a person sends a link
- **THEN** they get a short one

#### Scenario: A broken link
- **WHEN** the link is not valid
- **THEN** it is refused
`;
const feature = `# Feature

### User Story 1 - Shorten (Priority: P1)

A person shortens a link.

**Acceptance Scenarios**:

1. **Given** a link, **When** it is sent, **Then** a short one returns
2. **Given** a broken link, **When** it is sent, **Then** it is refused

### Edge Cases

- What happens with an empty link?

## Requirements

- **FR-001**: System MUST shorten links
`;

beforeEach(async () => {
  work = await mkdtemp(join(tmpdir(), 'prodshape-specs-'));
  await cp(fixture, work, { recursive: true });
  await put('openspec/specs/shorten/spec.md', spec);
  await put('specs/001-shorten/spec.md', feature);
  await put('specs/001-shorten/tasks.md', '- [x] T001 Build\n');
  await mkdir(join(work, '.specify'), { recursive: true });
  git('init', '-q', '-b', 'main');
  commit();
});
afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

describe('before the decision', () => {
  it('mentions the specs in doctor and integration update without changing their outcome', async () => {
    const doctor = await run('doctor');
    const update = await run('integration', 'update');
    expect(doctor.out).toContain('ok   permanent specs: this repository keeps 2 spec(s)');
    expect(update.out).toContain('this repository keeps 2 spec(s)');
    const config = await read('.product/config.yaml');
    await rm(join(work, 'openspec/specs'), { recursive: true });
    await rm(join(work, 'specs'), { recursive: true });
    const without = await run('doctor');
    expect(without.out).not.toContain('permanent specs');
    expect(without.code).toBe(doctor.code);
    expect(await read('.product/config.yaml')).toBe(config);
  });

  it('checks nothing and says so', async () => {
    const result = await run('specs', 'check');
    expect(result.code).toBe(0);
    expect(result.out).toContain('not on');
  });

  it('stays silent when the team keeps its specs', async () => {
    await put(
      '.product/config.yaml',
      `${await read('.product/config.yaml')}`.includes('extensions:')
        ? (await read('.product/config.yaml')).replace(
            /extensions:\n {2}prodshape:\n/,
            'extensions:\n  prodshape:\n    specs:\n      single-source: false\n',
          )
        : `${await read('.product/config.yaml')}extensions:\n  prodshape:\n    specs:\n      single-source: false\n`,
    );
    expect((await run('doctor')).out).not.toContain('permanent specs');
    expect((await run('specs', 'check')).code).toBe(0);
  });
});

describe('enable', () => {
  it('reports first without writing, then records both frameworks', async () => {
    const dry = await run('specs', 'enable', '--dry-run');
    expect(dry.code).toBe(0);
    expect(git('status', '--porcelain')).toBe('');
    expect((await run('specs', 'enable')).code).toBe(0);
    const list = await read('.product/specs.yaml');
    expect(list).toContain('openspec:shorten');
    expect(list).toContain('speckit:001-shorten');
    expect(await read('.product/config.yaml')).toContain('single-source: true');
    expect((await run('specs', 'check')).code).toBe(0);
    expect((await run('doctor')).out).toContain('ok   permanent specs: none is new or changed, 2');
  });

  it('does not accept new specs by running again', async () => {
    await run('specs', 'enable');
    await put('openspec/specs/new/spec.md', spec);
    await run('specs', 'enable');
    expect((await run('specs', 'check')).code).toBe(1);
    expect((await run('doctor')).out).toContain('FAIL permanent specs: 1 problem(s)');
  });

  it('is refused while the model is empty', async () => {
    await rm(join(work, 'product/model'), { recursive: true });
    await mkdir(join(work, 'product/model'));
    const result = await run('specs', 'enable');
    expect(result.code).toBe(1);
    expect(result.err).toContain('empty');
    expect(await exists('.product/specs.yaml')).toBe(false);
  });

  it('changes the guidance of the integrations, and update restores it when the mode is off', async () => {
    await put('openspec/config.yaml', 'schema: spec-driven\n');
    await addOpenSpecIntegration(work, { cliVersion: '1.11.0' });
    await addSpecKitIntegration(work);
    const before = [await read('openspec/config.yaml'), await read('.specify/memory/pdac.md')];
    await run('specs', 'enable');
    expect(await read('openspec/config.yaml')).toContain('Do not archive this change');
    expect(await read('openspec/config.yaml')).not.toContain('Archive only when every document');
    expect(await read('.specify/memory/pdac.md')).toContain('keeps no permanent specs');
    expect(await read('.product/integrations/openspec.ci.yml')).toContain('specs check --base');
    const changed = await read('openspec/config.yaml');
    await run('integration', 'update');
    expect(await read('openspec/config.yaml')).toBe(changed);
    await put(
      '.product/config.yaml',
      (await read('.product/config.yaml')).replace('single-source: true', 'single-source: false'),
    );
    await run('integration', 'update');
    expect([await read('openspec/config.yaml'), await read('.specify/memory/pdac.md')]).toEqual(
      before,
    );
  });
});

describe('check', () => {
  beforeEach(async () => {
    await run('specs', 'enable');
    commit();
    git('checkout', '-qb', 'feature');
  });
  const problems = async (...extra: string[]) =>
    ((await json('specs', 'check', ...extra)).problems as { kind: string; spec: string }[]).map(
      (problem) => `${problem.kind} ${problem.spec}`,
    );

  it('refuses a new permanent spec under any file name', async () => {
    await put('openspec/specs/other/notes.md', 'A rule.');
    await put('openspec/specs/loose.md', 'A rule.');
    expect(await problems()).toEqual(['new-spec openspec:loose.md', 'new-spec openspec:other']);
  });

  it('accepts a draft while tasks are open and refuses it when they are done', async () => {
    await put('openspec/changes/add-x/specs/x/spec.md', spec);
    await put('openspec/changes/add-x/tasks.md', '- [x] 1.1 Build\n- [ ] 1.2 Test\n');
    await put('specs/002-new/spec.md', feature);
    expect(await problems('--base', 'main')).toEqual([]);
    await put('openspec/changes/add-x/tasks.md', '- [x] 1.1 Build\n- [x] 1.2 Test\n');
    await put('specs/002-new/tasks.md', '- [X] T001 Build\n');
    expect(await problems()).toEqual([
      'finished-work openspec:changes/add-x',
      'finished-work speckit:002-new',
    ]);
  });

  it('does not count hosted Product Changes or archived work', async () => {
    await put('openspec/changes/product/.openspec.yaml', 'schema: product-change\n');
    await put('openspec/changes/product/product-change/change.md', 'x');
    await put('openspec/changes/product/tasks.md', '- [x] 1.1 Apply\n');
    await put('openspec/changes/archive/2026-01-01-old/specs/x/spec.md', spec);
    await put('openspec/changes/archive/2026-01-01-old/tasks.md', '- [x] 1.1 Build\n');
    expect(await problems()).toEqual([]);
  });

  it('refuses the entry that comes with a new spec, only when it can compare', async () => {
    await put('openspec/specs/new/spec.md', spec);
    const list = await read('.product/specs.yaml');
    const digest = /shorten\/spec\.md: (sha256:\w+)/.exec(list)![1];
    await put(
      '.product/specs.yaml',
      `${list}  openspec:new:\n    openspec/specs/new/spec.md: ${digest}\n`,
    );
    expect(await problems()).toEqual([]);
    expect(await problems('--base', 'main')).toEqual(['list-grew openspec:new']);
  });

  it('compares with the point of separation, not with the tip of the target', async () => {
    git('checkout', '-q', 'main');
    await rm(join(work, 'openspec/specs/shorten'), { recursive: true });
    const list = await read('.product/specs.yaml');
    await put('.product/specs.yaml', list.replace(/ {2}openspec:shorten:\n.*\n/, ''));
    commit();
    git('checkout', '-q', 'feature');
    expect(await problems('--base', 'main')).toEqual([]);
  });

  it('stops on a branch it cannot find and on a list it cannot read', async () => {
    expect((await run('specs', 'check', '--base', 'origin/nope')).code).toBe(2);
    await put('.product/specs.yaml', 'specs: []\n');
    expect((await run('specs', 'check')).code).toBe(1);
  });
});

describe('retiring one spec', () => {
  const test = 'tests/shorten.test.ts';

  it('divides both formats into parts and shows what they name', async () => {
    const open = await json('specs', 'show', 'shorten');
    expect(open.parts.map((part: { id: string }) => part.id)).toEqual([
      'T',
      'R1',
      'R1.S1',
      'R1.S2',
    ]);
    expect(open.parts[1].artifacts).toEqual(['FR-SHORTEN']);
    const kit = await json('specs', 'show', '001-shorten');
    expect(kit.parts.map((part: { id: string }) => part.id)).toEqual([
      'R1',
      'R1.S1',
      'R1.S2',
      'R2',
      'R2.S1',
      'R3',
      'tasks.md#T',
    ]);
  });

  it('shows the text of chosen parts and only what is pending', async () => {
    const part = await run('specs', 'show', 'shorten', '--part', 'R1.*');
    expect(part.out).toContain('it is refused');
    expect(part.out).not.toContain('by surprise');
    await run('specs', 'record', 'shorten', '--part', 'T', '--as', 'dropped', '--reason', 'intro');
    expect((await run('specs', 'show', 'shorten', '--pending')).out).not.toContain('T  Text');
    expect((await run('specs', 'show', 'shorten', '--part', 'R9')).code).toBe(2);
  });

  it('asks which framework when two share a name', async () => {
    await put('specs/shorten/spec.md', feature);
    const result = await run('specs', 'show', 'shorten');
    expect(result.code).toBe(2);
    expect(result.err).toContain('openspec:shorten, speckit:shorten');
    expect((await run('specs', 'show', 'speckit:shorten')).code).toBe(0);
    expect((await run('specs', 'show', 'short')).err).toContain('similar: ');
  });

  it('accepts a part in the model only with an artifact that exists and a test that cites it', async () => {
    const record = (...extra: string[]) =>
      run('specs', 'record', 'shorten', '--part', 'R1.S1', '--as', 'model', ...extra);
    await put(test, 'it("shortens")');
    expect((await record()).code).toBe(2);
    expect((await record('--ref', 'FR-NOPE', '--test', test)).code).toBe(1);
    expect((await record('--ref', 'FR-SHORTEN')).code).toBe(2);
    expect((await record('--ref', 'FR-SHORTEN', '--test', 'nope.ts')).code).toBe(1);
    expect((await record('--ref', 'FR-SHORTEN', '--test', '../x.ts')).code).toBe(2);
    const uncited = await record('--ref', 'FR-SHORTEN', '--test', test);
    expect(uncited.code).toBe(1);
    expect(uncited.err).toContain(`prodshape cite --id FR-SHORTEN --to ${test}`);
    await run('cite', '--id', 'FR-SHORTEN', '--to', test);
    expect((await record('--ref', 'FR-SHORTEN', '--test', test)).code).toBe(0);
    expect((await record('--ref', 'FR-SHORTEN', '--untested', 'a definition')).code).toBe(0);
  });

  it('checks what the other outcomes name', async () => {
    const record = (...extra: string[]) =>
      run('specs', 'record', 'shorten', '--part', 'R1.S2', '--as', ...extra);
    expect((await record('nowhere')).code).toBe(2);
    expect((await record('dropped')).code).toBe(2);
    expect((await record('architecture', '--ref', 'docs/none.md')).code).toBe(1);
    expect((await record('issue', '--ref', 'later')).code).toBe(2);
    for (const ref of ['#12', 'a/b#12', 'https://example.com/1', 'ABC-12']) {
      expect((await record('issue', '--ref', ref)).code, ref).toBe(0);
    }
  });

  it('settles a whole spec only when a person sorted it as something other than product', async () => {
    const all = () =>
      run('specs', 'record', 'shorten', '--all-pending', '--as', 'dropped', '--reason', 'old');
    expect((await all()).code).toBe(1);
    expect((await run('specs', 'sort', 'shorten', '--as', 'obsolete')).code).toBe(2);
    await run('specs', 'sort', 'shorten', '--as', 'product');
    expect((await all()).code).toBe(1);
    await run('specs', 'sort', 'shorten', '--as', 'obsolete', '--reason', 'gone');
    expect((await all()).out).toContain('0 pending');
  });

  it('makes a part pending again when its text changes, and keeps the others', async () => {
    const pending = async () => (await json('specs', 'show', 'shorten')).summary.pending;
    await run('specs', 'record', 'shorten', '--part', 'T,R1.*', '--as', 'issue', '--ref', '#1');
    expect(await pending()).toBe(0);
    await put('openspec/specs/shorten/spec.md', spec.replace('it is refused', 'it is accepted'));
    expect(await pending()).toBe(1);
    expect((await run('specs', 'show', 'shorten', '--pending')).out).toContain('its text changed');
  });

  it('removes only a finished spec that Git holds, with its records', async () => {
    await run('specs', 'enable');
    await run('specs', 'sort', 'shorten', '--as', 'product');
    await put('openspec/specs/shorten/nested/spec.md', spec);
    await put('openspec/specs/shorten/api.yaml', 'a: 1\n');
    commit();
    await run('specs', 'record', 'shorten', '--part', 'T,R1.*', '--as', 'issue', '--ref', '#1');
    const early = await run('specs', 'remove', 'shorten');
    expect(early.code).toBe(1);
    expect(early.err).toContain('api.yaml#T');
    await run(
      ...['specs', 'record', 'shorten', '--part', 'api.yaml#T'],
      ...['--as', 'dropped', '--reason', 'a | copy'],
    );

    const files = git('status', '--porcelain');
    expect((await run('specs', 'remove', 'shorten', '--dry-run')).out).toContain('would delete');
    expect(git('status', '--porcelain')).toBe(files);

    const text = await read('openspec/specs/shorten/spec.md');
    await put('openspec/specs/shorten/spec.md', `${text}\n<!-- pdac-scope: cited -->\n`);
    expect((await run('specs', 'remove', 'shorten')).err).toContain('Commit them first');
    await put('openspec/specs/shorten/spec.md', text);

    const removed = await run('specs', 'remove', 'shorten');
    expect(removed.code).toBe(0);
    expect(removed.out).toContain('| R1.S1 A valid link | issue; #1 |');
    expect(removed.out).toContain('a \\| copy');
    expect(await exists('openspec/specs/shorten/spec.md')).toBe(false);
    expect(await exists('openspec/specs/shorten/api.yaml')).toBe(false);
    expect(await exists('openspec/specs/shorten/nested/spec.md')).toBe(true);
    expect(await exists('specs/001-shorten/spec.md')).toBe(true);
    expect(await exists('.product/spec-retirement/openspec')).toBe(false);
    expect(await read('.product/specs.yaml')).not.toContain('openspec:shorten:');
    expect(await read('.product/spec-retirement/kinds.yaml')).not.toContain('shorten');
  });
});

describe('many specs', () => {
  it('stays short with a thousand, and proposes one with its reason', async () => {
    const words = ['order', 'invoice', 'user', 'report', 'group'];
    for (let at = 0; at < 998; at += 1) {
      const area = at < 900 ? `${words[at % 5]}${Math.floor(at / 25)}` : `single${at}x`;
      if (at % 2) await put(`openspec/specs/${area}-${at}/spec.md`, spec);
      else {
        await put(`specs/${area}-${at}/spec.md`, feature);
        await put(`specs/${area}-${at}/tasks.md`, '- [x] T1 x\n');
      }
    }
    const status = await run('specs', 'status');
    expect(status.out).toContain('1000 permanent specs (openspec 500, speckit 500)');
    expect(status.out.split('\n').length).toBeLessThan(35);
    expect((await json('specs', 'status')).specs).toHaveLength(1000);
    expect((await run('specs', 'next')).out).toContain('1000 specs are not sorted');
    const drift = `${spec}\n<!-- pdac-drift ids="FR-SHORTEN" summary="x" -->\n`;
    await put('openspec/specs/shorten/spec.md', drift);
    expect((await json('specs', 'next')).next).toMatchObject({
      spec: 'openspec:shorten',
      reason: 'it records 1 difference with the product model',
    });
    await run('specs', 'record', '001-shorten', '--part', 'R1', '--as', 'issue', '--ref', '#1');
    expect((await json('specs', 'next')).next.spec).toBe('speckit:001-shorten');
  }, 60_000);
});

describe('doctor', () => {
  it('fails when the configuration names an integration that is not installed', async () => {
    await put(
      '.product/config.yaml',
      'version: v1alpha2\nproduct-root: product\nextensions:\n  prodshape:\n    integrations:\n      ai:\n        - claude\n',
    );
    const missing = await run('doctor');
    expect(missing.code).toBe(1);
    expect(missing.out).toContain('FAIL configured integrations: claude configured');
    expect((await run('integration', 'add', 'claude')).code).toBe(0);
    expect((await run('doctor')).out).not.toContain('configured integrations');
  });
});

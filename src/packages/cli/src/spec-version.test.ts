import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runCli } from './program.js';

interface RunResult {
  code: number;
  out: string[];
  err: string[];
}

async function run(argv: string[], cwd: string): Promise<RunResult> {
  const out: string[] = [];
  const err: string[] = [];
  const code = await runCli(argv, { cwd, out: (l) => out.push(l), err: (l) => err.push(l) });
  return { code, out, err };
}

const draftRule = `---
id: BR-UNCONSUMED
type: business-rule
title: Rule without a consumer
status: draft
---

## Rule

Every reference names an artifact that exists.

## Rationale

A reference to nothing cannot be followed or reviewed.

## Examples

A requirement derived from a missing rule is reported.

## Exceptions

None.
`;

const activeContext = `---
id: BC-EMPTY
type: bounded-context
title: Validation
status: active
---

## Responsibility

Validation decides whether the product model is structurally sound.

## Language

Reference, artifact, diagnostic.

## Boundaries

Validation ends where review of meaning begins.

## External Relationships

None.
`;

let repo: string;
let configured: string;

async function writeModel(root: string): Promise<void> {
  const model = join(root, 'docs', 'product', 'model');
  await mkdir(join(model, 'business-rules'), { recursive: true });
  await mkdir(join(model, 'domain', 'bounded-contexts'), { recursive: true });
  await writeFile(join(model, 'business-rules', 'br-unconsumed.md'), draftRule, 'utf8');
  await writeFile(join(model, 'domain', 'bounded-contexts', 'bc-empty.md'), activeContext, 'utf8');
}

beforeAll(async () => {
  // Shaped like a conformance fixture: no configuration file, run with --root.
  repo = await mkdtemp(join(tmpdir(), 'prodshape-spec-version-'));
  await writeModel(repo);
  // A repository whose configuration declares v1alpha1.
  configured = await mkdtemp(join(tmpdir(), 'prodshape-spec-version-cfg-'));
  await writeModel(configured);
  await mkdir(join(configured, '.product'), { recursive: true });
  await writeFile(join(configured, '.product', 'config.yaml'), 'version: v1alpha1\n', 'utf8');
});

afterAll(async () => {
  await rm(repo, { recursive: true, force: true });
  await rm(configured, { recursive: true, force: true });
});

function parse(result: RunResult): {
  contract?: unknown;
  diagnostics: { code: string; artifact?: string }[];
} {
  return JSON.parse(result.out.join('\n')) as {
    contract?: unknown;
    diagnostics: { code: string; artifact?: string }[];
  };
}

const codes = (result: RunResult): string[] =>
  parse(result).diagnostics.map((d) => `${d.code}@${d.artifact}`);

describe('--spec-version', () => {
  it('0.5.0 applies the active-only knowledge warning populations and reports the pair', async () => {
    const result = await run(
      ['--spec-version', '0.5.0', 'validate', '--root', '.', '--format', 'json'],
      repo,
    );
    expect(result.code).toBe(0);
    expect(parse(result).contract).toEqual({ specification: '0.5.0', serialization: 'v1alpha2' });
    expect(codes(result)).toEqual(['PRODUCT107@BC-EMPTY']);
  });

  it('v1alpha2 without a specification version keeps 0.3.0 and reports it', async () => {
    const result = await run(
      ['--serialization-version', 'v1alpha2', 'validate', '--root', '.', '--format', 'json'],
      repo,
    );
    expect(result.code).toBe(0);
    expect(parse(result).contract).toEqual({ specification: '0.3.0', serialization: 'v1alpha2' });
    expect(codes(result)).toEqual(['PRODUCT105@BR-UNCONSUMED', 'PRODUCT107@BC-EMPTY']);
  });

  it('an explicit 0.3.0 selection keeps the released populations', async () => {
    const result = await run(
      ['--spec-version', '0.3.0', 'validate', '--root', '.', '--format', 'json'],
      repo,
    );
    expect(codes(result)).toEqual(['PRODUCT105@BR-UNCONSUMED', 'PRODUCT107@BC-EMPTY']);
  });

  it('selecting nothing reports the v0.2 pair', async () => {
    const result = await run(['validate', '--root', '.', '--format', 'json'], repo);
    expect(parse(result).contract).toEqual({ specification: '0.2.0', serialization: 'v1alpha1' });
  });

  it('change validate and citations verify report and apply the same pair', async () => {
    const change = await run(
      ['--spec-version', '0.5.0', 'change', 'validate', '--root', '.', '--format', 'json'],
      repo,
    );
    expect(change.code).toBe(0);
    expect(parse(change).contract).toEqual({ specification: '0.5.0', serialization: 'v1alpha2' });
    expect(codes(change)).toEqual(['PRODUCT107@BC-EMPTY']);

    const citations = await run(
      ['--spec-version', '0.5.0', 'citations', 'verify', '.', '--root', '.', '--format', 'json'],
      repo,
    );
    expect(citations.code).toBe(0);
    expect(parse(citations).contract).toEqual({
      specification: '0.5.0',
      serialization: 'v1alpha2',
    });
    expect(codes(citations)).toEqual(['PRODUCT107@BC-EMPTY']);
  });

  it('rejects a specification version inconsistent with an explicit serialization, exit 2', async () => {
    const result = await run(
      ['--spec-version', '0.5.0', '--serialization-version', 'v1alpha1', 'validate', '--root', '.'],
      repo,
    );
    expect(result.code).toBe(2);
    expect(result.out).toEqual([]);
    expect(result.err.join('\n')).toContain(
      'Specification 0.5.0 uses serialization v1alpha2, not v1alpha1',
    );
  });

  it('rejects an unknown specification version, exit 2', async () => {
    const result = await run(['--spec-version', '0.4.0', 'validate', '--root', '.'], repo);
    expect(result.code).toBe(2);
  });

  it('a configuration declaring another serialization is PRODUCT050, exit 2', async () => {
    const result = await run(
      ['--spec-version', '0.5.0', 'validate', '--root', '.', '--format', 'json'],
      configured,
    );
    expect(result.code).toBe(2);
    expect(parse(result).diagnostics.map((d) => d.code)).toEqual(['PRODUCT050']);
  });
});

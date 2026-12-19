import { describe, expect, it } from 'vitest';
import type { SpecVersion } from './contract.js';
import { compileGraph } from './graph.js';
import type { LoadedArtifact } from './model.js';
import { artifact } from './test-support.js';
import { validateModel } from './validate.js';

/**
 * RFC 0182 (spec 0.5.0): the PRODUCT103 and PRODUCT105-PRODUCT107 populations contain active
 * artifacts only, while sources outside a population still count. Each case mirrors the
 * frontmatter of the spec conformance fixture of the same name. The 0.3.0 column pins the
 * released populations, which a v1alpha2 repository keeps unless 0.5.0 is selected.
 */
const fr = (id: string, status: string, derivedFrom: string) =>
  artifact(id, 'functional-requirement', {
    status,
    'derived-from': [derivedFrom],
    verification: [{ scenario: 'An unresolved reference is reported.' }],
  });
const br = (id: string, status: string) => artifact(id, 'business-rule', { status });
const bc = (id: string, status: string) => artifact(id, 'bounded-context', { status });

interface Case {
  name: string;
  artifacts: LoadedArtifact[];
  /** `CODE@ARTIFACT` for every knowledge warning expected under 0.5.0. */
  v050: string[];
  /** The same under the released 0.3.0 populations. */
  v030: string[];
}

const cases: Case[] = [
  {
    name: 'knowledge-warning-103-active',
    artifacts: [br('BR-LINKED', 'active'), fr('FR-ORPHAN', 'active', 'BR-LINKED')],
    v050: ['PRODUCT103@FR-ORPHAN'],
    v030: ['PRODUCT103@FR-ORPHAN'],
  },
  {
    name: 'knowledge-warning-103-deprecated',
    artifacts: [br('BR-LINKED', 'active'), fr('FR-ORPHAN', 'deprecated', 'BR-LINKED')],
    v050: [],
    v030: ['PRODUCT103@FR-ORPHAN'],
  },
  {
    name: 'knowledge-warning-103-draft',
    artifacts: [br('BR-LINKED', 'draft'), fr('FR-ORPHAN', 'draft', 'BR-LINKED')],
    v050: [],
    v030: ['PRODUCT103@FR-ORPHAN'],
  },
  {
    name: 'knowledge-warning-105-draft',
    artifacts: [br('BR-UNCONSUMED', 'draft')],
    v050: [],
    v030: ['PRODUCT105@BR-UNCONSUMED'],
  },
  {
    name: 'knowledge-warning-106-draft',
    artifacts: [
      bc('BC-VALIDATION', 'active'),
      artifact('TERM-UNUSED', 'domain-term', { status: 'draft', 'defined-in': 'BC-VALIDATION' }),
    ],
    // The draft term's defined-in still gives the active context owned language.
    v050: [],
    v030: ['PRODUCT106@TERM-UNUSED'],
  },
  {
    name: 'knowledge-warning-107-active',
    artifacts: [bc('BC-EMPTY', 'active')],
    v050: ['PRODUCT107@BC-EMPTY'],
    v030: ['PRODUCT107@BC-EMPTY'],
  },
  {
    name: 'knowledge-warning-107-draft',
    artifacts: [bc('BC-EMPTY', 'draft')],
    v050: [],
    v030: ['PRODUCT107@BC-EMPTY'],
  },
  {
    name: 'knowledge-warning-107-retired',
    artifacts: [bc('BC-EMPTY', 'retired')],
    v050: [],
    v030: ['PRODUCT107@BC-EMPTY'],
  },
  {
    name: 'knowledge-warning-draft-source-counts',
    // The active rule's only consumer is a draft requirement: it still counts as a source.
    artifacts: [br('BR-ACCEPTED', 'active'), fr('FR-PROPOSED', 'draft', 'BR-ACCEPTED')],
    v050: [],
    v030: ['PRODUCT103@FR-PROPOSED'],
  },
];

function knowledgeWarnings(artifacts: LoadedArtifact[], spec?: SpecVersion): string[] {
  const graph = compileGraph(artifacts, 'v1alpha2', spec);
  return validateModel(artifacts, graph)
    .filter((d) => ['PRODUCT103', 'PRODUCT105', 'PRODUCT106', 'PRODUCT107'].includes(d.code))
    .map((d) => `${d.code}@${d.artifact}`);
}

describe('knowledge warning populations (RFC 0182)', () => {
  describe.each(cases)('$name', ({ artifacts, v050, v030 }) => {
    it('0.5.0 warns about active artifacts only', () => {
      expect(knowledgeWarnings(artifacts, '0.5.0')).toEqual(v050);
    });

    it('0.3.0 keeps the released populations', () => {
      expect(knowledgeWarnings(artifacts, '0.3.0')).toEqual(v030);
    });

    it('v1alpha2 without an explicit specification version applies 0.3.0', () => {
      expect(knowledgeWarnings(artifacts)).toEqual(v030);
    });
  });

  it('0.5.0 still excludes a retired source from consumption and usage', () => {
    // RFC 0182 narrows who receives the warnings, not which sources count: a retired author
    // never consumed a rule or used a term, under either version.
    const artifacts = [
      br('BR-RULE', 'active'),
      fr('FR-OLD', 'retired', 'BR-RULE'),
      bc('BC-CTX', 'active'),
      artifact('TERM-A', 'domain-term', { 'defined-in': 'BC-CTX' }),
      artifact('CON-OLD', 'constraint', { status: 'retired', 'uses-terms': ['TERM-A'] }),
    ];
    expect(knowledgeWarnings(artifacts, '0.5.0')).toEqual([
      'PRODUCT105@BR-RULE',
      'PRODUCT106@TERM-A',
    ]);
  });

  it('0.5.0 reaches an active requirement through a draft use case', () => {
    // Reachability runs over the whole graph: a non-active node on the path still connects.
    const artifacts = [
      artifact('ACT-A', 'actor', { 'actor-kind': 'human' }),
      artifact('UC-DRAFT', 'use-case', { status: 'draft', 'primary-actor': 'ACT-A' }),
      artifact('FR-LIVE', 'functional-requirement', {
        'derived-from': ['UC-DRAFT'],
        verification: [{ scenario: 'It works.' }],
      }),
    ];
    expect(knowledgeWarnings(artifacts, '0.5.0')).toEqual([]);
  });
});

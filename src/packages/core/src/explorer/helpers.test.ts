import { productArtifactTypesV2 } from '../artifact.js';
import {
  kindColors,
  kindColorsDark,
  kindIconPaths,
  kindLabels,
  kindOrder,
  kindTokens,
} from './theme.js';
import { describe, expect, it } from 'vitest';
import { explorerDataJson, metaPairs, shiftHeadings, sortedByKind, textLines } from './data.js';
import { kindAggregate } from './overview-fragments.js';
import { compileGraph } from '../graph.js';
import { artifact } from '../test-support.js';

// Direct tests for the server-side helpers of the Product Explorer, which are otherwise only
// exercised through the whole page (openspec change modularize-explorer-generator, task 1.3).

describe('sortedByKind', () => {
  it('groups by the canonical kind order, then unknown kinds alphabetically, members by ID', () => {
    const groups = sortedByKind([
      artifact('UC-B', 'use-case', {}),
      artifact('ZZ-X', 'zeta-kind' as never, {}),
      artifact('ACT-A', 'actor', {}),
      artifact('UC-A', 'use-case', {}),
      artifact('AA-X', 'alpha-kind' as never, {}),
    ]);
    expect([...groups.keys()]).toEqual(['actor', 'use-case', 'alpha-kind', 'zeta-kind']);
    expect(groups.get('use-case')!.map((a) => a.id)).toEqual(['UC-A', 'UC-B']);
  });

  it('leaves out artifacts that have no ID or no kind, and kinds with no members', () => {
    const groups = sortedByKind([
      artifact('ACT-A', 'actor', {}),
      artifact('ACT-B', 'actor', {}, { id: undefined }),
      artifact('UC-A', 'use-case', {}, { type: undefined }),
    ]);
    expect([...groups.keys()]).toEqual(['actor']);
    expect(groups.get('actor')!.map((a) => a.id)).toEqual(['ACT-A']);
  });
});

describe('metaPairs and textLines', () => {
  it('skips header fields, empty lists and null, and flattens nested values to text', () => {
    expect(
      metaPairs({
        id: 'X',
        type: 'actor',
        title: 'T',
        status: 'active',
        empty: [],
        none: null,
        list: ['a', 'b'],
        nested: [{ 'use-case': 'UC-A', note: 'n' }],
      }),
    ).toEqual([
      ['list', 'a, b'],
      ['nested', 'use-case: UC-A; note: n'],
    ]);
  });

  it('turns a value into lines: a string is one line, an array one per item, empty is none', () => {
    expect(textLines(undefined)).toEqual([]);
    expect(textLines('')).toEqual([]);
    expect(textLines('one')).toEqual(['one']);
    expect(textLines(['a', '', 'b'])).toEqual(['a', 'b']);
  });
});

describe('shiftHeadings', () => {
  it('moves headings down two levels and clamps at h6', () => {
    expect(shiftHeadings('<h1>a</h1><h2>b</h2><h5>c</h5>')).toBe('<h3>a</h3><h4>b</h4><h6>c</h6>');
  });

  it('shifts a heading that carries attributes, and keeps them', () => {
    expect(shiftHeadings('<h1 id="purpose">a</h1>')).toBe('<h3 id="purpose">a</h3>');
  });

  it('leaves alone tags that only start like a heading', () => {
    expect(shiftHeadings('<header><hr><h1>a</h1></header>')).toBe(
      '<header><hr><h3>a</h3></header>',
    );
  });
});

describe('kindAggregate', () => {
  it('counts relationships by source kind, relationship type and target kind, in key order', () => {
    const model = [
      artifact('ACT-A', 'actor', {}),
      artifact('UC-A', 'use-case', { 'primary-actor': 'ACT-A' }),
      artifact('UC-B', 'use-case', { 'primary-actor': 'ACT-A' }),
      artifact('FR-A', 'functional-requirement', { 'derived-from': ['UC-A'] }),
    ];
    const rows = kindAggregate(compileGraph(model));
    expect(rows).toEqual([
      { from: 'functional-requirement', relKind: 'derived-from', to: 'use-case', count: 1 },
      { from: 'use-case', relKind: 'primary-actor', to: 'actor', count: 2 },
    ]);
  });
});

describe('explorerDataJson', () => {
  it('escapes every < so the payload cannot close its script element', () => {
    const model = [
      artifact('ACT-A', 'actor', {}, { body: '## Purpose\n\n</script><script>alert(1)</script>' }),
    ];
    const json = explorerDataJson(compileGraph(model), sortedByKind(model));
    expect(json).not.toContain('<');
    expect(JSON.parse(json).artifacts[0].body).toContain('&lt;/script&gt;');
  });
});

describe('the kind theme', () => {
  it('names, colours and draws every artifact kind the specification defines', () => {
    for (const kind of productArtifactTypesV2) {
      expect(kindOrder).toContain(kind);
      for (const table of [kindLabels, kindTokens, kindColors, kindColorsDark, kindIconPaths]) {
        expect(table[kind], kind).toBeTruthy();
      }
    }
  });
});

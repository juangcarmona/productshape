import { describe, expect, it } from 'vitest';
import {
  checkSpecs,
  divideSpecDocument,
  listSpecs,
  parseSpecList,
  progressPath,
  relatedSpecs,
  renderSpecList,
  specAreas,
  specDigest,
  type LoadedSpec,
  type SpecLineReader,
  type SpecUnit,
} from './specs.js';

const digest = `sha256:${'a'.repeat(64)}`;
const unit = (name: string, extra: Partial<SpecUnit> = {}): SpecUnit => ({
  framework: 'openspec',
  name,
  path: `openspec/specs/${name}`,
  documents: [`openspec/specs/${name}/spec.md`],
  state: 'permanent',
  ...extra,
});
const loaded = (name: string, content: string, extra: Partial<SpecUnit> = {}): LoadedSpec => {
  const spec = unit(name, extra);
  return { unit: spec, contents: { [spec.documents[0]!]: content } };
};

describe('specDigest', () => {
  const plain = '# Lists\n\nA list has items.\n\nItems have an order.\n';

  it('ignores citations, scope declarations, drift markers, blank lines and line endings', () => {
    const marked = [
      '---',
      'pdac-scope: cited',
      '---',
      '# Lists',
      '<!-- pdac-scope: none reason="x" -->',
      'A list has items.',
      `<!-- pdac:cite id="FR-A" digest="${digest}" -->`,
      `{pdac:cite id="FR-B" digest="${digest}"}`,
      '<!-- pdac-drift ids="FR-A" summary="s" -->',
      'Items have an order.',
    ].join('\r\n');
    expect(specDigest(marked)).toBe(specDigest(plain));
  });

  it('ignores the canonical text that a citation embeds, and nothing after it', () => {
    const embed = (text: string) =>
      `Before.\n<!-- pdac:cite id="FR-A" digest="${digest}" -->\n${text}\n<!-- /pdac:cite -->\nAfter.\n`;
    expect(specDigest(embed('one'))).toBe(specDigest(embed('two')));
    expect(specDigest(embed('one'))).toBe(specDigest('Before.\nAfter.\n'));
  });

  it('does not lose the text between an inline citation and a later embedded one', () => {
    const between = (text: string) =>
      `<!-- pdac:cite id="FR-A" digest="${digest}" -->\n${text}\n<!-- pdac:cite id="FR-B" digest="${digest}" -->\nx\n<!-- /pdac:cite -->\n`;
    expect(specDigest(between('one'))).not.toBe(specDigest(between('two')));
  });

  it('changes with any other text, comments included', () => {
    expect(specDigest(`${plain}More.`)).not.toBe(specDigest(plain));
    expect(specDigest(`${plain}<!-- a rule -->`)).not.toBe(specDigest(plain));
  });
});

describe('divideSpecDocument', () => {
  const read: SpecLineReader = (line) => {
    if (line.startsWith('### ')) return { kind: 'requirement', title: line.slice(4) };
    if (line.startsWith('#### ')) return { kind: 'scenario', title: line.slice(5) };
    return line.startsWith('## ') ? { kind: 'text' } : undefined;
  };
  const spec = unit('lists');
  const divide = (content: string) => divideSpecDocument(spec, spec.documents[0]!, content, read);

  it('puts every line in exactly one part', () => {
    const content =
      '# Lists\nIntro\n### A\nrule\n#### One\ngiven\n```\n### not a heading\n```\n## Notes\nlast\n### B\nrule b';
    const parts = divide(content);
    expect(parts.map((part) => part.id)).toEqual(['T', 'R1', 'R1.S1', 'R2']);
    const lines = parts.flatMap((part) => part.text.split('\n')).sort();
    expect(lines).toEqual(content.split('\n').sort());
    expect(parts[0]!.text).toContain('last');
  });

  it('leaves out loose text that has only headings', () => {
    expect(divide('# Lists\n\n## Requirements\n\n### A\nrule').map((part) => part.id)).toEqual([
      'R1',
    ]);
  });

  it('divides a document without requirements by its sections', () => {
    expect(divide('# Design\nWhy\n## Storage\nx\n## Risks\ny').map((part) => part.title)).toEqual([
      'Text outside the requirements',
      'Storage',
      'Risks',
    ]);
  });
});

describe('checkSpecs', () => {
  const old = loaded('old', 'Text.');
  const list = listSpecs([old]);
  const kinds = (...args: Parameters<typeof checkSpecs>) =>
    checkSpecs(...args).map((problem) => `${problem.kind} ${problem.spec}`);

  it('passes with the listed specs and drafts of unfinished work', () => {
    const draft = loaded('changes/x', 'Draft.', { state: 'unfinished' });
    expect(checkSpecs([old, draft], list, list)).toEqual([]);
    expect(Object.keys(listSpecs([old, draft]))).toEqual(['openspec:old']);
  });

  it('names a new spec, finished work, changed text, a new document and a missing spec', () => {
    expect(kinds([old, loaded('new', 'x')], list)).toEqual(['new-spec openspec:new']);
    expect(kinds([old, loaded('changes/x', 'x', { state: 'finished' })], list)).toEqual([
      'finished-work openspec:changes/x',
    ]);
    expect(kinds([loaded('old', 'Text. More.')], list)).toEqual(['changed-text openspec:old']);
    const grown: LoadedSpec = {
      ...old,
      contents: { ...old.contents, 'openspec/specs/old/b.md': 'x' },
    };
    expect(kinds([grown], list)).toEqual(['changed-text openspec:old']);
    expect(kinds([], list)).toEqual(['gone openspec:old']);
  });

  it('keeps a listed spec frozen when its work is open again', () => {
    expect(kinds([loaded('old', 'Other.', { state: 'unfinished' })], list)).toEqual([
      'changed-text openspec:old',
    ]);
  });

  it('refuses a list that gained a spec or accepted a new text', () => {
    const both = [old, loaded('new', 'x')];
    expect(kinds(both, listSpecs(both), list)).toEqual(['list-grew openspec:new']);
    const edited = [loaded('old', 'Text. More.')];
    expect(kinds(edited, listSpecs(edited), list)).toEqual(['list-grew openspec:old']);
    expect(kinds([], {}, list)).toEqual([]);
  });
});

describe('records', () => {
  it('reads back the list it writes, sorted, and refuses another form', () => {
    const list = listSpecs([loaded('b', 'x'), loaded('a', 'y')]);
    const text = renderSpecList(list);
    expect(parseSpecList(text)).toEqual(list);
    expect(text.indexOf('openspec:a')).toBeLessThan(text.indexOf('openspec:b'));
    expect(parseSpecList(renderSpecList({}))).toEqual({});
    for (const bad of ['', 'specs: {}', text.replace(/sha256:\w+/, 'latest'), '{']) {
      expect(() => parseSpecList(bad)).toThrow(/specs\.yaml/);
    }
  });

  it('gives each spec its own progress file inside the retirement directory', () => {
    const paths = ['a/b', 'a__b', 'a%2Fb', '../../x', 'changes/x'].map((name) =>
      progressPath({ framework: 'openspec', name }),
    );
    expect(new Set(paths).size).toBe(paths.length);
    for (const path of paths) {
      expect(path.split('/').slice(0, 3)).toEqual(['.product', 'spec-retirement', 'openspec']);
      expect(path.split('/')).toHaveLength(4);
    }
  });
});

describe('areas and leads', () => {
  it('groups by a first word that three specs share, and ignores numbers', () => {
    const units = ['001-group-a', '002-group-b', 'group-c', 'login', 'lists'].map((name) =>
      unit(name),
    );
    expect([...specAreas(units)].map(([area, specs]) => [area, specs.length])).toEqual([
      ['group', 3],
      ['other', 2],
    ]);
  });

  it('shows specs with the same uncommon words, not the ones that share common ones', () => {
    const titles = new Map([
      ['a', ['leave group', 'the last administrator cannot leave the group']],
      ['b', ['group members', 'the last administrator is refused']],
      ['c', ['upload file', 'the user sees the progress']],
      ['d', ['download file', 'the user sees the document']],
      ['e', ['search', 'the user sees the results']],
    ]);
    expect(relatedSpecs('a', titles).map((lead) => lead.spec)).toEqual(['b']);
    expect(relatedSpecs('missing', titles)).toEqual([]);
  });
});

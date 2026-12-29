import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { buildExplorerHtml } from '../explorer.js';
import { compileGraph } from '../graph.js';
import { artifact } from '../test-support.js';

// FR-EXPLORER-STATUS and FR-EXPLORER-CONTEXT-MAP (CHG-EXPLORER-CONTEXT-AND-STATUS).

const as = (status: string, title?: string) => ({ status, ...(title ? { title } : {}) });

const product = [
  artifact('ACT-U', 'actor', { 'actor-kind': 'human' }),
  artifact('BC-SALES', 'bounded-context', {}, { title: 'Sales' }),
  artifact('BC-STOCK', 'bounded-context', {}, { title: 'Stock' }),
  artifact('BC-OLD', 'bounded-context', { status: 'deprecated' }, as('deprecated', 'Old')),
  artifact('UC-ORDER', 'use-case', {
    'primary-actor': 'ACT-U',
    'bounded-context': 'BC-SALES',
    'governed-by': ['BR-BOTH', 'BR-COUNT'],
    'uses-terms': ['TERM-SKU', 'TERM-FAX'],
  }),
  artifact(
    'UC-DRAFT',
    'use-case',
    {
      status: 'draft',
      'primary-actor': 'ACT-U',
      'bounded-context': 'BC-SALES',
      'uses-terms': ['TERM-SKU'],
    },
    as('draft'),
  ),
  artifact('TERM-SKU', 'domain-term', { 'defined-in': 'BC-STOCK' }),
  artifact(
    'TERM-FAX',
    'domain-term',
    { status: 'deprecated', 'defined-in': 'BC-OLD' },
    as('deprecated', 'Fax order'),
  ),
  artifact('BR-COUNT', 'business-rule', { 'applies-to': ['BC-STOCK'] }),
  // Names both contexts: counted in each, and no link between them.
  artifact('BR-BOTH', 'business-rule', { 'applies-to': ['BC-SALES', 'BC-STOCK'] }),
  // Names no context, though it derives from something that does.
  artifact('FR-CHECKOUT', 'functional-requirement', { 'derived-from': ['UC-ORDER'] }),
];

function open(hash = '', artifacts = product, phone = false) {
  const dom = new JSDOM(buildExplorerHtml(compileGraph(artifacts), artifacts, 'abc123'), {
    url: `https://explorer.invalid/explorer.html${hash}`,
    runScripts: 'dangerously',
    beforeParse(window) {
      window.matchMedia = ((query: string) => ({
        matches: phone && query.includes('40rem'),
        addEventListener: () => {},
      })) as unknown as typeof window.matchMedia;
    },
  });
  const { window } = dom;
  const doc = window.document;
  // jsdom reports a hash change on its own later; the page is told at once, as a browser would.
  const settle = () => window.dispatchEvent(new window.HashChangeEvent('hashchange'));
  return {
    window,
    doc,
    hash: () => window.location.hash,
    navigate: (to: string) => {
      window.location.hash = to;
      settle();
    },
    click: (target: Element | null) => {
      (target as HTMLElement).click();
      // jsdom follows a link later; the address the page gave it is followed now.
      const href = target!.getAttribute('href');
      if (href) window.location.hash = href;
      settle();
    },
    key: (key: string, target: EventTarget = doc.body) => {
      target.dispatchEvent(
        new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      );
      settle();
    },
    status: (name: string) => doc.querySelector<HTMLElement>(`[data-status="${name}"]`)!,
    ids: (selector: string, attribute = 'data-id') =>
      [...doc.querySelectorAll(selector)].map((n) => n.getAttribute(attribute)!).sort(),
    search: (query: string) => {
      const input = doc.getElementById('q-body') as HTMLInputElement;
      doc.getElementById('find-open')!.click();
      input.value = query;
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
      return doc.getElementById('q-body-status')!.textContent;
    },
  };
}

const withStatus = (...statuses: string[]) =>
  product
    .filter((a) => statuses.includes(a.status!))
    .map((a) => a.id!)
    .sort();

describe('the status filter', () => {
  it('shows active and draft at first, and states how many the rest are', () => {
    const page = open();
    expect(page.ids('#map-overview .mchip')).toEqual(withStatus('active', 'draft'));
    expect(page.status('active').getAttribute('aria-pressed')).toBe('true');
    expect(page.status('draft').getAttribute('aria-pressed')).toBe('true');
    expect(page.status('deprecated').getAttribute('aria-pressed')).toBe('false');
    expect(page.status('deprecated').textContent).toBe('deprecated2 hidden');
    expect(page.status('deprecated').getAttribute('aria-label')).toBe(
      'deprecated, 2 artifacts, hidden',
    );
    expect(page.doc.querySelector('[data-status="retired"]')).toBeNull();
    expect(page.doc.querySelector('.tile.k-domain-term .n')!.textContent).toBe('1');
  });

  it('applies one choice to every map, the list and search, in place', () => {
    const page = open();
    const before = page.window.history.length;
    page.click(page.status('active'));
    expect(page.hash()).toBe('#/?t=draft');
    expect(page.window.history.length).toBe(before);
    expect(page.ids('#map-overview .mchip')).toEqual(['UC-DRAFT']);
    page.click(page.doc.querySelector('nav.views a[data-view="columns"]'));
    expect(page.hash()).toBe('#/columns?t=draft');
    expect(page.ids('#map-columns .cbox')).toEqual(['UC-DRAFT']);
    page.click(page.doc.querySelector('nav.views a[data-view="artifacts"]'));
    expect(page.doc.getElementById('list-counts')!.textContent).toBe(`1 of ${product.length}`);
    expect(page.doc.querySelector('nav.views .pill')!.textContent).toBe('1');
    expect(page.search('order')).toMatch(/hidden by status$/);
  });

  it('keeps at least one status on', () => {
    const page = open('#/?t=draft');
    expect(page.status('draft').getAttribute('aria-disabled')).toBe('true');
    page.click(page.status('draft'));
    expect(page.hash()).toBe('#/?t=draft');
    expect(page.ids('#map-overview .mchip')).toEqual(['UC-DRAFT']);
  });

  it('drops the choice from the address when it is the default again', () => {
    const page = open('#/?t=active,draft,deprecated');
    expect(page.ids('#map-overview .mchip')).toEqual(product.map((a) => a.id!).sort());
    page.click(page.status('deprecated'));
    expect(page.hash()).toBe('#/');
  });

  it('leaves hidden neighbours out of the Focus view and says how many', () => {
    const page = open('#/focus/UC-ORDER');
    expect(page.ids('#map-focus .fbox')).not.toContain('TERM-FAX');
    expect(page.ids('#map-focus .dot')).not.toContain('BC-OLD');
    expect(page.doc.getElementById('focus-hidden')!.textContent).toBe(
      '1 neighbour hidden by status',
    );
    page.click(page.status('deprecated'));
    expect(page.ids('#map-focus .fbox')).toContain('TERM-FAX');
    expect(page.doc.getElementById('focus-hidden')!.textContent).toBe('');
  });

  it('never hides anything from the Reader', () => {
    const page = open('#/artifacts/UC-ORDER');
    expect(page.doc.getElementById('detail')!.textContent).toContain('TERM-FAX');
    page.navigate('#/artifacts/TERM-FAX');
    expect(page.doc.querySelector('#detail h3.artifact')!.textContent).toBe('Fax order');
    expect(page.status('deprecated').getAttribute('aria-pressed')).toBe('false');
  });

  it('says in search what the filter hides, also when nothing else matches', () => {
    const page = open();
    expect(page.search('fax order')).toBe(
      'Nothing matches “fax order” among the statuses shown · 1 hidden by status',
    );
    page.click(page.status('deprecated'));
    expect(page.search('fax order')).toBe('1 match');
  });

  it('reads the status an earlier address or an entry point names', () => {
    const page = open('#/artifacts?s=deprecated');
    expect(page.doc.getElementById('list-counts')!.textContent).toBe(`2 of ${product.length}`);
    expect(page.status('deprecated').getAttribute('aria-pressed')).toBe('true');
    expect(page.status('active').getAttribute('aria-pressed')).toBe('false');
    page.click(page.doc.querySelector('nav.views a[data-view="columns"]'));
    expect(page.hash()).toBe('#/columns?t=deprecated');
  });

  it('keeps the keyboard on the control that was used', () => {
    const page = open();
    page.status('deprecated').focus();
    page.click(page.status('deprecated'));
    expect(page.doc.activeElement).toBe(page.status('deprecated'));
  });

  it('is absent from a model with one status, whichever it is', () => {
    for (const status of ['active', 'deprecated']) {
      const page = open('', [
        artifact('ACT-A', 'actor', { 'actor-kind': 'human', status }, as(status)),
      ]);
      expect(page.doc.getElementById('status-filter')!.hidden).toBe(true);
      expect(page.ids('#map-overview .mchip')).toEqual(['ACT-A']);
    }
  });
});

describe('the context map', () => {
  const contexts = (page: ReturnType<typeof open>) => page.ids('.cmbox', 'data-ctx');
  const box = (page: ReturnType<typeof open>, id: string) =>
    page.doc.querySelector<HTMLElement>(`[data-ctx="${id}"]`)!;
  const counts = (page: ReturnType<typeof open>, id: string) =>
    [...box(page, id).querySelectorAll('.cmcount')].map((n) => n.getAttribute('title'));

  it('opens from its region in place of the Overview, and three ways lead back', () => {
    const page = open();
    const button = () => page.doc.querySelector('.tile.k-bounded-context .cmopen');
    expect(button()!.textContent).toBe('Context map');
    expect(button()!.querySelector('svg')).not.toBeNull();
    for (const back of [
      () => page.click(page.doc.querySelector('[data-cm-back]')),
      () => page.key('Escape'),
      () => page.navigate('#/'),
    ]) {
      page.click(button());
      expect(page.hash()).toBe('#/?v=c');
      expect(page.doc.getElementById('context-map')!.hidden).toBe(false);
      expect(page.doc.getElementById('view-overview')!.classList.contains('cmon')).toBe(true);
      expect(page.doc.title).toContain('Context map');
      back();
      expect(page.doc.getElementById('context-map')!.hidden).toBe(true);
      expect(page.doc.activeElement).toBe(button());
    }
  });

  it('counts what names each context, and nothing that names none', () => {
    const page = open('#/?v=c');
    expect(contexts(page)).toEqual(['BC-SALES', 'BC-STOCK']);
    expect(counts(page, 'BC-SALES')).toEqual(['Use Cases: 2', 'Business Rules: 1']);
    expect(counts(page, 'BC-STOCK')).toEqual(['Business Rules: 2', 'Domain Terms: 1']);
  });

  it('numbers a line with the relationships that link its contexts, and lists them', () => {
    const page = open('#/?v=c');
    const number = () => page.doc.querySelector('[data-link="BC-SALES|BC-STOCK"]')!;
    // UC-ORDER to TERM-SKU and BR-COUNT, UC-DRAFT to TERM-SKU. BR-BOTH names both, so it links none.
    expect(number().textContent).toBe('3');
    expect(page.doc.querySelectorAll('.cmlines path').length).toBe(1);
    const place = box(page, 'BC-SALES').style.cssText;
    page.click(number());
    expect(number().getAttribute('aria-expanded')).toBe('true');
    const rows = [...page.doc.querySelectorAll('.cmlist li')].map((li) => li.textContent);
    expect(rows.length).toBe(3);
    expect(rows.join()).not.toContain('BR-BOTH');
    expect(rows.join()).toContain('uses-terms →');
    expect(box(page, 'BC-SALES').style.cssText).toBe(place);
    // Escape closes the list first, then the map.
    page.key('Escape');
    expect(page.doc.querySelector('.cmlist')).toBeNull();
    expect(page.hash()).toBe('#/?v=c');
  });

  it('follows the status filter, and keeps its way in when no context is shown', () => {
    const page = open('#/?v=c');
    page.click(page.status('draft'));
    expect(counts(page, 'BC-SALES')).toEqual(['Use Cases: 1', 'Business Rules: 1']);
    expect(page.doc.querySelector('[data-link]')!.textContent).toBe('2');
    page.navigate('#/?v=c&t=draft');
    expect(page.doc.querySelector('.cmnone')!.textContent).toContain('No bounded context');
    page.key('Escape');
    expect(page.doc.querySelector('.tile.k-bounded-context .cmopen')).not.toBeNull();
  });

  it('selects on click, opens the panel on a second one and focuses on a double click', () => {
    const page = open('#/overview/ACT-U?v=c');
    expect(page.doc.querySelector('.cmbox[aria-current]')).toBeNull();
    page.click(box(page, 'BC-SALES'));
    expect(page.hash()).toBe('#/overview/BC-SALES?v=c');
    expect(box(page, 'BC-SALES').getAttribute('aria-current')).toBe('true');
    expect(page.doc.getElementById('mcard')!.hidden).toBe(false);
    page.click(box(page, 'BC-SALES'));
    expect(page.doc.getElementById('panel')!.hidden).toBe(false);
    box(page, 'BC-STOCK').dispatchEvent(new page.window.MouseEvent('dblclick', { bubbles: true }));
    page.window.dispatchEvent(new page.window.HashChangeEvent('hashchange'));
    expect(page.hash()).toMatch(/^#\/focus\/BC-STOCK/);
    expect(page.hash()).not.toContain('v=c');
  });

  it('keeps an artifact of another kind selected through the map and back', () => {
    const page = open('#/overview/ACT-U');
    page.click(page.doc.querySelector('.cmopen'));
    page.click(page.doc.querySelector('[data-cm-back]'));
    expect(page.hash()).toBe('#/overview/ACT-U');
  });

  it('lights a context with what it is joined to, without selecting it', () => {
    const page = open('#/?v=c');
    box(page, 'BC-SALES').dispatchEvent(new page.window.MouseEvent('mouseover', { bubbles: true }));
    expect(page.ids('.cmbox.lit', 'data-ctx')).toEqual(['BC-SALES', 'BC-STOCK']);
    expect(page.doc.querySelectorAll('.cmlines path.lit').length).toBe(1);
    expect(page.hash()).toBe('#/?v=c');
  });

  it('exists only on a model with two or more contexts', () => {
    const one = product.filter((a) => a.id === 'ACT-U' || a.id === 'BC-SALES');
    const page = open('#/?v=c', one);
    expect(page.doc.getElementById('context-map')!.hidden).toBe(true);
    expect(page.doc.querySelector('.cmopen')).toBeNull();
    expect(page.ids('#map-overview .mchip')).toEqual(['ACT-U', 'BC-SALES']);
  });

  it('stacks the contexts on a phone, with every list in place of its line', () => {
    const page = open('#/?v=c', product, true);
    expect(contexts(page)).toEqual(['BC-SALES', 'BC-STOCK']);
    expect(page.doc.querySelector('.cmlines')).toBeNull();
    expect(page.doc.querySelectorAll('.cmlist').length).toBe(1);
    expect(page.doc.querySelector('.cmlist .pill')!.textContent).toBe('3');
  });

  it('is drawn identically every time', () => {
    const drawn = () => open('#/?v=c').doc.getElementById('context-map')!.innerHTML;
    expect(drawn()).toBe(drawn());
  });
});

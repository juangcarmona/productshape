/**
 * The Product Explorer's theme: kind order, labels, colours and tokens in two appearances, status
 * colours, the CSS custom-property blocks and classes built from them, and the kind icons. Shared
 * with the generated evidence coverage page so both surfaces look and draw each kind identically.
 */

export const kindOrder = [
  'actor',
  'journey',
  'use-case',
  'business-rule',
  'domain-term',
  'domain-lifecycle',
  'bounded-context',
  'functional-requirement',
  'quality-requirement',
  'constraint',
  'structured-behaviour',
];

export const kindLabels: Record<string, string> = {
  actor: 'Actors',
  journey: 'Journeys',
  'use-case': 'Use Cases',
  'business-rule': 'Business Rules',
  'domain-term': 'Domain Terms',
  'domain-lifecycle': 'Domain Lifecycles',
  'bounded-context': 'Bounded Contexts',
  'functional-requirement': 'Functional Requirements',
  'quality-requirement': 'Quality Requirements',
  constraint: 'Constraints',
  'structured-behaviour': 'Structured Behaviours',
};

/**
 * Stable per-kind colours, one palette per appearance, spread around the hue circle so neighbouring
 * kinds stay apart. Every value meets WCAG 2.1 AA as text on its appearance's surfaces (verified in
 * the test suite), and colour is never the only carrier of kind: the text token and the kind icon
 * accompany it everywhere.
 */
export const kindColors: Record<string, string> = {
  actor: '#2359b5',
  journey: '#6941c6',
  'use-case': '#18794e',
  'business-rule': '#b54708',
  'domain-term': '#8a6100',
  'domain-lifecycle': '#8a2fb0',
  'bounded-context': '#0b7285',
  'functional-requirement': '#b0287a',
  'quality-requirement': '#56607a',
  constraint: '#b42318',
  'structured-behaviour': '#466c10',
};

export const kindColorsDark: Record<string, string> = {
  actor: '#80a9ff',
  journey: '#ab8ffa',
  'use-case': '#4fcb8c',
  'business-rule': '#f79c50',
  'domain-term': '#e3b544',
  'domain-lifecycle': '#dc8cf7',
  'bounded-context': '#43c4da',
  'functional-requirement': '#f27ec2',
  'quality-requirement': '#a9b2c5',
  constraint: '#f7776c',
  'structured-behaviour': '#a5d05a',
};

/** The non-colour signal for kind: the artifact family's identifier prefix, shown as text. */
export const kindTokens: Record<string, string> = {
  actor: 'ACT',
  journey: 'JRN',
  'use-case': 'UC',
  'business-rule': 'BR',
  'domain-term': 'TERM',
  'domain-lifecycle': 'LC',
  'bounded-context': 'BC',
  'functional-requirement': 'FR',
  'quality-requirement': 'QR',
  constraint: 'CON',
  'structured-behaviour': 'SB',
};

export const statusColors: Record<string, { fg: string; bg: string }> = {
  active: { fg: '#17512a', bg: '#e4efe6' },
  draft: { fg: '#6f5714', bg: '#f7efd6' },
  deprecated: { fg: '#8a4214', bg: '#fae4d6' },
  retired: { fg: '#4f5560', bg: '#eceff3' },
};

export const statusColorsDark: Record<string, { fg: string; bg: string }> = {
  active: { fg: '#86e0a6', bg: '#123020' },
  draft: { fg: '#f0cf6a', bg: '#382d0c' },
  deprecated: { fg: '#f6a672', bg: '#3b2210' },
  retired: { fg: '#b8c0cc', bg: '#252b34' },
};

/** Surface tokens. Kind and status tokens are appended from the tables above. */
export const lightTokens: Record<string, string> = {
  ink: '#12161d',
  text: '#1f2430',
  muted: '#4f5560',
  line: '#dfe3ea',
  'line-strong': '#bfc6d1',
  bg: '#ffffff',
  panel: '#f6f7f9',
  raise: '#ffffff',
  accent: '#1c4fa3',
  'accent-ink': '#ffffff',
  'accent-soft': '#e8eef8',
  mark: '#fff0b3',
  edge: '#47536b',
  'edge-soft': '#8a93a5',
  scrim: 'rgba(15, 18, 24, 0.32)',
  shadow: '0 12px 32px rgba(17, 24, 39, 0.16), 0 1px 3px rgba(17, 24, 39, 0.1)',
  'glow-near': '42%',
  'glow-far': '16%',
  'glow-line': '1.5px',
  dim: '0.28',
};

export const darkTokens: Record<string, string> = {
  ink: '#eef1f5',
  text: '#d4d9e1',
  muted: '#9aa3b2',
  line: '#262d37',
  'line-strong': '#3a4350',
  bg: '#0f1216',
  panel: '#141920',
  raise: '#1a2029',
  accent: '#7aa7ff',
  'accent-ink': '#0b1220',
  'accent-soft': '#1a2640',
  mark: '#5a4a12',
  edge: '#8e9ab0',
  'edge-soft': '#5b6576',
  scrim: 'rgba(0, 0, 0, 0.55)',
  shadow: '0 14px 36px rgba(0, 0, 0, 0.55), 0 1px 3px rgba(0, 0, 0, 0.45)',
  'glow-near': '72%',
  'glow-far': '40%',
  'glow-line': '3px',
  dim: '0.24',
};

function tokenBlock(
  surface: Record<string, string>,
  kinds: Record<string, string>,
  statuses: Record<string, { fg: string; bg: string }>,
): string {
  const lines = Object.entries(surface).map(([name, value]) => `  --${name}: ${value};`);
  for (const [kind, value] of Object.entries(kinds)) lines.push(`  --k-${kind}: ${value};`);
  for (const [status, pair] of Object.entries(statuses)) {
    lines.push(`  --st-${status}-fg: ${pair.fg};`, `  --st-${status}-bg: ${pair.bg};`);
  }
  return lines.join('\n');
}

export const lightBlock = tokenBlock(lightTokens, kindColors, statusColors);
export const darkBlock = tokenBlock(darkTokens, kindColorsDark, statusColorsDark);

export const kindClasses = kindOrder.map((k) => `.k-${k} { --kc: var(--k-${k}); }`).join('\n');
export const statusClasses = Object.keys(statusColors)
  .map((s) => `.badge.st-${s} { color: var(--st-${s}-fg); background: var(--st-${s}-bg); }`)
  .join('\n');

/**
 * The kind icons, drawn on a 16px grid. Shared with the generated evidence coverage page so the
 * two surfaces draw each kind identically.
 */
export const kindIconPaths: Record<string, string> = {
  actor:
    '<circle cx="8" cy="5" r="2.7"/><path d="M2.8 14c.5-3.1 2.6-4.7 5.2-4.7s4.7 1.6 5.2 4.7"/>',
  journey:
    '<circle cx="3" cy="12.8" r="1.5"/><path d="M4.5 12.8h3.2a2.3 2.3 0 0 0 0-4.6H6.3a2.3 2.3 0 0 1 0-4.6h4.2"/><path d="M11.5 1.8v4.4M11.5 2h3l-.9 1.2.9 1.2h-3"/>',
  'use-case':
    '<ellipse cx="8" cy="8" rx="6.3" ry="4.4"/><path d="M6.9 6.2v3.6L9.9 8z" fill="currentColor" stroke-width="1"/>',
  'business-rule':
    '<path d="M8 2.2v11.3M5 13.5h6M3.2 4.6h9.6M8 2.8l-4.8 1.8M8 2.8l4.8 1.8"/><path d="M3.2 4.8L1.5 9a1.8 1.8 0 0 0 3.4 0z"/><path d="M12.8 4.8L11.1 9a1.8 1.8 0 0 0 3.4 0z"/>',
  'domain-term':
    '<path d="M2 3.4h4.2A1.8 1.8 0 0 1 8 5.2v8.3a1.6 1.6 0 0 0-1.6-1.4H2z"/><path d="M14 3.4H9.8A1.8 1.8 0 0 0 8 5.2v8.3a1.6 1.6 0 0 1 1.6-1.4H14z"/>',
  'domain-lifecycle':
    '<circle cx="3.2" cy="8" r="1.8"/><circle cx="12.8" cy="8" r="1.8"/><path d="M4 4.2C5.8 2 10 2 11.8 4M12.2 1.6v2.7H9.5M12 11.8c-1.8 2.2-6 2.2-7.8.2M3.8 14.4v-2.7h2.7"/>',
  'bounded-context':
    '<rect x="1.8" y="1.8" width="12.4" height="12.4" rx="2" stroke-dasharray="2.4 1.9"/><circle cx="8" cy="8" r="2"/>',
  'functional-requirement':
    '<path d="M2 4.4l1.3 1.3L5.6 3.3M2 10.4l1.3 1.3 2.3-2.4M8 4.6h6M8 10.6h6"/>',
  'quality-requirement':
    '<path d="M2.2 11.8a5.8 5.8 0 1 1 11.6 0"/><path d="M8 11.8l3-3.4"/><circle cx="8" cy="11.8" r="1" fill="currentColor"/><path d="M4.2 7.6l.8.6M8 5.4v1M11.8 7.6l-.8.6"/>',
  constraint:
    '<rect x="3" y="7" width="10" height="7.2" rx="1.3"/><path d="M5.3 7V5.1a2.7 2.7 0 0 1 5.4 0V7M8 9.8v1.6"/>',
  'structured-behaviour':
    '<rect x="1.6" y="1.8" width="5" height="3.8" rx=".7"/><rect x="9.4" y="10.4" width="5" height="3.8" rx=".7"/><path d="M4.1 5.6v4.6a2 2 0 0 0 2 2h3.3M8 10.6l1.5 1.6L8 13.8"/>',
};

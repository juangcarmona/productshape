import { kindIconPaths, kindOrder } from '../theme.js';
import { core } from './core.js';
import { status } from './status.js';
import { routing } from './routing.js';
import { presentation } from './presentation.js';
import { catalog } from './catalog.js';
import { reader } from './reader.js';
import { maps } from './maps.js';
import { cards } from './cards.js';
import { lifecycle } from './lifecycle.js';
import { overviewMap } from './overview-map.js';
import { focus } from './focus.js';
import { columns } from './columns.js';
import { contextMap } from './context-map.js';
import { mapEvents } from './map-events.js';
import { search } from './search.js';
import { overviewEntryPoints } from './overview-entry-points.js';
import { init } from './init.js';

/**
 * The application block. Static string, so the file stays byte-identical for identical content.
 * One router owns every state transition; views render from the inert data on demand; nothing is
 * persisted anywhere but the address; text is written with textContent and only the Markdown the
 * generator already escaped is assigned as HTML.
 *
 * The parts run as one script inside one function scope, in this order. Order is a hard dependency:
 * every part reads variables and functions the parts before it declare. Each part's literal starts
 * with a newline after its backtick, which is dropped when the parts are joined, so the joined
 * script is exactly the single literal it was split from.
 */
const parts = [
  core,
  status,
  routing,
  presentation,
  catalog,
  reader,
  maps,
  cards,
  lifecycle,
  overviewMap,
  focus,
  columns,
  contextMap,
  mapEvents,
  search,
  overviewEntryPoints,
  init,
];

// Spliced into the client script after its literal, because the script literal must hold no
// template placeholder (tests/conformance/source-hygiene.test.ts).
const kindIconLines = kindOrder
  .map((k) => `    ${k.includes('-') ? `'${k}'` : k}: '${kindIconPaths[k]}',`)
  .join('\n');

export const clientScript = parts
  .map((part) => part.slice(1))
  .join('')
  .replace('    /*KIND_ICONS*/', kindIconLines)
  .trim();

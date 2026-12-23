import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { evidenceOutput, impactOutput } from '../src/public-site/example-output.mjs';
import { applyRuleChange, copyExample } from '../src/scripts/example-explorer.mjs';

const repoRoot = process.cwd();
const validator = join(repoRoot, 'src/scripts/validate-public-site.mjs');
const legacyBuilder = join(repoRoot, 'src/scripts/build-legacy-public-content.mjs');

// The public build generates the example Product Explorer with a ProductShape CLI. Tests name the
// workspace CLI built by `pnpm build` instead of letting the builder rebuild it, which would
// replace dist/ under other test files that read it concurrently.
const cli = join(repoRoot, 'src/packages/cli/dist/bin.js');

async function build(args: string[], root = repoRoot, env: NodeJS.ProcessEnv = process.env) {
  return spawnSync(process.execPath, [join(root, 'src/scripts/build-public-site.mjs'), ...args], {
    cwd: root,
    env: { PRODUCTSHAPE_CLI: cli, ...env },
    encoding: 'utf8',
  });
}

// What an isolated public build needs from the repository: no architecture, no self-model.
const publicBuildInputs = [
  'src/scripts/build-public-site.mjs',
  'src/scripts/build-legacy-public-content.mjs',
  'src/scripts/example-explorer.mjs',
  'src/public-site',
  'docs/adoption',
  'src/packages/cli/package.json',
  'examples/shop',
];

describe('what the home page says about the example shop', () => {
  const squeeze = (text: string) => text.replace(/[\s,]+/gu, ' ').trim();
  const prodshape = (example: string, ...args: string[]) => {
    const result = spawnSync(process.execPath, [cli, '--spec-version', '0.5.0', ...args], {
      cwd: example,
      encoding: 'utf8',
    });
    expect(result.status, result.stderr).toBe(0);
    return result.stdout;
  };

  it('quotes figures and CLI output that a real run produces', async () => {
    const shop = await copyExample(repoRoot);
    const changed = await copyExample(repoRoot);
    try {
      await applyRuleChange(changed);
      for (const example of [shop, changed]) {
        const recorded = spawnSync(process.execPath, ['tests/record-evidence.mjs'], {
          cwd: example,
          encoding: 'utf8',
        });
        expect(recorded.stdout, recorded.stderr).toContain('Recorded 10 results, 0 failed');
      }

      const states = prodshape(shop, 'evidence', 'coverage');
      const passing = states.match(/^ {2}\S+\tPassing\t/gmu) ?? [];
      const missing = states.match(/^ {2}\S+\tNo evidence\t/gmu) ?? [];
      const coverage = prodshape(
        shop,
        ...['citations', 'coverage', '--code', 'src', '--tests', 'tests'],
      );
      const count = (pattern: RegExp) =>
        [...coverage.matchAll(pattern)].reduce((total, match) => total + Number(match[1]), 0);
      const cited = count(/(\d+) cited in code or tests/gu);
      const notCited = count(/(\d+) not cited/gu);
      for (const [locale, of] of [
        ['en', 'of'],
        ['es', 'de'],
      ]) {
        const { home } = JSON.parse(
          await readFile(join(repoRoot, `src/public-site/content/${locale}.json`), 'utf8'),
        );
        expect(home.resultsText).toContain(
          `${passing.length} ${of} ${passing.length + missing.length} `,
        );
        expect(home.citationsText).toContain(`${cited} ${of} ${cited + notCited} `);
        expect(home.citationsText).toContain(`${notCited} `);
      }

      const real = {
        [impactOutput]: prodshape(changed, 'impact', 'BR-REFUND-001', '--consumers'),
        [evidenceOutput]: prodshape(changed, 'evidence', 'coverage'),
      };
      for (const [quoted, output] of Object.entries(real)) {
        const lines = output.split('\n').filter((line) => !line.includes('Leads to review'));
        // Coverage groups are not adjacent in the real output, so compare one artifact at a time.
        for (const part of quoted.split('…')[1].split(/\n(?=SB-)/u)) {
          if (part.trim()) expect(squeeze(lines.join('\n'))).toContain(squeeze(part));
        }
      }
    } finally {
      await rm(shop, { recursive: true, force: true });
      await rm(changed, { recursive: true, force: true });
    }
  });
});

describe('static site publication profiles', () => {
  it('keeps representative page HTML byte-identical through the Astro shell', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'productshape-astro-parity-'));
    const legacy = join(directory, 'legacy');
    const astro = join(directory, 'astro');
    try {
      const legacyResult = spawnSync(
        process.execPath,
        [
          legacyBuilder,
          '--profile',
          'public',
          '--out',
          legacy,
          '--base-path',
          '/',
          '--site-origin',
          'https://productshape.dev',
        ],
        { cwd: repoRoot, env: { ...process.env, PRODUCTSHAPE_CLI: cli }, encoding: 'utf8' },
      );
      expect(legacyResult.status, legacyResult.stderr).toBe(0);
      const astroResult = await build([
        '--profile',
        'public',
        '--out',
        astro,
        '--base-path',
        '/',
        '--site-origin',
        'https://productshape.dev',
      ]);
      expect(astroResult.status, astroResult.stderr).toBe(0);
      for (const file of [
        'index.html',
        'en/index.html',
        'en/product/index.html',
        'es/index.html',
        '404.html',
      ]) {
        expect(await readFile(join(astro, file), 'utf8'), file).toBe(
          await readFile(join(legacy, file), 'utf8'),
        );
      }
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('adds a locale through configuration and falls back to English copy', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'productshape-locale-extension-'));
    try {
      for (const path of publicBuildInputs) {
        await mkdir(join(directory, path, '..'), { recursive: true });
        await cp(join(repoRoot, path), join(directory, path), { recursive: true });
      }
      await writeFile(
        join(directory, 'src/public-site/site.config.mjs'),
        `export const defaultLocale = 'en';\nexport const locales = {\n  en: { content: 'en.json', label: 'EN', language: 'en' },\n  es: { content: 'es.json', fallback: 'en', label: 'ES', language: 'es' },\n  fr: { content: 'fr.json', fallback: 'en', label: 'FR', language: 'fr' },\n};\n`,
      );
      await writeFile(
        join(directory, 'src/public-site/content/fr.json'),
        JSON.stringify({ languageName: 'Français', nav: { product: 'Produit' } }),
      );
      const output = join(directory, 'output');
      const result = await build(['--profile', 'public', '--out', output], directory);
      expect(result.status, result.stderr).toBe(0);
      const frenchHome = await readFile(join(output, 'fr/index.html'), 'utf8');
      const metadata = JSON.parse(await readFile(join(output, 'publication.json'), 'utf8'));
      expect(metadata.locales).toEqual(['en', 'es', 'fr']);
      expect(frenchHome).toContain('<html lang="fr">');
      expect(frenchHome).toContain('Produit');
      expect(frenchHome).toContain('Change a product rule. See what is out of date.');
      expect(frenchHome).toContain('href="/fr/product/"');
      expect(frenchHome).toContain('>FR</a>');
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('builds the public root-domain site without engineering routes', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'productshape-public-site-'));
    const output = join(directory, 'public');
    try {
      const result = await build([
        '--profile',
        'public',
        '--out',
        output,
        '--base-path',
        '/',
        '--site-origin',
        'https://productshape.dev',
      ]);
      expect(result.status, result.stderr).toBe(0);

      const [
        index,
        spanish,
        workflow,
        sitemap,
        robots,
        firstDiagram,
        secondDiagram,
        mermaidPage,
        archifyPage,
      ] = await Promise.all([
        readFile(join(output, 'index.html'), 'utf8'),
        readFile(join(output, 'es/index.html'), 'utf8'),
        readFile(join(output, 'en/how-it-works/index.html'), 'utf8'),
        readFile(join(output, 'sitemap.xml'), 'utf8'),
        readFile(join(output, 'robots.txt'), 'utf8'),
        readFile(join(output, 'assets/diagrams/productshape-publication-workflow.html'), 'utf8'),
        readFile(join(output, 'assets/diagrams/productshape-publication-boundaries.html'), 'utf8'),
        readFile(join(output, 'diagrams/mermaid/index.html'), 'utf8'),
        readFile(join(output, 'diagrams/archify/index.html'), 'utf8'),
      ]);
      expect(index).toContain('https://juangcarmona.github.io/productshape/en/model/explorer.html');
      expect(index).toContain('https://juangcarmona.github.io/productshape/en/');
      expect(spanish).toContain(
        'https://juangcarmona.github.io/productshape/en/model/explorer.html',
      );
      expect(workflow).toContain('productshape-publication-workflow.html');
      expect(workflow).toContain('productshape-publication-boundaries.html');
      expect(firstDiagram).toContain('From product decisions to ProductShape publications');
      expect(secondDiagram).toContain('ProductShape products, method and publications');
      expect(mermaidPage).toContain('data-renderer="mermaid"');
      expect(mermaidPage).toContain('class="language-mermaid"');
      expect(mermaidPage).toContain('src/public-site/diagrams/productshape-publication.md');
      expect(archifyPage).toContain('data-renderer="archify"');
      expect(archifyPage).toContain('245de1fd5d10faaeb2b30f401853fcb805eca00b');
      expect(sitemap).toContain('https://productshape.dev/en/');
      expect(sitemap).toContain('https://productshape.dev/en/explore/');
      expect(index).toContain('href="/en/explore/"');
      expect(spanish).toContain('href="/en/explore/"');
      const example = await readFile(join(output, 'en/explore/index.html'), 'utf8');
      expect(example).toContain('<title>Example shop’s Product Explorer</title>');
      expect(example).toContain('BR-REFUND-001');
      expect(example).toContain('href="https://productshape.dev/"');
      expect(example).toContain('id="explorer-evidence"');
      expect(example).toContain('id="explorer-citations"');
      const changed = await readFile(join(output, 'en/explore/after-change/index.html'), 'utf8');
      expect(changed).toContain('<title>Changed example shop’s Product Explorer</title>');
      expect(changed).toContain('within 14 days');
      expect(example).toContain('within 30 days');
      expect(sitemap).toContain('https://productshape.dev/en/explore/after-change/');
      expect(index).toContain('href="/en/explore/after-change/#/focus/BR-REFUND-001?o=c"');
      const start = await readFile(join(output, 'en/get-started/index.html'), 'utf8');
      // Cloudflare rewrites `@prodshape/cli@<version>` as an email address outside these comments.
      expect(start.indexOf('<!--email_off-->')).toBeLessThan(start.indexOf('@prodshape/cli@'));
      expect(start.lastIndexOf('@prodshape/cli@')).toBeLessThan(start.indexOf('<!--/email_off-->'));
      expect(sitemap).not.toContain('/engineering/');
      expect(sitemap).not.toContain('/model/');
      expect(robots).toContain('Sitemap: https://productshape.dev/sitemap.xml');
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('builds an independent engineering portal with identified optional reports', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'productshape-engineering-site-'));
    const output = join(directory, 'portal');
    const explorer = join(directory, 'explorer.html');
    const report = join(directory, 'journey.html');
    const manifest = join(directory, 'manifest.json');
    try {
      await writeFile(explorer, '<!doctype html><title>Explorer fixture</title>');
      await writeFile(report, '<!doctype html><title>Journey fixture</title>');
      await writeFile(
        manifest,
        JSON.stringify({
          schemaVersion: 3,
          productExplorer: { sourceRevision: 'prod1234' },
          architectureSnapshot: { sourceRevision: 'arch5678' },
          e2eReports: [
            {
              title: 'Public journey',
              path: 'journey.html',
              sourceRevision: 'abc1234',
              runId: 'run-42',
              result: 'passed',
            },
          ],
        }),
      );
      const result = await build([
        '--profile',
        'engineering',
        '--out',
        output,
        '--base-path',
        '/productshape/',
        '--site-origin',
        'https://juangcarmona.github.io',
        '--explorer-source',
        explorer,
        '--engineering-manifest',
        manifest,
      ]);
      expect(result.status, result.stderr).toBe(0);

      const [
        portal,
        productExplorer,
        sitemap,
        journey,
        architecturePage,
        mermaidPage,
        archifyPage,
      ] = await Promise.all([
        readFile(join(output, 'index.html'), 'utf8'),
        readFile(join(output, 'en/model/explorer.html'), 'utf8'),
        readFile(join(output, 'sitemap.xml'), 'utf8'),
        readFile(join(output, 'reports/journey.html'), 'utf8'),
        readFile(join(output, 'en/engineering/01-introduction-and-goals/index.html'), 'utf8'),
        readFile(join(output, 'diagrams/mermaid/index.html'), 'utf8'),
        readFile(join(output, 'diagrams/archify/index.html'), 'utf8'),
      ]);
      expect(productExplorer).toContain('Explorer fixture');
      expect(portal).toContain('abc1234');
      expect(portal).toContain('prod1234');
      expect(portal).toContain('arch5678');
      expect(portal).toContain('run-42');
      expect(portal).toContain('passed');
      expect(portal).toContain('/productshape/reports/journey.html');
      expect(portal).toContain('Architecture Snapshot');
      expect(architecturePage).toContain('href="https://productshape.dev/"');
      expect(mermaidPage).toContain('data-renderer="mermaid"');
      expect(mermaidPage).toContain('src/public-site/diagrams/productshape-publication.md');
      expect(archifyPage).toContain('data-renderer="archify"');
      expect(archifyPage).toContain('productshape-publication-boundaries.html');
      for (const html of [portal, architecturePage]) {
        const document = new JSDOM(html).window.document;
        const navigation = document.querySelector('#primary-navigation');
        expect(navigation?.textContent).toContain('Product Explorer');
        expect(navigation?.textContent).toContain('Architecture Snapshot');
        expect(navigation?.textContent).toContain('Public site');
        expect(navigation?.textContent).not.toContain('Get started');
        expect(document.querySelectorAll('[data-appearance-choice]')).toHaveLength(3);
        expect(document.querySelector('.mobile-menu-toggle')?.getAttribute('aria-controls')).toBe(
          'primary-navigation',
        );
      }
      expect(productExplorer).toBe(await readFile(explorer, 'utf8'));
      expect(journey).toContain('Journey fixture');
      expect(sitemap).toContain(
        'https://juangcarmona.github.io/productshape/en/model/explorer.html',
      );
      expect(sitemap).not.toContain('productshape.dev');
      await expect(readFile(join(output, 'en/product/index.html'))).rejects.toThrow();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('rejects report paths that could escape the manifest directory', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'productshape-invalid-manifest-'));
    try {
      const manifest = join(directory, 'manifest.json');
      const explorer = join(directory, 'explorer.html');
      await writeFile(explorer, '<!doctype html><title>Explorer fixture</title>');
      await writeFile(
        manifest,
        JSON.stringify({
          schemaVersion: 3,
          productExplorer: { sourceRevision: 'abc1234' },
          architectureSnapshot: { sourceRevision: 'abc1234' },
          e2eReports: [
            {
              title: 'Unsafe report',
              path: '../outside.html',
              sourceRevision: 'abc1234',
              runId: 'run-42',
              result: 'passed',
            },
          ],
        }),
      );
      const result = await build([
        '--profile',
        'engineering',
        '--out',
        join(directory, 'portal'),
        '--engineering-manifest',
        manifest,
        '--explorer-source',
        explorer,
      ]);
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain('Invalid E2E report entry');
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('builds without an optional engineering manifest or E2E reports', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'productshape-no-engineering-manifest-'));
    try {
      const explorer = join(directory, 'explorer.html');
      const output = join(directory, 'portal');
      await writeFile(explorer, '<!doctype html><title>Explorer fixture</title>');
      const result = await build([
        '--profile',
        'engineering',
        '--out',
        output,
        '--explorer-source',
        explorer,
        '--engineering-manifest',
        join(directory, 'missing-manifest.json'),
      ]);
      expect(result.status, result.stderr).toBe(0);
      const portal = await readFile(join(output, 'index.html'), 'utf8');
      expect(portal).toContain('No E2E journey report has been published yet.');
      expect(portal).not.toContain('E2E journey report · passed');
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it.each(['/', '/review/'])('validates both complete profiles at base %s', async (basePath) => {
    const directory = await mkdtemp(join(tmpdir(), 'productshape-profile-validation-'));
    try {
      const explorer = join(directory, 'explorer.html');
      await writeFile(explorer, '<!doctype html><title>Standalone explorer</title>');
      for (const profile of ['public', 'engineering']) {
        const output = join(directory, profile);
        const origin =
          profile === 'public' ? 'https://productshape.dev' : 'https://juangcarmona.github.io';
        const args = [
          '--profile',
          profile,
          '--out',
          output,
          '--base-path',
          basePath,
          '--site-origin',
          origin,
          '--explorer-source',
          explorer,
        ];
        const result = await build(args, repoRoot, { ...process.env, GITHUB_SHA: 'a'.repeat(40) });
        expect(result.status, result.stderr).toBe(0);
        const validation = spawnSync(
          process.execPath,
          [
            validator,
            '--dir',
            output,
            '--profile',
            profile,
            '--base-path',
            basePath,
            '--site-origin',
            origin,
          ],
          { encoding: 'utf8' },
        );
        expect(validation.status, validation.stderr).toBe(0);
        expect(validation.stdout).toContain(`Validated ${profile}`);
        const metadata = JSON.parse(await readFile(join(output, 'publication.json'), 'utf8'));
        expect(metadata.sourceRevision).toBe('a'.repeat(40));
        expect(typeof metadata.dirty).toBe('boolean');
        if (profile === 'engineering') {
          expect(await readFile(join(output, 'en/model/explorer.html'), 'utf8')).toBe(
            await readFile(explorer, 'utf8'),
          );
          const architecture = new JSDOM(
            await readFile(join(output, 'en/engineering/index.html'), 'utf8'),
          ).window.document;
          expect(architecture.querySelectorAll('.engineering-card')).toHaveLength(12);
          expect(architecture.querySelector('[aria-current="page"]')?.textContent).toContain(
            'Architecture',
          );
        } else {
          expect(await readFile(join(output, '404.html'), 'utf8')).toContain(
            'That page is not here.',
          );
        }
      }
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('builds public output without architecture or generated engineering inputs', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'productshape-public-independent-'));
    try {
      for (const path of publicBuildInputs) {
        await mkdir(join(directory, path, '..'), { recursive: true });
        await cp(join(repoRoot, path), join(directory, path), { recursive: true });
      }
      const output = join(directory, 'output');
      const result = await build(['--profile', 'public', '--out', output], directory, {
        ...process.env,
        GITHUB_SHA: '',
      });
      expect(result.status, result.stderr).toBe(0);
      await expect(
        readFile(join(directory, 'docs/architecture/01-introduction-and-goals.md')),
      ).rejects.toThrow();
      await expect(readFile(join(directory, 'docs/product/model/index.md'))).rejects.toThrow();
      expect(await readFile(join(output, 'en/explore/index.html'), 'utf8')).toContain(
        'Example shop’s Product Explorer',
      );
      const metadata = JSON.parse(await readFile(join(output, 'publication.json'), 'utf8'));
      expect(metadata.sourceRevision).toBeNull();
      expect(metadata.dirty).toBe(true);
      const validation = spawnSync(
        process.execPath,
        [
          validator,
          '--dir',
          output,
          '--profile',
          'public',
          '--base-path',
          '/',
          '--site-origin',
          'https://productshape.dev',
        ],
        { encoding: 'utf8' },
      );
      expect(validation.status, validation.stderr).toBe(0);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('rejects broken, leaked and mislabeled public artifacts before upload', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'productshape-invalid-public-'));
    const output = join(directory, 'output');
    try {
      const result = await build(['--profile', 'public', '--out', output]);
      expect(result.status, result.stderr).toBe(0);
      const runValidation = () =>
        spawnSync(
          process.execPath,
          [
            validator,
            '--dir',
            output,
            '--profile',
            'public',
            '--base-path',
            '/',
            '--site-origin',
            'https://productshape.dev',
          ],
          { encoding: 'utf8' },
        );
      const cases = [
        { path: '404.html', expected: 'Missing output: 404.html' },
        { path: 'assets/site.css', expected: 'Missing output: assets/site.css' },
        { path: 'assets/productshape-icon.svg', expected: 'missing local target' },
      ];
      for (const item of cases) {
        const content = await readFile(join(output, item.path));
        await rm(join(output, item.path));
        const validation = runValidation();
        expect(validation.status).not.toBe(0);
        expect(validation.stderr).toContain(item.expected);
        await writeFile(join(output, item.path), content);
      }
      const indexPath = join(output, 'en/index.html');
      const index = await readFile(indexPath, 'utf8');
      await writeFile(
        indexPath,
        index.replace(
          /<link rel="canonical" href="[^"]+">/u,
          '<link rel="canonical" href="https://incorrect.example/">',
        ),
      );
      expect(runValidation().stderr).toContain('canonical URL must be');
      await writeFile(indexPath, index);
      const sitemapPath = join(output, 'sitemap.xml');
      const sitemap = await readFile(sitemapPath, 'utf8');
      for (const invalid of [
        '<urlset></urlset>',
        sitemap.replace(/<url><loc>.*?<\/loc><\/url>/u, ''),
        sitemap.replace('https://productshape.dev/en/', 'https://incorrect.example/en/'),
      ]) {
        await writeFile(sitemapPath, invalid);
        expect(runValidation().stderr).toContain('complete publication route set');
      }
      await writeFile(sitemapPath, sitemap);
      const metadataPath = join(output, 'publication.json');
      const metadata = await readFile(metadataPath, 'utf8');
      await writeFile(
        metadataPath,
        metadata.replace('https://productshape.dev', 'https://wrong.example'),
      );
      expect(runValidation().stderr).toContain('Invalid publication metadata');
      await writeFile(metadataPath, metadata);
      await mkdir(join(output, 'en/engineering'), { recursive: true });
      await writeFile(
        join(output, 'en/engineering/index.html'),
        '<title>Leaked architecture</title>',
      );
      expect(runValidation().stderr).toContain('Engineering route leaked');
      await rm(join(output, 'en/engineering'), { recursive: true, force: true });
      const examplePath = join(output, 'en/explore/index.html');
      const example = await readFile(examplePath, 'utf8');
      await writeFile(
        examplePath,
        example.replace('</head>', '<script src="https://cdn.example/x.js"></script></head>'),
      );
      expect(runValidation().stderr).toContain('loads an external resource');
      await rm(examplePath);
      expect(runValidation().stderr).toContain('Missing output: en/explore/index.html');
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});

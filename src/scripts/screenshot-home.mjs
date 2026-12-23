#!/usr/bin/env node

// Captures the Product Explorer pictures of the public home page from a built public site:
//
//   pnpm run build:public-site && pnpm run shots:home
//
// They are committed because the Cloudflare build has no browser. Take them again when the
// Explorer's look or the example shop changes.
import { mkdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const page = join(root, 'dist/public-site/en/explore/after-change/index.html');
const output = join(root, 'src/public-site/assets/home');
const overlays = { results: 'c', citations: 'u' };

await mkdir(output, { recursive: true });
const browser = await puppeteer.launch({
  ...(process.env.PUPPETEER_EXECUTABLE_PATH
    ? { executablePath: process.env.PUPPETEER_EXECUTABLE_PATH }
    : {}),
  args: ['--no-sandbox'],
});
try {
  for (const theme of ['light', 'dark']) {
    for (const [name, overlay] of Object.entries(overlays)) {
      const tab = await browser.newPage();
      await tab.setViewport({ width: 1200, height: 768, deviceScaleFactor: 1.5 });
      await tab.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: theme }]);
      await tab.goto(`${pathToFileURL(page)}#/focus/BR-REFUND-001?o=${overlay}`);
      await tab.waitForFunction(() => document.body.innerText.includes('Refund window'));
      await new Promise((done) => setTimeout(done, 800));
      // From the map's own bar down to the selection bar, without the page header.
      const file = join(output, `map-${name}-${theme}.png`);
      await tab.screenshot({ path: file, clip: { x: 0, y: 88, width: 1200, height: 632 } });
      await tab.close();
      console.log(file);
    }
  }
} finally {
  await browser.close();
}

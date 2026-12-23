/* Collects the licence texts of the fonts and code that ship with the app into
   public/third-party-licences.txt. Run it again after changing dependencies. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const PACKAGES = [
  '@fontsource/nunito',
  '@fontsource/zen-maru-gothic',
  'react',
  'react-dom',
  'scheduler',
  'three',
  'vite',
  'vite-plugin-pwa',
  'workbox-core',
  'workbox-precaching',
  'workbox-routing',
  'workbox-strategies',
  'workbox-expiration',
  'idb',
];

const parts = PACKAGES.map((name) => {
  const dir = `node_modules/${name}/`;
  const file = ['LICENSE', 'LICENSE.md', 'LICENSE.txt'].find((f) => existsSync(new URL(dir + f, root)));
  if (!file) throw new Error('No licence file for ' + name);
  const { version } = JSON.parse(readFileSync(new URL(dir + 'package.json', root), 'utf8'));
  const text = readFileSync(new URL(dir + file, root), 'utf8')
    .replace(/\r\n/g, '\n')
    .split('# Licenses of bundled dependencies')[0]
    .trim();
  return `${'='.repeat(72)}\n${name} ${version}\n${'='.repeat(72)}\n\n${text}\n`;
});

writeFileSync(
  new URL('public/third-party-licences.txt', root),
  'Fonts and open-source code included in Mochingo, with their licences.\n\n' + parts.join('\n')
);
console.log(`Wrote ${PACKAGES.length} licences`);

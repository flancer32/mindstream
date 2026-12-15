import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '../../..');

const indexPath = path.join(projectRoot, 'web', 'index.html');
const feedCssPath = path.join(projectRoot, 'web', 'ui', 'css', 'feed.css');
const bootstrapPath = path.join(projectRoot, 'web', 'bootstrap.mjs');

test('index.html exists and looks like valid HTML', async () => {
  const content = await fs.readFile(indexPath, 'utf8');
  const normalized = content.toLowerCase();

  assert.ok(normalized.startsWith('<!doctype html>'));
  assert.ok(normalized.includes('<html'));
  assert.ok(normalized.includes('<head'));
  assert.ok(normalized.includes('<body'));
  assert.ok(normalized.includes('</html>'));
});

test('browser bootstrap configures DI namespaces in the Container constructor', async () => {
  const content = await fs.readFile(bootstrapPath, 'utf8');

  assert.match(content, /from '\/app\/vendor\/teqfw-di\/Container\.mjs'/u);
  assert.match(content, /new Container\(\s*\{\s*namespaces:\s*\[/u);
  assert.match(content, /prefix:\s*'Mindstream_Web_',\s*target:\s*'\/app\/Web',\s*defaultExt:\s*'\.mjs'/u);
  assert.match(content, /prefix:\s*'Mindstream_Shared_',\s*target:\s*'\/app\/Shared',\s*defaultExt:\s*'\.mjs'/u);
  assert.doesNotMatch(content, /addNamespaceRoot/u);
});

test('hidden feed cards override the card display mode', async () => {
  const content = await fs.readFile(feedCssPath, 'utf8');

  assert.match(
    content,
    /\.feed-card\[hidden\]\s*\{[^}]*display:\s*none\s*;/u
  );
});

test('publication cards expose a stable permalink', async () => {
  const source = path.join(projectRoot, 'web', 'app', 'Web', 'Component', 'Feed.mjs');
  const content = await fs.readFile(source, 'utf8');

  assert.match(content, /\/?\?publication=\$\{item\.id\}/u);
  assert.match(content, /Open publication permalink/u);
  assert.match(content, /feed-card-header/u);
  assert.match(content, /feed-card-actions/u);
  assert.match(content, /Open original publication/u);
  assert.match(content, /detailsActions\.append\(detailsPermalink, detailsOpen, close\)/u);
  assert.match(content, /details\.open = this\._state\.permalinkId === item\.id/u);
  assert.match(content, /summary\.addEventListener\('click'/u);
  assert.doesNotMatch(content, /details\.addEventListener\('toggle'/u);
  assert.match(content, /detailsPermalink\.textContent = '⌁'/u);
  assert.match(content, /detailsOpen\.textContent = '↗'/u);
});

test('feed heading links back to the home feed', async () => {
  const source = path.join(projectRoot, 'web', 'app', 'Web', 'Component', 'Feed.mjs');
  const content = await fs.readFile(source, 'utf8');

  assert.match(content, /homeLink\.className = 'feed-home-link'/u);
  assert.match(content, /homeLink\.href = '\/'/u);
  assert.match(content, /Return to Mindstream Feed/u);
});

test('application header has ordered groups and exact external project links', async () => {
  const source = await fs.readFile(path.join(projectRoot, 'web', 'app', 'Web', 'Component', 'Feed.mjs'), 'utf8');
  const css = await fs.readFile(feedCssPath, 'utf8');
  assert.match(source, /feed-header-side--identity/u);
  assert.match(source, /feed-header-controls/u);
  assert.match(source, /feed-header-side--projects/u);
  assert.match(source, /https:\/\/github\.com\/flancer32\/mindstream\/issues\/new/u);
  assert.match(source, /https:\/\/github\.com\/flancer32\/mindstream/u);
  assert.match(source, /aria-label', 'Send feedback'/u);
  assert.match(source, /aria-label', 'Source code'/u);
  assert.match(source, /noopener noreferrer/u);
  assert.match(source, /header\.children\[1\]\?\.remove\(\)/u);
  assert.match(css, /grid-template-columns:\s*minmax\(0, 1fr\) auto minmax\(0, 1fr\)/u);
  assert.match(css, /@media \(max-width: 420px\)[\s\S]*feed-header-controls \{ grid-column: 1 \/ -1; grid-row: 2/u);
  assert.match(css, /@media \(max-width: 420px\)[\s\S]*\.feed-home-link \{ grid-column: 2; grid-row: 1; justify-self: center/u);
  assert.match(css, /@media \(max-width: 420px\)[\s\S]*\.feed-title \{ font-size: 1\.35rem; \}/u);
  assert.match(css, /\.feed-project-link \{[^}]*width: 44px; height: 44px/u);
  assert.match(css, /\.feed-project-link svg \{ fill: currentColor; \}/u);
  assert.match(css, /\.feed-refresh,\s*\.feed-filter \{[^}]*border: 1px solid/u);
  assert.match(css, /\.feed-about \{[^}]*border: 0[^}]*background: transparent; color: var\(--muted\)/u);
  assert.match(css, /mindstream-feed button\[class\]:not\(\.feed-about\)/u);
  assert.match(css, /mindstream-feed#feed \{[^}]*padding: 0 16px 80px/u);
  assert.match(css, /@media \(max-width: 420px\)\s*\{\s*mindstream-feed#feed \{ padding-top: 24px; \}/u);
  assert.match(css, /\.feed-project-link \{[^}]*text-decoration: none/u);
});

test('publication card header keeps metadata left and link actions right', async () => {
  const content = await fs.readFile(feedCssPath, 'utf8');

  assert.match(content, /\.feed-card-header\s*\{[^}]*justify-content:\s*space-between\s*;/u);
  assert.match(content, /\.feed-card-actions\s*\{[^}]*margin-left:\s*auto\s*;/u);
  assert.match(content, /\.feed-card-actions,\s*\.feed-actions\s*\{[^}]*display:\s*flex\s*;/u);
});

test('identity menu includes a bilingual about dialog', async () => {
  const source = path.join(projectRoot, 'web', 'app', 'Web', 'Component', 'IdentityMenu.mjs');
  const content = await fs.readFile(source, 'utf8');

  assert.match(content, /About Mindstream/u);
  assert.match(content, /О проекте Mindstream/u);
  assert.match(content, /identity-menu__about-panel/u);
  assert.match(content, /https:\/\/habr\.com\/ru\/articles\/983094\//u);
  assert.match(content, /https:\/\/wiredgeese\.com\/en\/contact\.html/u);
  assert.match(content, /https:\/\/github\.com\/flancer32\/mindstream\/issues\/new/u);
  assert.match(content, /Send feedback on GitHub/u);
  assert.match(content, /Оставить отзыв на GitHub/u);
  assert.doesNotMatch(content, /personal feed takes shape|личная лента формируется/iu);
});

test('identity menu shows a short identity and can copy its full value', async () => {
  const source = path.join(projectRoot, 'web', 'app', 'Web', 'Component', 'IdentityMenu.mjs');
  const content = await fs.readFile(source, 'utf8');

  assert.match(content, /currentIdentity\.split\('-'\)\[0\]\}-\.\.\./u);
  assert.match(content, /clipboard\?\.writeText\(currentIdentity\)/u);
});

test('identity menu action buttons use icons with accessible names and hints', async () => {
  const source = path.join(projectRoot, 'web', 'app', 'Web', 'Component', 'IdentityMenu.mjs');
  const content = await fs.readFile(source, 'utf8');

  assert.match(content, /_identityAction\.setAttribute\('aria-label', 'Activate reading profile'\)/u);
  assert.match(content, /_identityAction\.title = 'Activate this browser/u);
  assert.match(content, /_reset\.setAttribute\('aria-label', 'Reset to default'\)/u);
  assert.match(content, /_reset\.title = 'Reset to automatic threshold'/u);
});

test('reading settings occupy the header with a viewport-positioned panel', async () => {
  const content = await fs.readFile(feedCssPath, 'utf8');

  assert.match(content, /\.identity-menu\s*\{[^}]*position:\s*relative\s*;/u);
  assert.match(content, /\.identity-menu__panel\s*\{[^}]*position:\s*fixed\s*;/u);
  assert.match(content, /\.feed-filter svg/u);
});

test('about dialog uses a compact mobile header layout', async () => {
  const content = await fs.readFile(feedCssPath, 'utf8');

  assert.match(content, /@media \(max-width: 480px\)[\s\S]*\.identity-menu__about-title\s*\{[^}]*flex:\s*0 0 100%/u);
});

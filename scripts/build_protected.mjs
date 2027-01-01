import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_HTML = path.join(ROOT, 'src', 'index.html');
const TMP_DIR = path.join(ROOT, 'build_tmp');
const COMPILED_DIR = path.join(TMP_DIR, 'compiled');
const ASSETS_DIR = path.join(ROOT, 'assets');
const DIST_DIR = path.join(ROOT, 'dist');
const ESBUILD = path.join(ROOT, 'node_modules', '.bin', 'esbuild');
const BLA = path.join(ROOT, 'node_modules', '.bin', 'bla');

const INTENSITY = process.env.BLA_INTENSITY || 'balanced';

function shortHash(buf) {
  return createHash('sha256').update(buf).digest('hex').slice(0, 8);
}

function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

console.log('1/5 Reading source HTML...');
const rawHtml = fs.readFileSync(SRC_HTML, 'utf8');
const match = rawHtml.match(/<script type="text\/babel">([\s\S]*?)<\/script>/);
if (!match) {
  throw new Error('Could not find <script type="text/babel"> block in src/index.html');
}

const jsxSource = match[1];
const beforeScript = rawHtml.slice(0, match.index);
const afterScript = rawHtml.slice(match.index + match[0].length);

// Remove in-browser Babel CDN from production HTML (faster load + no runtime JSX transpiling)
const cleanBefore = beforeScript
  .replace(/\s*<!--\s*React 18 & Babel Standalone\s*-->\s*/g, '\n  <!-- React 18 -->\n  ')
  .replace(/\s*<script src="https:\/\/unpkg\.com\/@babel\/standalone\/babel\.min\.js"><\/script>\s*/g, '\n');

fs.rmSync(TMP_DIR, { recursive: true, force: true });
fs.mkdirSync(COMPILED_DIR, { recursive: true });
fs.mkdirSync(ASSETS_DIR, { recursive: true });
fs.mkdirSync(path.join(ROOT, 'menu'), { recursive: true });

const appJsx = path.join(TMP_DIR, 'app.jsx');
const menuJsx = path.join(TMP_DIR, 'menu.jsx');
const compiledApp = path.join(COMPILED_DIR, 'app.js');
const compiledMenu = path.join(COMPILED_DIR, 'menu.js');
const protectedApp = path.join(ASSETS_DIR, 'app.js');
const protectedMenu = path.join(ASSETS_DIR, 'menu.js');

fs.writeFileSync(appJsx, jsxSource, 'utf8');
const menuJsxSource = jsxSource
  .replace(/role === 'master'/g, 'false')
  .replace(/role === 'admin'/g, 'false')
  .replace(/role === 'kitchen'/g, 'false');
fs.writeFileSync(menuJsx, menuJsxSource, 'utf8');

console.log('2/5 Compiling JSX with esbuild...');
execFileSync(ESBUILD, [
  appJsx, '--minify', '--target=es2019', '--format=iife', `--outfile=${compiledApp}`
], { stdio: 'inherit' });
execFileSync(ESBUILD, [
  menuJsx, '--minify', '--target=es2019', '--format=iife', `--outfile=${compiledMenu}`
], { stdio: 'inherit' });

console.log(`3/5 Hardening bundles with BLA (intensity=${INTENSITY}, browser-self-seal)...`);
const blaFlags = ['--intensity', INTENSITY, '--browser-self-seal', '--allow-lane-independent'];
execFileSync(BLA, ['protect', compiledApp, '-o', protectedApp, ...blaFlags], { stdio: 'inherit' });
execFileSync(BLA, ['protect', compiledMenu, '-o', protectedMenu, ...blaFlags], { stdio: 'inherit' });

const appBuf = fs.readFileSync(protectedApp);
const menuBuf = fs.readFileSync(protectedMenu);
const appHash = shortHash(appBuf);
const menuHash = shortHash(menuBuf);

console.log('4/5 Generating slim production HTML entrypoints...');
const prodIndexHtml = `${cleanBefore}<script src="./assets/app.js?v=${appHash}"></script>${afterScript}`;
const prodMenuHtml = `${cleanBefore}<script src="../assets/menu.js?v=${menuHash}"></script>${afterScript}`;

fs.writeFileSync(path.join(ROOT, 'index.html'), prodIndexHtml, 'utf8');
fs.writeFileSync(path.join(ROOT, 'menu', 'index.html'), prodMenuHtml, 'utf8');

console.log('5/5 Syncing dist/ and cleaning temp files...');
fs.mkdirSync(path.join(DIST_DIR, 'menu'), { recursive: true });
fs.mkdirSync(path.join(DIST_DIR, 'assets'), { recursive: true });
fs.writeFileSync(path.join(DIST_DIR, 'index.html'), prodIndexHtml, 'utf8');
fs.writeFileSync(path.join(DIST_DIR, 'menu', 'index.html'), prodMenuHtml, 'utf8');
fs.copyFileSync(protectedApp, path.join(DIST_DIR, 'assets', 'app.js'));
fs.copyFileSync(protectedMenu, path.join(DIST_DIR, 'assets', 'menu.js'));
copyDir(path.join(ROOT, 'images'), path.join(DIST_DIR, 'images'));
copyDir(path.join(ROOT, 'firebase'), path.join(DIST_DIR, 'firebase'));

fs.rmSync(TMP_DIR, { recursive: true, force: true });

console.log(`\nDONE!`);
console.log(`  assets/app.js   ${(appBuf.length / 1024).toFixed(1)} KB (v=${appHash})`);
console.log(`  assets/menu.js  ${(menuBuf.length / 1024).toFixed(1)} KB (v=${menuHash})`);
console.log(`  index.html      ${(Buffer.byteLength(prodIndexHtml) / 1024).toFixed(1)} KB`);
console.log(`  menu/index.html ${(Buffer.byteLength(prodMenuHtml) / 1024).toFixed(1)} KB`);

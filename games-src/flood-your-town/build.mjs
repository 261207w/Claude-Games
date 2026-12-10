// Builds dist/index.html (site) and dist/artifact.html as one self-contained file (three.js bundled).
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const cl = readFileSync('CHANGELOG.md', 'utf8').replace(/^# .*\n/, '');
const clJs = 'window.FYT_CHANGELOG=' + JSON.stringify(cl).replace(/</g, '\\u003c') + ';';
const VERSION = readFileSync('src/main.js', 'utf8').match(/const VERSION = '([^']+)'/)[1];
const tpl = readFileSync('src/template.html', 'utf8').replace(/__VERSION__/g, VERSION);
mkdirSync('dist', { recursive: true });
for (const art of [false, true]) {
  const thumb = art ? '<link rel="artifact-thumbnail" href="thumb.jpg">' : '';
  writeFileSync(art ? 'dist/artifact.html' : 'dist/index.html', tpl.replace('<!--THUMB-->', thumb).replace('<!--SCRIPT-->', () => `<script>${clJs}</script>\n<script>${js}</script>`));
}
console.log('built', (js.length / 1024).toFixed(0) + ' KB js');

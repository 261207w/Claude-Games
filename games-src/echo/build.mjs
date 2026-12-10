// Builds dist/index.html (the game) and dist/proto.html (prototype picker) as single self-contained files.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2019', write: false, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const tpl = readFileSync('src/template.html', 'utf8');
mkdirSync('dist', { recursive: true });
const cl = readFileSync('CHANGELOG.md', 'utf8').replace(/^# .*\n/, '');
const clJs = 'window.ECHO_CHANGELOG=' + JSON.stringify(cl).replace(/</g, '\\u003c') + ';';
const page = (pre) => tpl.replace('<!--SCRIPT-->', () => `<script>${pre}${clJs}</script>\n<script>${js}</script>`);
writeFileSync('dist/index.html', page(''));
writeFileSync('dist/proto.html', page('window.ECHO_PROTO=true;').replace('<title>Echo</title>', '<title>Echo prototypes</title>'));
console.log('built', (js.length / 1024).toFixed(0) + ' KB js');
// v0.8 rework prototypes
const ptpl = readFileSync('src/proto2.html', 'utf8');
for (const name of ['flight', 'ricochet']) {
  const rr = await build({ entryPoints: ['src/' + name + '.js'], bundle: true, minify: true, format: 'iife', target: 'es2019', write: false, legalComments: 'none' });
  writeFileSync('dist/' + name + '.html', ptpl.replace('<!--SCRIPT-->', () => `<script>${rr.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`));
}

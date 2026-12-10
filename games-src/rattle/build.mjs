// Builds dist/index.html as one self-contained file (three.js + cannon-es bundled in).
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2019', write: false, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const cl = readFileSync('CHANGELOG.md', 'utf8').replace(/^# .*\n/, '');
const clJs = 'window.RATTLE_CHANGELOG=' + JSON.stringify(cl).replace(/</g, '\\u003c') + ';';
const VER = readFileSync('src/main.js', 'utf8').match(/VERSION = '([^']+)'/)[1];
const tpl = readFileSync('src/template.html', 'utf8').replace('__VER__', VER);
mkdirSync('dist', { recursive: true });
const thumb = process.argv.includes('--artifact') ? '<link rel="artifact-thumbnail" href="thumb.jpg">' : '';
writeFileSync(process.argv.includes('--artifact') ? 'dist/artifact.html' : 'dist/index.html',
  tpl.replace('<!--THUMB-->', thumb).replace('<!--SCRIPT-->', () => `<script>${clJs}</script>\n<script>${js}</script>`));
console.log('built', (js.length / 1024).toFixed(0) + ' KB js');

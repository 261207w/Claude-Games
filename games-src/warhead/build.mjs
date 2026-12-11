// Builds dist/index.html (site) and dist/artifact.html (Claude test page), plus mp/ (face scanner files) and cg-kit.js.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'fs';
const VERSION = /VERSION = '([^']+)'/.exec(readFileSync('src/main.js', 'utf8'))[1];
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none', logLevel: 'warning' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const cl = readFileSync('CHANGELOG.md', 'utf8').replace(/^# .*\n/, '');
const clJs = 'window.WH_CHANGELOG=' + JSON.stringify(cl).replace(/</g, '\\u003c') + ';';
const tpl = readFileSync('src/template.html', 'utf8').replaceAll('__VERSION__', VERSION);
mkdirSync('dist/mp', { recursive: true });
for (const art of [false, true]) {
  const thumb = art ? '<link rel="artifact-thumbnail" href="thumb.jpg">' : '';
  const flag = art ? 'window.WH_ARTIFACT=1;' : '';
  writeFileSync(art ? 'dist/artifact.html' : 'dist/index.html', tpl.replace('<!--THUMB-->', thumb).replace('<!--SCRIPT-->', () => `<script>${flag}${clJs}</script>\n<script>${js}</script>`));
}
const W = 'node_modules/@mediapipe/tasks-vision/wasm/';
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) copyFileSync(W + f, 'dist/mp/' + f);
copyFileSync(existsSync('mp/face_landmarker.task') ? 'mp/face_landmarker.task' : '../../public/games/warhead/mp/face_landmarker.task', 'dist/mp/face_landmarker.task');
copyFileSync('src/cg-kit.js', 'dist/cg-kit.js');
console.log('built v' + VERSION, (js.length / 1024).toFixed(0) + ' KB js');

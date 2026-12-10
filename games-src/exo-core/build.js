// node build.js <outfile> <title> <bg> <files...>   -> single self-contained html
const fs = require("fs");
const [out, title, bg, ...files] = process.argv.slice(2);
const js = files.map((f) => `/* ---- ${f} ---- */\n` + fs.readFileSync(f, "utf8")).join("\n");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="${bg}"><title>${title}</title>
<style>html,body{margin:0;height:100%;background:${bg};overflow:hidden;overscroll-behavior:none}
canvas{display:block;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}</style>
</head><body><canvas id="c"></canvas><script>\n${js}\n</script></body></html>`;
fs.writeFileSync(out, html);
console.log("built", out, (html.length / 1024).toFixed(1) + " KB");

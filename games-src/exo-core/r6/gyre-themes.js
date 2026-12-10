// Styles ("texture packs"), enemy renderer and icon set for Gyre. Every enemy is described by a SHAPE in the core, and every style draws every shape,
// so a new enemy type shows up correctly in all styles. Zombie also has hand-drawn art for the whole bestiary.
(function (root) {
  const C = root.GyreCore, { TYPES, P } = C, TAU = 6.2832;
  const circ = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); };
  function poly(ctx, x, y, r, n, rot) { ctx.beginPath(); for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); }
  function starPath(ctx, x, y, R, rot) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + (i / 10) * TAU - 1.5708, r = i % 2 ? R * 0.45 : R, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  const PCOL = { wide: "#7dff8a", twin: "#ff7ad9", slow: "#7ad0ff", nova: "#ffffff", armour: "#9fd2ff", aim: "#ffb454", reach: "#c6ff5a", chain: "#ffe14d", gold: "#ffd24d", heart: "#ff6b7d", sword: "#ff9a5a", sentinel: "#6affd0", freeze: "#9fe8ff", magnet: "#ff6ad0", double: "#ffe14d", laser: "#ff4d6d", buddy: "#b48cff" };
  const ELCOL = { fire: "#ff7a1a", acid: "#9cff3c", frost: "#8fe4ff", volt: "#ffe14d" }, ELNAME = { fire: "FLAMING", acid: "ACID", frost: "FROST", volt: "VOLT" };
  const ELHELP = { fire: "faster than normal", acid: "catch it far out, or it eats your shield for 4 s", frost: "catch it far out, or it halves your spin", volt: "catch it far out, or it jams your stance for a moment" };
  const ENEMY_INFO = {
    swift: ["SWIFT", "fast, and telegraphed"], drifter: ["DRIFTER", "spirals in"], splitter: ["SPLITTER", "breaks into three"], mine: ["MINE", "stops, then detonates"],
    bouncer: ["BOUNCER", "takes two hits, bounces back after the first"], zigzag: ["ZIGZAG", "weaves as it comes"], phantom: ["PHANTOM", "fades out and passes through the shield"],
    gnat: ["GNAT", "tiny and quick"], charger: ["CHARGER", "speeds up the closer it gets"], juggernaut: ["JUGGERNAUT", "takes five hits"], orbiter: ["ORBITER", "circles the core, then dives"], hive: ["HIVE", "breaks into five"], brute: ["BRUTE", "takes three hits"],
  };

  // ---------------------------------------------------------------- icons
  function icon(ctx, k, x, y, R, col) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = Math.max(1.5, R * 0.22); ctx.lineCap = "round"; ctx.lineJoin = "round";
    const L = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
    if (k === "laser") { circ(ctx, -R * 0.55, R * 0.55, R * 0.28); ctx.fill(); ctx.lineWidth = Math.max(2, R * 0.3); L(-R * 0.45, R * 0.45, R * 0.85, -R * 0.85); ctx.restore(); return; }
    if (k === "buddy") { ctx.beginPath(); ctx.arc(0, R * 0.25, R * 0.9, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); ctx.setLineDash([R * 0.3, R * 0.25]); ctx.beginPath(); ctx.arc(0, -R * 0.25, R * 0.9, Math.PI * 0.3, Math.PI * 0.7); ctx.stroke(); ctx.restore(); return; }
    if (k === "bomb") { circ(ctx, -R * 0.1, R * 0.15, R * 0.7); ctx.fill(); L(R * 0.3, -R * 0.35, R * 0.6, -R * 0.75); ctx.save(); ctx.fillStyle = "#fff"; circ(ctx, R * 0.68, -R * 0.85, R * 0.18); ctx.fill(); ctx.restore(); ctx.restore(); return; }
    if (k === "blast") { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; L(Math.cos(a) * R * 0.35, Math.sin(a) * R * 0.35, Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95); } circ(ctx, 0, 0, R * 0.25); ctx.fill(); ctx.restore(); return; }
    if (k === "wide") { ctx.beginPath(); ctx.arc(0, R * 0.4, R * 0.95, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    else if (k === "twin") { ctx.beginPath(); ctx.arc(0, 0, R * 0.85, -0.7, 0.7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, R * 0.85, Math.PI - 0.7, Math.PI + 0.7); ctx.stroke(); }
    else if (k === "slow") { circ(ctx, 0, 0, R * 0.85); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -R * 0.5); ctx.lineTo(0, 0); ctx.lineTo(R * 0.4, R * 0.25); ctx.stroke(); }
    else if (k === "nova") { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; L(Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3, Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95); } }
    else if (k === "armour") { ctx.beginPath(); ctx.moveTo(0, -R * 0.95); ctx.lineTo(R * 0.75, -R * 0.5); ctx.lineTo(R * 0.6, R * 0.35); ctx.lineTo(0, R * 0.95); ctx.lineTo(-R * 0.6, R * 0.35); ctx.lineTo(-R * 0.75, -R * 0.5); ctx.closePath(); ctx.stroke(); }
    else if (k === "aim") { circ(ctx, 0, 0, R * 0.5); ctx.stroke(); L(R * 0.5, 0, R, 0); L(-R * 0.5, 0, -R, 0); L(0, R * 0.5, 0, R); L(0, -R * 0.5, 0, -R); }
    else if (k === "reach") { L(-R * 0.9, 0, R * 0.9, 0); L(-R * 0.9, 0, -R * 0.5, -R * 0.4); L(-R * 0.9, 0, -R * 0.5, R * 0.4); L(R * 0.9, 0, R * 0.5, -R * 0.4); L(R * 0.9, 0, R * 0.5, R * 0.4); }
    else if (k === "chain") { ctx.beginPath(); ctx.moveTo(R * 0.35, -R); ctx.lineTo(-R * 0.4, R * 0.1); ctx.lineTo(R * 0.35, R * 0.1); ctx.lineTo(-R * 0.3, R); ctx.stroke(); }
    else if (k === "gold") { circ(ctx, 0, 0, R * 0.85); ctx.stroke(); ctx.font = `800 ${R * 1.2}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("$", 0, R * 0.08); }
    else if (k === "heart") { ctx.beginPath(); ctx.moveTo(0, R * 0.8); ctx.bezierCurveTo(-R * 1.2, -R * 0.1, -R * 0.55, -R * 0.9, 0, -R * 0.3); ctx.bezierCurveTo(R * 0.55, -R * 0.9, R * 1.2, -R * 0.1, 0, R * 0.8); ctx.fill(); }
    else if (k === "spin") { ctx.beginPath(); ctx.arc(0, 0, R * 0.8, 0.5, 5.4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(R * 0.55, -R * 0.95); ctx.lineTo(R * 0.85, -R * 0.45); ctx.lineTo(R * 0.25, -R * 0.4); ctx.closePath(); ctx.fill(); }
    else if (k === "revive") { ctx.beginPath(); ctx.moveTo(0, R * 0.8); ctx.bezierCurveTo(-R * 1.2, -R * 0.1, -R * 0.55, -R * 0.9, 0, -R * 0.3); ctx.bezierCurveTo(R * 0.55, -R * 0.9, R * 1.2, -R * 0.1, 0, R * 0.8); ctx.stroke(); L(0, -R * 0.15, 0, R * 0.45); L(-R * 0.3, R * 0.15, R * 0.3, R * 0.15); }
    else if (k === "regen") { ctx.beginPath(); ctx.moveTo(0, R * 0.8); ctx.bezierCurveTo(-R * 1.2, -R * 0.1, -R * 0.55, -R * 0.9, 0, -R * 0.3); ctx.bezierCurveTo(R * 0.55, -R * 0.9, R * 1.2, -R * 0.1, 0, R * 0.8); ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,.45)"; ctx.lineWidth = R * 0.18; ctx.beginPath(); ctx.arc(0, 0, R * 0.38, 0.4, 5.6); ctx.stroke(); }
    else if (k === "ff") { for (const o of [-R * 0.55, R * 0.15]) { ctx.beginPath(); ctx.moveTo(o - R * 0.1, -R * 0.65); ctx.lineTo(o + R * 0.55, 0); ctx.lineTo(o - R * 0.1, R * 0.65); ctx.closePath(); ctx.fill(); } }
    else if (k === "clock") { circ(ctx, 0, 0, R * 0.85); ctx.stroke(); L(0, 0, 0, -R * 0.55); L(0, 0, R * 0.4, R * 0.15); }
    else if (k === "shield2") { ctx.beginPath(); ctx.arc(0, 0, R * 0.9, -0.8, 0.8); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, R * 0.55, Math.PI - 0.8, Math.PI + 0.8); ctx.stroke(); }
    else if (k === "sword") { L(-R * 0.1, R * 0.1, R * 0.8, -R * 0.8); L(-R * 0.55, -R * 0.1, R * 0.1, R * 0.55); L(-R * 0.55, R * 0.55, -R * 0.1, R * 0.1); }
    else if (k === "freeze") { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; L(Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9, -Math.cos(a) * R * 0.9, -Math.sin(a) * R * 0.9); } }
    else if (k === "magnet") { ctx.beginPath(); ctx.arc(0, -R * 0.1, R * 0.7, Math.PI, 0); ctx.lineTo(R * 0.7, R * 0.7); ctx.moveTo(-R * 0.7, -R * 0.1); ctx.lineTo(-R * 0.7, R * 0.7); ctx.stroke(); }
    else if (k === "double") { ctx.font = `800 ${R * 1.25}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("x2", 0, R * 0.05); }
    else if (k === "sentinel") { ctx.beginPath(); ctx.arc(0, 0, R * 0.85, -0.5, 0.5); ctx.stroke(); circ(ctx, -R * 0.2, 0, R * 0.22); ctx.fill(); L(-R * 0.2, 0, R * 0.5, 0); }
    else if (k === "bag") { ctx.strokeRect(-R * 0.7, -R * 0.4, R * 1.4, R * 1.1); ctx.beginPath(); ctx.arc(0, -R * 0.4, R * 0.35, Math.PI, 0); ctx.stroke(); }
    ctx.restore();
  }
  const NODEICON = { h1: "heart", h2: "armour", h3: "revive", h4: "heart", h5: "regen", d1: "wide", d2: "armour", d3: "wide", d4: "reach", d5: "twin", o1: "spin", o6: "slow", o2: "nova", o3: "spin", o4: "chain", o5: "chain", t1: "ff", t2: "clock", t3: "ff", t4: "ff", t5: "gold", d5: "shield2", d6: "twin", a1: "clock", a2: "gold", a3: "sword", a4: "gold", a5: "sword", m1: "bomb", m2: "blast", m3: "gold", m4: "bomb", m5: "blast", p1: "twin", p2: "nova", p3: "magnet", p4: "chain", p5: "sword", p6: "freeze" };
  const LANECOL = { health: "#ff6b7d", defence: "#7dffb0", offence: "#ffb454", arsenal: "#d49aff", tempo: "#7ad0ff", drops: "#ffe14d", carriers: "#ff8a3c" };

  // ---------------------------------------------------------------- neon tube: wide soft halo, coloured tube, white-hot core
  function tube(ctx, col, w, build, flick) {
    const f = flick === undefined ? 1 : flick;
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.globalAlpha = 0.35 * f; ctx.shadowColor = col; ctx.shadowBlur = 24; ctx.strokeStyle = col; ctx.lineWidth = w + 7; build(); ctx.stroke();
    ctx.globalAlpha = f; ctx.shadowBlur = 10; ctx.lineWidth = w; build(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.globalAlpha = 0.95 * f; ctx.strokeStyle = "rgba(255,255,255,.88)"; ctx.lineWidth = Math.max(1, w * 0.36); build(); ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------- the styles
  const bone = "#e8e2cf";
  const THEMES = {
    classic: { name: "Classic", price: 0, blurb: "Deep space. Where it began.", font: 'system-ui,-apple-system,"Segoe UI",sans-serif', mode: "fill",
      col: { dart: "#ff6b5a", swift: "#ffa94d", drifter: "#c58bff", splitter: "#5ab8ff", mine: "#b4bdd6", star: "#ffe66d", bouncer: "#7df0ff", zigzag: "#ffe14d", phantom: "#e6eaff", orbiter: "#ff8ad8", hive: "#8dff7a", brute: "#ff4d6d", shield: "#7df9c4", core: "#ffd34d", coin: "#ffd34d" },
      bg: (w) => { const h = 232 + ((w * 11) % 70); return [`hsl(${h},48%,13%)`, `hsl(${h},55%,4%)`]; }, ring: "150,170,255", shield: "glow", core: "orb" },
    solid: { name: "Solid (beta)", price: 0, blurb: "Experimental. Everything is a lit solid, with depth and a single light.", font: 'system-ui,-apple-system,"Segoe UI",sans-serif', mode: "fill", solid: true,
      col: { dart: "#ff7a68", swift: "#ffb45e", drifter: "#b98cff", splitter: "#62c0ff", mine: "#aeb8d4", star: "#ffe97a", bouncer: "#78eeff", zigzag: "#ffe85e", phantom: "#e4e9ff", orbiter: "#ff93df", hive: "#8cf27a", brute: "#ff5a78", shield: "#7ff0c8", core: "#ffd860", coin: "#ffd34d" },
      bg: (w) => { const h = 215 + ((w * 9) % 60); return [`hsl(${h},30%,18%)`, `hsl(${h},38%,6%)`]; }, ring: "170,185,230", shield: "solid", core: "orb3d" },
    neon: { name: "Neon", price: 60, blurb: "Glass tubes, hot gas, a faint electric hum.", font: '"Trebuchet MS",system-ui,sans-serif', mode: "tube",
      col: { dart: "#ff2e88", swift: "#ffe600", drifter: "#b14bff", splitter: "#00e5ff", mine: "#ff8a00", star: "#ffffff", bouncer: "#38ffb0", zigzag: "#faff3a", phantom: "#c9d8ff", orbiter: "#ff5ee6", hive: "#7dff3a", brute: "#ff3a3a", shield: "#00fff0", core: "#ffe600", coin: "#ffe600" },
      bg: () => ["#14012b", "#03000a"], ring: "255,60,190", spoke: 12, shield: "tube", core: "tube", stars: "neon", tubeRings: true },
    retro: { name: "Retro CRT", price: 100, blurb: "Phosphor green. Scanlines. 1983.", font: '"Courier New",ui-monospace,monospace', mode: "pixel",
      col: { dart: "#33ff66", swift: "#b6ff7a", drifter: "#1fbf4a", splitter: "#7dffa3", mine: "#ff5a4d", star: "#eaff9a", bouncer: "#9dffe0", zigzag: "#d8ff5a", phantom: "#a8ffc4", orbiter: "#5affb0", hive: "#caff9a", brute: "#ff7a4d", shield: "#b6ff7a", core: "#33ff66", coin: "#eaff9a" },
      bg: () => ["#03170a", "#000403"], ring: "50,255,110", shield: "pixel", core: "pixel", stars: "pixel", scan: true, vignette: "rgba(0,8,2,", dotRing: true },
    paper: { name: "Paper Cut", price: 120, blurb: "Cut from card, pinned to a desk.", font: '"Comic Sans MS","Marker Felt",cursive,system-ui', mode: "paper", light: true, fg: "#2a2118", dim: "70,55,35", veil: "244,234,210",
      col: { dart: "#e0584a", swift: "#f0a03c", drifter: "#9a6bd6", splitter: "#4a90d9", mine: "#8a8f9c", star: "#f2c230", bouncer: "#2fb6c9", zigzag: "#e6c21e", phantom: "#b8c4de", orbiter: "#e0709e", hive: "#69b84a", brute: "#c0394f", shield: "#2e8a73", core: "#e8a21a", coin: "#e8a21a" },
      bg: () => ["#f7eed8", "#dccaa2"], ring: "120,90,50", shield: "paper", core: "paper", stars: "paper", ruled: true },
    zombie: { name: "Zombie", price: 150, blurb: "The dead are coming for the lantern.", font: 'Georgia,"Times New Roman",serif', mode: "fill",
      col: { dart: "#8be04e", swift: "#c7ff3c", drifter: "#cfe8ff", splitter: "#8a3b2e", mine: "#7f8f73", star: "#ffd166", bouncer: "#9aa6a0", zigzag: "#a8d36a", phantom: "#e9f2ff", orbiter: "#b06ad0", hive: "#d9a21b", brute: "#6fbf3c", shield: bone, core: "#ffb347", coin: "#ffd166" },
      bg: () => ["#12200e", "#030603"], ring: "140,200,110", shield: "bone", core: "lantern", stars: "spore", fog: true, vignette: "rgba(2,10,2,", zombie: true },
    radar: { name: "Radar", price: 140, blurb: "Everything is a blip. A sweep reveals it.", font: '"Lucida Console",ui-monospace,monospace', mode: "blip",
      col: { dart: "#ff5a4d", swift: "#ffb02e", drifter: "#c58bff", splitter: "#4dc3ff", mine: "#ff4d9a", star: "#fff27a", bouncer: "#4dffe0", zigzag: "#e6ff4d", phantom: "#cfe6ff", orbiter: "#ff8ad8", hive: "#7dff6a", brute: "#ff3a3a", shield: "#6dffb0", core: "#6dffb0", coin: "#fff27a" },
      bg: () => ["#04180f", "#010805"], ring: "60,255,150", shield: "glow", core: "radar", stars: "none", radar: true, dotRing: true, vignette: "rgba(0,10,4," },
    bubble: { name: "Bubble Bath", price: 160, blurb: "Everything is a bubble. Pop them.", font: '"Trebuchet MS",system-ui,sans-serif', mode: "bubble",
      col: { dart: "#ff7a9c", swift: "#ffb84d", drifter: "#b48cff", splitter: "#4db8ff", mine: "#9ab0c8", star: "#fff27a", bouncer: "#4de6d0", zigzag: "#ffe14d", phantom: "#e0f0ff", orbiter: "#ff8ae0", hive: "#8cf06a", brute: "#ff5a6a", shield: "#ffffff", core: "#ffe88a", coin: "#ffe88a" },
      bg: () => ["#2b78b8", "#0b2f5c"], ring: "200,240,255", shield: "bubble", core: "bubble", stars: "bubbles" },
    blueprint: { name: "Blueprint", price: 180, blurb: "Drafting lines on cyanotype.", font: '"Courier New",ui-monospace,monospace', mode: "chalk", grid: true,
      col: { dart: "#ffffff", swift: "#ffe9a0", drifter: "#c9d8ff", splitter: "#a0f0ff", mine: "#ffb0a0", star: "#fff27a", bouncer: "#a0ffe0", zigzag: "#fff0a0", phantom: "#dfe8ff", orbiter: "#ffc0f0", hive: "#c0ffa8", brute: "#ffa0a0", shield: "#ffffff", core: "#ffe9a0", coin: "#ffe9a0" },
      bg: () => ["#173f7a", "#0a2250"], ring: "220,235,255", shield: "line", core: "line", stars: "none", dotRing: true },
    fire: { name: "Inferno", price: 200, blurb: "Everything burns. So does your shield.", font: 'Impact,"Arial Black",system-ui,sans-serif', mode: "fire",
      col: { dart: "#ff9a2e", swift: "#ffd23a", drifter: "#ff6a3a", splitter: "#ff4d2e", mine: "#c9c0b8", star: "#fff27a", bouncer: "#ffb84d", zigzag: "#ffe14d", phantom: "#ffe9c0", orbiter: "#ff8a5a", hive: "#ffa83a", brute: "#e03a1e", shield: "#ffd23a", core: "#ffefb0", coin: "#ffd23a" },
      bg: () => ["#3a0d05", "#0a0200"], ring: "255,140,50", shield: "flame", core: "flame", stars: "embers", vignette: "rgba(20,2,0," },
    chalk: { name: "Chalkboard", price: 220, blurb: "Dusty lines, wiped away as you go.", font: '"Bradley Hand","Segoe Print","Comic Sans MS",cursive', mode: "chalk", chalky: true,
      col: { dart: "#ffb3a8", swift: "#ffe0a0", drifter: "#d9c0ff", splitter: "#a8e0ff", mine: "#e0e0d0", star: "#fff3a0", bouncer: "#a8ffe8", zigzag: "#fff0a0", phantom: "#f0f0ff", orbiter: "#ffc0f0", hive: "#c8ffb0", brute: "#ffa8a8", shield: "#ffffff", core: "#fff3a0", coin: "#fff3a0" },
      bg: () => ["#2a3a34", "#141f1b"], ring: "230,235,225", shield: "line", core: "line", stars: "dust", dotRing: true },
    candy: { name: "Candy Shop", price: 240, blurb: "Sugar rush. Sprinkles everywhere.", font: '"Comic Sans MS","Marker Felt",cursive,system-ui', mode: "paper", light: true, fg: "#4a2140", dim: "110,50,100", veil: "255,236,246", candy: true,
      col: { dart: "#ff5a8a", swift: "#ffa23a", drifter: "#b46aff", splitter: "#3aaeff", mine: "#9a8aa8", star: "#ffd23a", bouncer: "#2fd6b8", zigzag: "#ffd000", phantom: "#e8d8ff", orbiter: "#ff6ad0", hive: "#7ad83a", brute: "#e03a5a", shield: "#ff4d94", core: "#f06a00", coin: "#ffb02e" },
      bg: () => ["#ffe3f1", "#ffc3de"], ring: "200,90,150", shield: "paper", core: "paper", stars: "sprinkles" },
    abyss: { name: "Abyss", price: 280, blurb: "Bioluminescence, far below the light.", font: '"Trebuchet MS",system-ui,sans-serif', mode: "glow",
      col: { dart: "#ff7ad9", swift: "#ffe14d", drifter: "#9a8cff", splitter: "#4dffe0", mine: "#8aa0b8", star: "#fff27a", bouncer: "#4dd0ff", zigzag: "#d0ff4d", phantom: "#cfe6ff", orbiter: "#ff8a4d", hive: "#7dff9a", brute: "#ff4d8a", shield: "#6dffea", core: "#fff0a0", coin: "#fff0a0" },
      bg: () => ["#063a4a", "#010b14"], ring: "80,220,230", shield: "glow", core: "orb", stars: "bubbles", rays: true },
    ice: { name: "Permafrost", price: 300, blurb: "Crystal and snowfall.", font: '"Trebuchet MS",system-ui,sans-serif', mode: "ice", light: true, fg: "#10304a", dim: "40,90,130", veil: "226,244,255",
      col: { dart: "#4aa8ff", swift: "#7ad8ff", drifter: "#9a8cff", splitter: "#2f7ad9", mine: "#7a8fa8", star: "#ffd23a", bouncer: "#2fc6c9", zigzag: "#3ad0ff", phantom: "#c8dcf0", orbiter: "#7a6aff", hive: "#3aa8a0", brute: "#1f5aa8", shield: "#1fa8c9", core: "#2a86d8", coin: "#e8a21a" },
      bg: () => ["#e9f7ff", "#a9d6f0"], ring: "70,130,180", shield: "ice", core: "ice", stars: "snow" },
    vapor: { name: "Vaporwave", price: 350, blurb: "Sunset, neon grid, a dolphin somewhere.", font: '"Trebuchet MS",system-ui,sans-serif', mode: "tube", sun: true,
      col: { dart: "#ff71ce", swift: "#fffb96", drifter: "#b967ff", splitter: "#01cdfe", mine: "#ffb3a7", star: "#fffb96", bouncer: "#05ffa1", zigzag: "#fffb96", phantom: "#d9e4ff", orbiter: "#ff71ce", hive: "#05ffa1", brute: "#ff5a8a", shield: "#01cdfe", core: "#fffb96", coin: "#fffb96" },
      bg: () => ["#3b1a6e", "#12042e"], ring: "255,113,206", shield: "tube", core: "tube", stars: "neon", tubeRings: true },
  };
  Object.assign(THEMES, {
    gameboy: { name: "Pocket", price: 130, blurb: "Four shades of pea soup.", font: '"Courier New",ui-monospace,monospace', mode: "pixel", pal: 1,
      col: { dart: "#0f380f", swift: "#0f380f", drifter: "#306230", splitter: "#0f380f", mine: "#0f380f", star: "#0f380f", bouncer: "#306230", zigzag: "#0f380f", phantom: "#306230", orbiter: "#0f380f", hive: "#306230", brute: "#0f380f", shield: "#0f380f", core: "#0f380f", coin: "#0f380f" },
      bg: () => ["#9bbc0f", "#8bac0f"], ring: "15,56,15", shield: "pixel", core: "pixel", stars: "none", dotRing: true, light: true, fg: "#0f380f", dim: "15,56,15", veil: "155,188,15" },
    sunset: { name: "Sunset", price: 170, blurb: "Long shadows and warm light.", font: 'Georgia,"Times New Roman",serif', mode: "glow",
      col: { dart: "#ffd166", swift: "#fff3b0", drifter: "#ff8fa3", splitter: "#ff6b6b", mine: "#c9a0dc", star: "#fff3b0", bouncer: "#ffa94d", zigzag: "#ffe066", phantom: "#ffe3e3", orbiter: "#f783ac", hive: "#ffa94d", brute: "#e8590c", shield: "#ffe066", core: "#fff3b0", coin: "#ffd166" },
      bg: () => ["#ff7b54", "#2b0a3d"], ring: "255,200,150", shield: "glow", core: "orb", stars: "dust", rays: true },
    toxic: { name: "Toxic", price: 260, blurb: "Radioactive slime. Do not touch.", font: 'Impact,"Arial Black",system-ui,sans-serif', mode: "glow",
      col: { dart: "#b6ff00", swift: "#eaff3c", drifter: "#d36bff", splitter: "#7dff3c", mine: "#ff4dd8", star: "#f4ff7a", bouncer: "#3cffb0", zigzag: "#e0ff00", phantom: "#e6ffd0", orbiter: "#ff4dd8", hive: "#9cff00", brute: "#4dff4d", shield: "#b6ff00", core: "#eaff3c", coin: "#eaff3c" },
      bg: () => ["#1a2e05", "#050a00"], ring: "182,255,0", shield: "glow", core: "orb", stars: "bubbles", fog: true },
    ink: { name: "Ink", price: 190, blurb: "Black ink on rough paper.", font: '"Bradley Hand","Segoe Print","Comic Sans MS",cursive', mode: "chalk", light: true, fg: "#1c1a17", dim: "40,35,30", veil: "240,234,220", inkMode: 1,
      col: { dart: "#1c1a17", swift: "#1c1a17", drifter: "#3a3630", splitter: "#1c1a17", mine: "#3a3630", star: "#b3261e", bouncer: "#1c1a17", zigzag: "#1c1a17", phantom: "#6a645a", orbiter: "#1c1a17", hive: "#3a3630", brute: "#1c1a17", shield: "#b3261e", core: "#b3261e", coin: "#b3261e" },
      bg: () => ["#f1ead8", "#d8cfb8"], ring: "60,52,40", shield: "line", core: "line", stars: "dust", dotRing: true },
});
const ORDER = ["classic", "neon", "retro", "paper", "zombie", "radar", "bubble", "blueprint", "fire", "chalk", "candy", "abyss", "ice", "vapor", "gameboy", "sunset", "toxic", "ink"];

  // ---------------------------------------------------------------- shapes
  // ---------------------------------------------------------------- enemies
  // ONE fixed design per enemy type, identical in every style (a style only supplies the colour). Each is drawn pointing along +x, i.e. toward the core,
  // at K times its hit size so the details read on a phone. Elements are separate overlays (flames, drips, ice spikes, sparks) that sit on any enemy.
  const K = 1.28, DARK = "rgba(8,11,23,.62)";
  function path(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); }
  function art(ctx, ty, r, c, o) {
    const t = o.t, ol = o.light ? "rgba(30,25,20,.85)" : "rgba(255,255,255,.88)", fillStroke = (w) => { ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = w || 1.5; ctx.strokeStyle = ol; ctx.lineJoin = "round"; ctx.stroke(); };
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    if (ty === "dart") { path(ctx, [[1.25 * r, 0], [-0.7 * r, 0.85 * r], [-0.3 * r, 0], [-0.7 * r, -0.85 * r]]); fillStroke(); ctx.strokeStyle = DARK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-0.2 * r, 0); ctx.lineTo(0.7 * r, 0); ctx.stroke(); }
    else if (ty === "swift") { ctx.strokeStyle = c; ctx.globalAlpha *= 0.55; ctx.lineWidth = 1.8; for (const q of [-0.3, 0.3]) { ctx.beginPath(); ctx.moveTo(-0.9 * r, q * r); ctx.lineTo(-2.1 * r, q * r); ctx.stroke(); } ctx.globalAlpha /= 0.55; path(ctx, [[1.5 * r, 0], [-0.8 * r, 0.62 * r], [-0.4 * r, 0], [-0.8 * r, -0.62 * r]]); fillStroke(); }
    else if (ty === "drifter") { path(ctx, [[1.1 * r, 0], [0, 0.95 * r], [-1.1 * r, 0], [0, -0.95 * r]]); fillStroke(); ctx.save(); ctx.rotate(t * 2.4); ctx.strokeStyle = DARK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 0.42 * r, 0, 4.2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 0.2 * r, 3, 7.2); ctx.stroke(); ctx.restore(); }
    else if (ty === "splitter") { poly(ctx, 0, 0, r * 1.05, 6, 0); fillStroke(); ctx.fillStyle = DARK; for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; circ(ctx, Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.22); ctx.fill(); } }
    else if (ty === "mine") { ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = i % 2 ? r * 0.8 : r * 1.25; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); fillStroke(); ctx.fillStyle = DARK; circ(ctx, 0, 0, r * 0.5); ctx.fill(); ctx.fillStyle = o.armed ? (Math.sin(o.fuse * o.fuse * 90) > 0 ? "#ff5a5a" : "#7a2a2a") : "rgba(255,255,255,.35)"; circ(ctx, 0, 0, r * 0.26); ctx.fill(); }
    else if (ty === "star") { starPath(ctx, 0, 0, r * 1.15, t * 1.2); fillStroke(); }
    else if (ty === "bouncer") { rrect(ctx, -0.8 * r, -0.8 * r, 1.6 * r, 1.6 * r, 0.35 * r); fillStroke(); ctx.strokeStyle = DARK; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0.1 * r, 0, 1.05 * r, -0.62, 0.62); ctx.stroke(); ctx.fillStyle = DARK; for (const q of [-0.45, 0.45]) { circ(ctx, -0.45 * r, q * r, r * 0.13); ctx.fill(); } }
    else if (ty === "zigzag") { const pts = [[1.2 * r, 0], [0.45 * r, 0.6 * r], [0.15 * r, -0.5 * r], [-0.6 * r, 0.55 * r], [-1.2 * r, 0]]; ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.strokeStyle = ol; ctx.lineWidth = r * 0.78; ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = r * 0.48; ctx.stroke(); }
    else if (ty === "phantom") { ctx.globalAlpha *= 0.92; ctx.beginPath(); ctx.arc(0, -0.1 * r, 0.95 * r, Math.PI, 0); ctx.lineTo(0.95 * r, 0.95 * r); for (let i = 0; i < 3; i++) ctx.quadraticCurveTo(0.95 * r - (i + 0.5) * 0.633 * r, 0.55 * r, 0.95 * r - (i + 1) * 0.633 * r, 0.95 * r); ctx.closePath(); fillStroke(); ctx.fillStyle = DARK; for (const q of [-0.36, 0.36]) { ctx.beginPath(); ctx.ellipse(q * r, -0.15 * r, r * 0.16, r * 0.24, 0, 0, 7); ctx.fill(); } }
    else if (ty === "orbiter") { circ(ctx, 0, 0, r * 0.66); fillStroke(); ctx.strokeStyle = c; ctx.globalAlpha *= 0.55; ctx.lineWidth = 1.6; circ(ctx, 0, 0, r * 1.0); ctx.stroke(); ctx.globalAlpha /= 0.55; const a = t * 4.2 + o.t0; ctx.fillStyle = c; circ(ctx, Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3, r * 0.22); ctx.fill(); ctx.strokeStyle = ol; ctx.lineWidth = 1.2; ctx.stroke(); ctx.fillStyle = DARK; circ(ctx, 0, 0, r * 0.22); ctx.fill(); }
    else if (ty === "charger") { const len = Math.max(0.5, Math.min(2.4, o.v / 38)) * r, fl = 0.85 + 0.15 * Math.sin(t * 40); ctx.fillStyle = "#ff8a2a"; path(ctx, [[-0.6 * r, 0.5 * r], [-0.6 * r - len * fl, 0], [-0.6 * r, -0.5 * r]]); ctx.fill(); ctx.fillStyle = "#ffe14d"; path(ctx, [[-0.6 * r, 0.25 * r], [-0.6 * r - len * 0.55 * fl, 0], [-0.6 * r, -0.25 * r]]); ctx.fill(); path(ctx, [[1.3 * r, 0], [-0.7 * r, 0.8 * r], [-0.7 * r, -0.8 * r]]); fillStroke(); ctx.strokeStyle = DARK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0.5 * r, 0); ctx.lineTo(-0.3 * r, 0); ctx.stroke(); }
    else if (ty === "brute") { poly(ctx, 0, 0, r * 1.12, 6, Math.PI / 6); fillStroke(); ctx.fillStyle = DARK; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; circ(ctx, Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.11); ctx.fill(); } ctx.strokeStyle = DARK; ctx.lineWidth = 2.2; poly(ctx, 0, 0, r * 0.55, 6, Math.PI / 6); ctx.stroke(); }
    else if (ty === "juggernaut") { poly(ctx, 0, 0, r * 1.1, 8, Math.PI / 8); fillStroke(2); ctx.strokeStyle = DARK; ctx.lineWidth = 3; poly(ctx, 0, 0, r * 0.68, 8, Math.PI / 8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-r * 0.68, 0); ctx.lineTo(r * 0.68, 0); ctx.moveTo(0, -r * 0.68); ctx.lineTo(0, r * 0.68); ctx.stroke(); path(ctx, [[1.35 * r, 0], [0.95 * r, 0.32 * r], [0.95 * r, -0.32 * r]]); ctx.fillStyle = ol; ctx.fill(); }
    else { art(ctx, ty === "hive" ? "splitter" : "dart", r, c, o); }
  }
  // element overlays: flames trail behind, acid drips and bubbles, ice spikes, jagged sparks
  function elementFx(ctx, el, r, t, seed) {
    ctx.save(); const col = ELCOL[el];
    if (el === "fire") { for (let i = 0; i < 4; i++) { const a = Math.PI + (i - 1.5) * 0.5, fl = 0.8 + 0.3 * Math.sin(t * 17 + i * 2 + seed), L = r * (1.1 + 0.55 * fl); ctx.fillStyle = i % 2 ? "#ffcf3a" : "#ff6a1a"; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.35) * r * 0.8, Math.sin(a - 0.35) * r * 0.8); ctx.lineTo(Math.cos(a) * (r + L), Math.sin(a) * (r + L)); ctx.lineTo(Math.cos(a + 0.35) * r * 0.8, Math.sin(a + 0.35) * r * 0.8); ctx.closePath(); ctx.fill(); } ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.strokeStyle = col; ctx.lineWidth = 2; circ(ctx, 0, 0, r * 1.35); ctx.stroke(); }
    else if (el === "acid") { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.globalAlpha = 0.9; circ(ctx, 0, 0, r * 1.4); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = col; for (let i = 0; i < 3; i++) { const a = t * 2 + seed + i * 2.094, x = Math.cos(a) * r * 1.5, y = Math.sin(a) * r * 1.5; circ(ctx, x, y, r * 0.2); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - r * 0.15, y); ctx.lineTo(x, y - r * 0.45); ctx.lineTo(x + r * 0.15, y); ctx.fill(); } }
    else if (el === "frost") { ctx.strokeStyle = col; ctx.fillStyle = "#eaffff"; ctx.lineWidth = 1.6; ctx.shadowColor = col; ctx.shadowBlur = 8; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + t * 0.5; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.14) * r * 1.2, Math.sin(a - 0.14) * r * 1.2); ctx.lineTo(Math.cos(a) * r * 1.9, Math.sin(a) * r * 1.9); ctx.lineTo(Math.cos(a + 0.14) * r * 1.2, Math.sin(a + 0.14) * r * 1.2); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
    else if (el === "volt") { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.shadowColor = col; ctx.shadowBlur = 10; const q = Math.floor(t * 14); for (let i = 0; i < 3; i++) { let a = i * 2.094 + Math.sin(q * 1.7 + i + seed) * 0.5, px = Math.cos(a) * r * 1.0, py = Math.sin(a) * r * 1.0; ctx.beginPath(); ctx.moveTo(px, py); for (let k = 1; k <= 3; k++) { const rr = r * (1.0 + k * 0.32), aa = a + Math.sin(q * 3.1 + i * 5 + k * 2) * 0.35; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } ctx.stroke(); } }
    ctx.restore();
  }
  function drawEnemy(ctx, T, sh, s, ui) {
    const ty = sh.type, Tt = TYPES[ty], sz = sh.size, c = T.col[ty] || "#fff", t = ui.time, x = Math.cos(sh.a) * sh.r, y = Math.sin(sh.a) * sh.r, rot = sh.a + Math.PI, r = sz * K;
    const age = Math.max(0, (s.t - sh.t0) / 16), sc = age >= 1 ? 1 : 1 - Math.pow(1 - age, 3) * 0.75 + (age > 0.6 ? Math.sin((age - 0.6) * 12) * 0.08 : 0);
    ctx.save(); ctx.translate(x, y); if (sc < 1) { ctx.scale(sc, sc); ctx.globalAlpha *= Math.min(1, 0.25 + age); } if (sh.ghost) ctx.globalAlpha *= 0.3;
    if (sh.el) { ctx.save(); ctx.rotate(rot); elementFx(ctx, sh.el, r, t, sh.t0 || 0); ctx.restore(); }
    // readability plate: a soft disc and a thin ring in the enemy's own colour sit under every hostile, so it reads on any background
    if (!Tt.harmless) { ctx.save(); ctx.fillStyle = T.light ? "rgba(255,255,255,.5)" : "rgba(0,0,0,.38)"; circ(ctx, 0, 0, r + 4); ctx.fill(); ctx.strokeStyle = c; ctx.globalAlpha *= 0.55; ctx.lineWidth = 1.3; ctx.stroke(); ctx.restore(); }
    ctx.save(); ctx.rotate(ty === "phantom" ? 0 : rot); art(ctx, ty, r, c, { t, t0: sh.t0 || 0, light: !!T.light, armed: sh.armed, fuse: sh.armed ? (s.t - sh.armed) / P.MINE_FUSE : 0, v: sh.v || 0 }); ctx.restore();
    if ((Tt.hp || 1) > 1) { for (let i = 0; i < Tt.hp; i++) { ctx.fillStyle = i < sh.hp ? "#fff" : "rgba(0,0,0,.45)"; ctx.strokeStyle = "rgba(0,0,0,.5)"; ctx.lineWidth = 1; circ(ctx, (i - (Tt.hp - 1) / 2) * 6, -r - 8, 2.3); ctx.fill(); ctx.stroke(); } }
    ctx.restore();
    if (ty === "orbiter" && sh.phase === 1) { ctx.save(); ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.setLineDash([3, 5]); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, sh.r, 0, 7); ctx.stroke(); ctx.restore(); }
  }


  // ---------------------------------------------------------------- encyclopedia text (entries unlock when the player first meets them)
  const TIPS = {
    dart: "The basic enemy. Catch it with the shield before it reaches the core.", star: "Harmless. Catch it for bonus points; letting it pass costs nothing.",
    swift: "Fast. A red warning flash shows where it will appear, so be ready.", drifter: "Curves in a spiral. Aim where it will be, not where it is.", splitter: "Catch it far from the core: close to you, it splits into three.",
    mine: "Stops near the core, blinks, then explodes. Catch it before it stops.", bouncer: "Needs two catches. The first knocks it back out, angrier.", zigzag: "Weaves side to side as it comes in.",
    phantom: "Fades in and out. It passes through the shield while faint, so catch it when it is solid.", orbiter: "Circles the core before diving in. Wait for the dive.", charger: "Slow at first, then accelerates the closer it gets.",
    brute: "A heavy slab that takes three catches.", juggernaut: "The heaviest enemy. Takes five catches, and moves slowly."
  };
  const PINFO = {
    laser: ["LASER", "A beam from the core sweeps around on its own for about six seconds and destroys anything it touches."], buddy: ["BUDDY", "A small ghost shield opposite yours. It has no timer: your next hit shrinks it and the one after that removes it."],
    wide: ["WIDE SHIELD", "Your shield gets much longer."], twin: ["TWIN SHIELD", "A second, dashed shield appears opposite yours. It flickers before it fades."], slow: ["SLOW TIME", "Every enemy moves at half speed."],
    nova: ["NOVA", "Instantly destroys every enemy near the core."], armour: ["ARMOUR", "Absorbs your next two hits."], chain: ["CHAIN", "Each catch also zaps enemies nearby."], heart: ["+1 LIFE", "Restores one life."],
    sword: ["SWORD", "Your shield becomes a fast-spinning blade from the core outwards, with a small guard shield. Radius stops mattering; only the angle does."], freeze: ["FREEZE", "Every enemy stops dead for a few seconds."], magnet: ["MAGNET", "Your shield turns magnetic: a much bigger catch zone, so near misses still count."],
    double: ["DOUBLE POINTS", "Score and coins are doubled."], sentinel: ["SENTINEL", "A small helper shield that deploys itself when you are overwhelmed, then hunts the nearest enemy."]
  };
  const CODEX = [];
  for (const k of ["dart", "star"].concat(Object.keys(C.INTRO).filter((q) => q !== "star").sort((a, b) => C.INTRO[a] - C.INTRO[b]))) CODEX.push({ id: k, cat: "ENEMIES", type: k, name: (ENEMY_INFO[k] || [k.toUpperCase()])[0], line: (ENEMY_INFO[k] || [0, ""])[1] || (k === "dart" ? "straight at the core" : "bonus target"), tip: TIPS[k], wave: C.INTRO[k] || 1 });
  for (const k of C.ELEMENTS) CODEX.push({ id: "el:" + k, cat: "ELEMENTS", el: k, name: ELNAME[k], line: ELHELP[k], tip: "Any enemy can carry an element from wave " + (11 + 2 * C.ELEMENTS.indexOf(k)) + ". The glow tells you which.", wave: 11 + 2 * C.ELEMENTS.indexOf(k) });
  for (const [k, nm, line, tip, w] of [["bomb", "BOMB CARRIER", "blows up enemies near it when you block it", "From wave 2, about 1 in 20 enemies carries a bomb (orange ring and fuse). Block it next to a crowd. The CARRIERS skills make bombs more common and the blast bigger.", 2], ["coin", "COIN CARRIER", "pays out bonus coins when you block it", "About 1 in 25 enemies is stuffed with coins (gold ring). Gold Rush doubles both the chance and the payout.", 1], ["ward", "WARD CARRIER", "gives you a layer of armour when you block it", "Rare, from wave 4 (blue ring). Blocking it adds one armour, up to two.", 4]]) CODEX.push({ id: "cr:" + k, cat: "CARRIERS", cr: k, type: "dart", name: nm, line, tip, wave: w });
  for (const k of C.POWERS) CODEX.push({ id: "pw:" + k, cat: "POWERUPS", power: k, name: PINFO[k][0], line: PINFO[k][1], tip: "Catch the glowing pickup with your shield. Timed powerups only count down while enemies are on screen.", wave: 2 });
  for (const k in THEMES) { const c = THEMES[k].col; c.gnat = c.gnat || c.dart; c.charger = c.charger || c.swift; c.juggernaut = c.juggernaut || c.brute; }
  root.GyreThemes = { THEMES, ORDER, PCOL, ELCOL, ELNAME, ELHELP, ENEMY_INFO, CODEX, LANECOL, NODEICON, icon, tube, drawEnemy, rrect, circ, poly, starPath };
})(window);

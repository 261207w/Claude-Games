/**
 * Claude Games backend (one Google Apps Script web app for everything).
 * Runs free on the claudebackend0 Google account. Setup steps: tools/backend/SETUP.md
 *
 * What it stores, all in the Drive folder "Claude Games backend":
 *   captures/<game-id>/   shared screenshots and GIFs, one folder per game (public, shown on the hub)
 *   captures/_pending/    uploads waiting for approval (only used when AUTO_APPROVE_CAPTURES = false)
 *   "Claude Games data"   one spreadsheet, one tab per kind of data, every row tagged with its game:
 *                         usage, feedback, suggestions, votes, captures, summary
 *
 * Endpoints (games and the hub call these; formats in BACKEND.md):
 *   POST {action:"capture", game, version, data:"data:image/...;base64,..."}   (no action + data = capture, older format)
 *   POST {action:"usage", game, version, session, platform, data:{...}}
 *   POST {action:"feedback", game, version, text, platform}
 *   POST {action:"suggest", name, text, platforms}
 *   POST {action:"vote", kind:"vouch"|"interest"|"rate", id, session[, value: 2|1|-1|-2 for rate]}
 *   GET  ?action=captures[&game=<id>][&limit=N]   -> {items:[{game,url,type,created}]}   (default action)
 *   GET  ?action=votes                             -> {votes:{<id>:{vouch:n, interest:n}}}
 *   GET  ?action=ping                              -> {ok:true, version}
 *   GET  ?action=export&key=<READ_KEY>&type=usage|feedback|suggestions|votes|captures[&since=ISO]
 *                                                  -> {rows:[...]}   (private, for Claude's analysis)
 * POSTs must use Content-Type text/plain (avoids the browser's CORS preflight, which Apps Script can't answer).
 */
var BACKEND_VERSION = '1.0.0';
var ROOT_NAME = 'Claude Games backend';
var SHEET_NAME = 'Claude Games data';

// ---- Settings Wes can change ----
var AUTO_APPROVE_CAPTURES = true;   // false = captures wait in captures/_pending until you drag them into captures/<game>
var MAX_CAPTURE_BYTES = 2 * 1024 * 1024;   // 2 MB per picture or GIF
var DAILY_LIMITS = { capture: 300, usage: 20000, feedback: 1000, suggest: 300, vote: 5000 }; // whole site, per day (UTC)

var CAPTURE_TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' };
var TABS = {
  usage:       ['time', 'game', 'version', 'session', 'platform', 'data'],
  feedback:    ['time', 'game', 'version', 'platform', 'text', 'status'],
  suggestions: ['time', 'id', 'name', 'text', 'platforms', 'source', 'status'],
  votes:       ['time', 'kind', 'id', 'session', 'value'],
  captures:    ['time', 'game', 'version', 'type', 'bytes', 'fileId', 'status']
};

// ---------- run once from the editor ----------
function setup() {
  var root = root_(), ss = sheet_();
  capturesRoot_(); pending_();
  Object.keys(TABS).forEach(function (t) { tab_(t); });
  var sum = ss.getSheetByName('summary') || ss.insertSheet('summary');
  sum.clear();
  sum.getRange('A1').setValue('Plays per game (usage rows)');
  sum.getRange('A2').setFormula('=QUERY(usage!A:F,"select B, count(A) where B is not null group by B label count(A) \'rows\'",1)');
  sum.getRange('D1').setValue('Feedback per game');
  sum.getRange('D2').setFormula('=QUERY(feedback!A:F,"select B, count(A) where B is not null group by B label count(A) \'messages\'",1)');
  sum.getRange('G1').setValue('Votes per idea');
  sum.getRange('G2').setFormula('=QUERY(votes!A:D,"select C, count(A) where C is not null group by C pivot B",1)');
  var def = ss.getSheetByName('Sheet1'); if (def && ss.getSheets().length > 1) ss.deleteSheet(def);
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('READ_KEY')) props.setProperty('READ_KEY', Utilities.getUuid().replace(/-/g, ''));
  Logger.log('Folder: ' + root.getUrl());
  Logger.log('Spreadsheet: ' + ss.getUrl());
  Logger.log('READ KEY (send this to Claude, keep it private): ' + props.getProperty('READ_KEY'));
}

// ---------- storage helpers ----------
function child_(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function root_() {
  var id = PropertiesService.getScriptProperties().getProperty('ROOT_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var it = DriveApp.getFoldersByName(ROOT_NAME), f = it.hasNext() ? it.next() : DriveApp.createFolder(ROOT_NAME);
  PropertiesService.getScriptProperties().setProperty('ROOT_ID', f.getId());
  return f;
}
function capturesRoot_() { return child_(root_(), 'captures'); }
function pending_() { return child_(capturesRoot_(), '_pending'); }
function sheet_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  var ss = SpreadsheetApp.create(SHEET_NAME);
  DriveApp.getFileById(ss.getId()).moveTo(root_());
  props.setProperty('SHEET_ID', ss.getId());
  return ss;
}
function tab_(name) {
  var ss = sheet_(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(TABS[name]); sh.setFrozenRows(1); }
  return sh;
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function now_() { return new Date().toISOString(); }
function gameId_(s) { s = String(s || ''); return /^[a-z0-9-]{1,40}$/.test(s) ? s : ''; }
function ver_(s) { return String(s || '').replace(/[^0-9a-zA-Z.\-]/g, '').slice(0, 16); }
function word_(s, n) { return String(s || '').replace(/[^0-9a-zA-Z_\-]/g, '').slice(0, n || 40); }
// Plain text only: strip control characters, cap length, and stop spreadsheet formulas (=, +, -, @).
function text_(s, n) {
  s = String(s || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, n);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
// Whole-site daily counter per kind of request; false once today's limit is reached.
function allow_(kind) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var props = PropertiesService.getScriptProperties();
    var key = 'n_' + kind + '_' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMdd');
    var n = Number(props.getProperty(key) || 0);
    if (n >= DAILY_LIMITS[kind]) return false;
    props.setProperty(key, String(n + 1));
    return true;
  } finally { lock.releaseLock(); }
}

// ---------- POST ----------
function doPost(e) {
  try {
    var b = JSON.parse(e.postData.contents);
    var action = b.action || (b.data && typeof b.data === 'string' ? 'capture' : '');
    var fn = { capture: capture_, usage: usage_, feedback: feedback_, suggest: suggest_, vote: vote_ }[action];
    if (!fn) return json_({ ok: false, error: 'unknown action' });
    if (!allow_(action)) return json_({ ok: false, error: 'daily limit reached' });
    return json_(fn(b));
  } catch (err) {
    return json_({ ok: false, error: 'server error' });
  }
}

function capture_(b) {
  var game = gameId_(b.game);
  if (!game) return { ok: false, error: 'bad game id' };
  var m = String(b.data || '').match(/^data:(image\/(?:png|jpeg|gif|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return { ok: false, error: 'not an image' };
  var bytes = Utilities.base64Decode(m[2]);
  if (bytes.length > MAX_CAPTURE_BYTES) return { ok: false, error: 'too big' };
  var ver = ver_(b.version);
  var name = game + '__' + (ver || 'v') + '__' + now_().replace(/[:.]/g, '-') + '.' + CAPTURE_TYPES[m[1]];
  var folder = AUTO_APPROVE_CAPTURES ? child_(capturesRoot_(), game) : pending_();
  var file = folder.createFile(Utilities.newBlob(bytes, m[1], name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  tab_('captures').appendRow([now_(), game, ver, m[1], bytes.length, file.getId(), AUTO_APPROVE_CAPTURES ? 'live' : 'pending']);
  CacheService.getScriptCache().remove('captures');
  return { ok: true, pending: !AUTO_APPROVE_CAPTURES };
}

function usage_(b) {
  var game = gameId_(b.game);
  if (!game) return { ok: false, error: 'bad game id' };
  var data = JSON.stringify(b.data || {});
  if (data.length > 40000) return { ok: false, error: 'too big' };
  tab_('usage').appendRow([now_(), game, ver_(b.version), word_(b.session, 40), word_(b.platform, 20), data]);
  return { ok: true };
}

function feedback_(b) {
  var game = gameId_(b.game);   // use "hub" for feedback about the hub itself
  var text = text_(b.text, 2000);
  if (!game) return { ok: false, error: 'bad game id' };
  if (text.length < 2) return { ok: false, error: 'empty' };
  tab_('feedback').appendRow([now_(), game, ver_(b.version), word_(b.platform, 20), text, 'new']);
  return { ok: true };
}

function suggest_(b) {
  var name = text_(b.name, 60), text = text_(b.text, 1500);
  if (name.length < 2) return { ok: false, error: 'needs a name' };
  var id = 'sug-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) + '-' +
    Utilities.getUuid().slice(0, 4);
  var plats = [].concat(b.platforms || []).map(function (p) { return word_(p, 10); }).join(',');
  tab_('suggestions').appendRow([now_(), id, name, text, plats, 'human', 'new']);
  return { ok: true, id: id };
}

function vote_(b) {
  var kind = b.kind === 'vouch' ? 'vouch' : b.kind === 'interest' ? 'interest' : b.kind === 'rate' ? 'rate' : '';
  var value = kind === 'rate' ? Number(b.value) : '';
  if (kind === 'rate' && [2, 1, -1, -2].indexOf(value) < 0) return { ok: false, error: 'bad rating' };
  var id = word_(b.id, 60), session = word_(b.session, 40);
  if (!kind || !id) return { ok: false, error: 'bad vote' };
  var cache = CacheService.getScriptCache(), k = 'v_' + kind + id + session + value;
  if (session && cache.get(k)) return { ok: true, repeat: true };   // same browser voting again within 6 h
  if (session) cache.put(k, '1', 21600);
  tab_('votes').appendRow([now_(), kind, id, session, value]);
  cache.remove('votes');
  return { ok: true };
}

// ---------- GET ----------
function doGet(e) {
  var p = (e && e.parameter) || {}, action = p.action || 'captures';
  try {
    if (action === 'captures') return json_(listCaptures_(gameId_(p.game), Math.min(300, Number(p.limit) || 120)));
    if (action === 'votes') return json_(votes_());
    if (action === 'ping') return json_({ ok: true, version: BACKEND_VERSION });
    if (action === 'export') return json_(export_(p));
    return json_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json_({ ok: false, error: 'server error' });
  }
}

function listCaptures_(game, limit) {
  var cache = CacheService.getScriptCache(), all = cache.get('captures');
  if (!all) {
    var out = [], games = capturesRoot_().getFolders();
    while (games.hasNext()) {
      var g = games.next(), gid = g.getName();
      if (gid.charAt(0) === '_') continue;   // skip _pending
      var files = g.getFiles();
      while (files.hasNext()) {
        var f = files.next(), gif = f.getMimeType() === 'image/gif';
        out.push({ game: gid, created: f.getDateCreated().toISOString(), type: f.getMimeType(),
          url: 'https://lh3.googleusercontent.com/d/' + f.getId() + (gif ? '' : '=w800') });
      }
    }
    out.sort(function (a, b) { return a.created < b.created ? 1 : -1; });
    all = JSON.stringify(out.slice(0, 1000));
    cache.put('captures', all, 300);   // 5 minutes
  }
  var items = JSON.parse(all).filter(function (x) { return !game || x.game === game; }).slice(0, limit);
  return { items: items };
}

function votes_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('votes');
  if (hit) return JSON.parse(hit);
  var rows = tab_('votes').getDataRange().getValues().slice(1), out = {};
  rows.forEach(function (r) {
    var id = String(r[2]); out[id] = out[id] || { vouch: 0, interest: 0, rate: { '2': 0, '1': 0, '-1': 0, '-2': 0 }, score: 0 };
    if (r[1] === 'vouch' || r[1] === 'interest') out[id][r[1]]++;
  });
  // ratings: only each browser session's latest rating per item counts; old vouches count as a thumbs up (+1)
  var latest = {};
  rows.forEach(function (r) { if (r[1] === 'rate') latest[String(r[2]) + '|' + String(r[3] || Math.random())] = Number(r[4]); });
  Object.keys(latest).forEach(function (k) { var id = k.split('|')[0], v = latest[k]; if (out[id] && out[id].rate[String(v)] !== undefined) out[id].rate[String(v)]++; });
  Object.keys(out).forEach(function (id) { var o = out[id]; o.rate['1'] += o.vouch; o.score = 2 * o.rate['2'] + o.rate['1'] - o.rate['-1'] - 2 * o.rate['-2']; });
  var res = { votes: out };
  cache.put('votes', JSON.stringify(res), 300);
  return res;
}

function export_(p) {
  var key = PropertiesService.getScriptProperties().getProperty('READ_KEY');
  if (!key || p.key !== key) return { ok: false, error: 'bad key' };
  var type = p.type;
  if (!TABS[type]) return { ok: false, error: 'bad type' };
  var since = p.since || '', values = tab_(type).getDataRange().getValues(), head = values.shift(), rows = [];
  values.forEach(function (r) {
    var o = {};
    head.forEach(function (h, i) { o[h] = r[i] instanceof Date ? r[i].toISOString() : r[i]; });
    if (!since || String(o.time) > since) rows.push(o);
  });
  return { ok: true, type: type, count: rows.length, rows: rows };
}

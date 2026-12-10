/**
 * Claude Games: player captures -> your Google Drive.
 * Paste this whole file into a new Google Apps Script project, then Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone). Copy the web app URL and send it to Claude.
 *
 * Games POST a picture here; it is saved in the Drive folder "Claude Games captures".
 * The hub GETs the list to fill its scrolling banner.
 * To remove a picture: delete it in Drive. To switch to approving each one first, set AUTO_APPROVE = false
 * (new uploads then wait in the "pending" subfolder; drag a file into the main folder to approve it).
 */
var FOLDER_NAME = 'Claude Games captures';
var AUTO_APPROVE = true;          // false = you approve each upload by moving it out of "pending"
var MAX_BYTES = 2 * 1024 * 1024;  // 2 MB per picture
var MAX_PER_DAY = 300;            // whole-site daily limit, stops floods
var TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' };

function folder_() {
  var it = DriveApp.getFoldersByName(FOLDER_NAME);
  var f = it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
  return f;
}
function pending_() {
  var root = folder_(), it = root.getFoldersByName('pending');
  return it.hasNext() ? it.next() : root.createFolder('pending');
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var b = JSON.parse(e.postData.contents);   // games send Content-Type text/plain to avoid CORS preflight
    var game = String(b.game || '');
    if (!/^[a-z0-9-]{1,40}$/.test(game)) return json_({ ok: false, error: 'bad game id' });
    var m = String(b.data || '').match(/^data:(image\/(?:png|jpeg|gif|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!m) return json_({ ok: false, error: 'not an image' });
    var bytes = Utilities.base64Decode(m[2]);
    if (bytes.length > MAX_BYTES) return json_({ ok: false, error: 'too big' });
    var props = PropertiesService.getScriptProperties(), day = Utilities.formatDate(new Date(), 'UTC', 'yyyyMMdd');
    var n = Number(props.getProperty('count_' + day) || 0);
    if (n >= MAX_PER_DAY) return json_({ ok: false, error: 'daily limit reached' });
    props.setProperty('count_' + day, String(n + 1));
    var ver = String(b.version || '').replace(/[^0-9a-zA-Z.\-]/g, '').slice(0, 16);
    var name = game + '__' + (ver || 'v') + '__' + new Date().toISOString().replace(/[:.]/g, '-') + '.' + TYPES[m[1]];
    var file = (AUTO_APPROVE ? folder_() : pending_()).createFile(Utilities.newBlob(bytes, m[1], name));
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    CacheService.getScriptCache().remove('list');
    return json_({ ok: true, pending: !AUTO_APPROVE });
  } catch (err) {
    return json_({ ok: false, error: 'server error' });
  }
}

function doGet(e) {
  var game = (e && e.parameter && e.parameter.game) || '';
  var limit = Math.min(300, Number((e && e.parameter && e.parameter.limit) || 120));
  var cache = CacheService.getScriptCache(), all = cache.get('list');
  if (!all) {
    var out = [], files = folder_().getFiles();
    while (files.hasNext()) {
      var f = files.next(), nm = f.getName(), g = nm.split('__')[0], gif = f.getMimeType() === 'image/gif';
      out.push({ game: g, created: f.getDateCreated().toISOString(), type: f.getMimeType(),
        url: 'https://lh3.googleusercontent.com/d/' + f.getId() + (gif ? '' : '=w800') });
    }
    out.sort(function (a, b) { return a.created < b.created ? 1 : -1; });
    all = JSON.stringify(out.slice(0, 1000));
    cache.put('list', all, 300);   // 5 minutes
  }
  var items = JSON.parse(all).filter(function (x) { return !game || x.game === game; }).slice(0, limit);
  return json_({ items: items });
}

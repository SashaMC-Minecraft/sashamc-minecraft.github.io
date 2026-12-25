const STATE = {
  version: 'java',
  cmdType: 'tellraw',
  selector: '@a',
  selectorParams: {},
  components: [],
  activeComp: 0,
  outTab: 'command'
};
let COMP_ID = 0;

const COLORS = [
  { code: '0', name: '黑', hex: '#000000' }, { code: '1', name: '深蓝', hex: '#0000AA' },
  { code: '2', name: '深绿', hex: '#00AA00' }, { code: '3', name: '深青', hex: '#00AAAA' },
  { code: '4', name: '深红', hex: '#AA0000' }, { code: '5', name: '深紫', hex: '#AA00AA' },
  { code: '6', name: '金', hex: '#FFAA00' }, { code: '7', name: '灰', hex: '#AAAAAA' },
  { code: '8', name: '深灰', hex: '#555555' }, { code: '9', name: '蓝', hex: '#5555FF' },
  { code: 'a', name: '绿', hex: '#55FF55' }, { code: 'b', name: '青', hex: '#55FFFF' },
  { code: 'c', name: '红', hex: '#FF5555' }, { code: 'd', name: '粉', hex: '#FF55FF' },
  { code: 'e', name: '黄', hex: '#FFFF55' }, { code: 'f', name: '白', hex: '#FFFFFF' }
];
const NAMED = {
  black: '0', dark_blue: '1', dark_green: '2', dark_aqua: '3', dark_red: '4', dark_purple: '5',
  gold: '6', gray: '7', dark_gray: '8', blue: '9', green: 'a', aqua: 'b', red: 'c', light_purple: 'd', yellow: 'e', white: 'f'
};
const FORMATS = [{ k: 'bold', c: 'l' }, { k: 'italic', c: 'o' }, { k: 'underlined', c: 'n' }, { k: 'strikethrough', c: 'm' }, { k: 'obfuscated', c: 'k' }];

const GRADIENTS = [
  { id: 'none', name: '无', stops: [] },
  { id: 'rainbow', name: '彩虹', stops: ['c', '6', 'e', 'a', 'b', '3', 'd'] },
  { id: 'fire', name: '火焰', stops: ['4', 'c', '6', 'e'] },
  { id: 'ice', name: '寒冰', stops: ['f', 'b', '3', '1'] },
  { id: 'nature', name: '自然', stops: ['2', 'a', 'e', 'f'] },
  { id: 'sky', name: '天空', stops: ['1', '3', 'b', 'f'] },
  { id: 'candy', name: '糖果', stops: ['d', 'e', 'f', 'b'] },
  { id: 'gold', name: '黄金', stops: ['8', '6', 'e', 'f', 'e', '6'] },
  { id: 'rarity', name: '稀有度', stops: ['f', 'e', 'a', 'b', 'd', '5'] },
  { id: 'neon', name: '霓虹', stops: ['b', 'd', 'a', 'e'] },
  { id: 'blood', name: '血色', stops: ['8', '4', 'c', 'f'] },
  { id: 'matrix', name: '矩阵', stops: ['0', '2', 'a', 'f'] }
];
const RANDOM_POOL = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'a', 'b', 'c', 'd', 'e', 'f'];
const OBF_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*?/\\<>[]{}';
let _obfTick = 0, _obfTimer = null;

function obfRand(n) { let s = ''; for (let i = 0; i < n; i++) s += OBF_CHARS[Math.floor(Math.random() * OBF_CHARS.length)]; return s; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function gradColorAt(stops, t) {
  if (!stops || !stops.length) return '';
  if (stops.length === 1) return stops[0];
  const n = stops.length - 1;
  let x = Math.max(0, Math.min(1, t)) * n;
  const i = Math.min(Math.floor(x), n - 1);
  return stops[x === n ? n : i];
}
function expandSpecial(raw, opt) {
  opt = opt || {};
  const mode = opt.mode || 'none';
  const chars = Array.from(raw);
  const out = [];
  if (mode === 'random') {
    let h = hashStr(raw + (opt.seed || ''));
    chars.forEach(ch => {
      h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619);
      out.push({ t: ch, code: RANDOM_POOL[(h >>> 0) % RANDOM_POOL.length], obf: !!opt.obf });
    });
    return out;
  }
  if (mode === 'obfhold') {
    const hold = Math.max(0, opt.hold | 0);
    const obfLen = Math.max(0, chars.length - hold);
    if (hold > 0) out.push({ t: chars.slice(0, hold).join(''), code: opt.color || '', obf: false });
    if (obfLen > 0) out.push({ t: '__OBF__' + obfLen, code: opt.color || '', obf: true });
    return out;
  }
  if (mode === 'gradient' || mode === 'rainbow') {
    const g = GRADIENTS.find(x => x.id === (opt.grad || 'rainbow')) || GRADIENTS[1];
    const stops = g.stops.length ? g.stops : GRADIENTS[1].stops;
    const total = Math.max(1, chars.length - 1);
    chars.forEach((ch, i) => out.push({ t: ch, code: gradColorAt(stops, i / total), obf: !!opt.obf }));
    return out;
  }
  out.push({ t: raw, code: opt.color || '', obf: !!opt.obf });
  return out;
}

const SELECTORS = [
  { v: '@a', d: '所有玩家' }, { v: '@p', d: '最近玩家' }, { v: '@r', d: '随机玩家' },
  { v: '@e', d: '所有实体' }, { v: '@s', d: '执行者' }, { v: 'custom', d: '自定义...' }
];
const SEL_PARAMS = [
  { k: 'x', t: 'number', d: '坐标X', java: 1, be: 1 }, { k: 'y', t: 'number', d: '坐标Y', java: 1, be: 1 }, { k: 'z', t: 'number', d: '坐标Z', java: 1, be: 1 },
  { k: 'dx', t: 'number', d: '区域DX', java: 1, be: 1 }, { k: 'dy', t: 'number', d: '区域DY', java: 1, be: 1 }, { k: 'dz', t: 'number', d: '区域DZ', java: 1, be: 1 },
  { k: 'r', t: 'number', d: '最大半径', java: 1, be: 1 }, { k: 'rm', t: 'number', d: '最小半径', java: 1, be: 0 },
  { k: 'type', t: 'text', d: '实体类型', java: 1, be: 1 }, { k: 'name', t: 'text', d: '名称', java: 1, be: 1 },
  { k: 'tag', t: 'text', d: '标签tag', java: 1, be: 0 }, { k: 'team', t: 'text', d: '队伍', java: 1, be: 0 },
  { k: 'limit', t: 'number', d: '数量限制', java: 1, be: 1 }, { k: 'sort', t: 'text', d: '排序', java: 1, be: 0 },
  { k: 'gamemode', t: 'text', d: '游戏模式', java: 1, be: 0 }, { k: 'level', t: 'range', d: '等级', java: 1, be: 0 },
  { k: 'rx', t: 'number', d: '最大俯仰X', java: 1, be: 0 }, { k: 'rxm', t: 'number', d: '最小俯仰X', java: 1, be: 0 },
  { k: 'ry', t: 'number', d: '最大朝向Y', java: 1, be: 0 }, { k: 'rym', t: 'number', d: '最小朝向Y', java: 1, be: 0 }
];

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
function newComp(text = '') {
  return {
    id: ++COMP_ID, text: text, color: '', fmt: { bold: false, italic: false, underlined: false, strikethrough: false, obfuscated: false },
    hover: null, click: null, insert: '', extra: false,
    sp: { mode: 'none', grad: 'rainbow', hold: 0, obf: false }
  };
}
function spOf(c) { return (c && c.sp) || { mode: 'none', grad: 'rainbow', hold: 0, obf: false }; }

function parseSectionCodes(text, baseColor = {}, baseFmt = {}) {
  const segs = [];
  let color = baseColor.code || '', fmt = Object.assign({}, baseFmt);
  let cur = '';
  const push = () => { if (cur) { segs.push({ text: cur, color: color, fmt: Object.assign({}, fmt) }); cur = ''; } };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '§' && i + 1 < text.length) {
      const c = text[++i].toLowerCase();
      push();
      if (c === 'r') { color = ''; fmt = {}; }
      else if (NAMED[c] !== undefined) { color = c; }
      else if (c === 'l') fmt.bold = true;
      else if (c === 'o') fmt.italic = true;
      else if (c === 'n') fmt.underlined = true;
      else if (c === 'm') fmt.strikethrough = true;
      else if (c === 'k') fmt.obfuscated = true;
    } else { cur += ch; }
  }
  push();
  return segs;
}
function colorToJava(c) {
  if (!c) return null;
  return NAMED[c] || c;
}
function applySpecialText(c, opt) {
  const sp = spOf(c);
  const mode = sp.mode || 'none';
  if (mode === 'none' && !sp.obf) return c.text || '';
  const expanded = expandSpecial(c.text || '', {
    mode: mode, grad: sp.grad, hold: sp.hold, obf: sp.obf, color: c.color || ''
  });
  let out = '';
  expanded.forEach(seg => {
    if (seg.obf) {
      const n = parseInt((seg.t || '').replace('__OBF__', ''), 10) || 0;
      const body = opt && opt.obfLive ? obfRand(n) : '\u200b'.repeat(0) + ' '.repeat(n);
      out += '§' + (seg.code || c.color || 'f') + '§k' + body;
    } else {
      out += (seg.code ? '§' + seg.code : '') + seg.t;
    }
  });
  return out;
}
function compTextForExport(c) { return applySpecialText(c, { obfLive: false }); }
function compTextForPreview(c, live) { return applySpecialText(c, { obfLive: !!live }); }

function buildJavaComponent(c) {
  const raw = compTextForExport(c);
  const segs = parseSectionCodes(raw, { code: c.color || '' }, c.fmt || {});
  const out = [];
  segs.forEach(s => {
    const o = {};
    if (s.text) o.text = s.text;
    const col = colorToJava(s.color);
    if (col) o.color = col;
    if (s.fmt) {
      if (s.fmt.bold) o.bold = true;
      if (s.fmt.italic) o.italic = true;
      if (s.fmt.underlined) o.underlined = true;
      if (s.fmt.strikethrough) o.strikethrough = true;
      if (s.fmt.obfuscated) o.obfuscated = true;
    }
    if (c.hover && c.hover.action && c.hover.value) o.hoverEvent = { action: c.hover.action, value: c.hover.value };
    if (c.click && c.click.action && c.click.value) o.clickEvent = { action: c.click.action, value: c.click.value };
    if (c.insert) o.insertion = c.insert;
    out.push(o);
  });
  if (c.extra) return out;
  return out.length === 1 ? out[0] : { text: '', extra: out };
}
function buildBedrockComponent(c) {
  const raw = compTextForExport(c).replace(/§/g, '§');
  return { text: raw };
}
function buildBedrockComponentLive(c) {
  const raw = compTextForPreview(c, true);
  return { text: raw };
}
function generateJSON() {
  const arr = STATE.components.map(c => STATE.version === 'bedrock' ? buildBedrockComponent(c) : buildJavaComponent(c));
  if (STATE.version === 'bedrock') {
    return JSON.stringify({ rawtext: arr }, null, 2);
  }
  return JSON.stringify(arr, null, 2);
}
function generateCommand() {
  const json = generateJSON();
  const t = STATE.cmdType;
  const sel = buildSelectorString();
  if (STATE.version === 'bedrock') {
    if (t === 'titleraw') return 'titleraw ' + sel + ' title ' + json;
    return 'tellraw ' + sel + ' ' + json;
  }
  if (t === 'tellraw') return 'tellraw ' + sel + ' ' + json;
  if (t === 'title') return 'title ' + sel + ' title ' + json;
  if (t === 'subtitle') return 'title ' + sel + ' subtitle ' + json;
  if (t === 'actionbar') return 'title ' + sel + ' actionbar ' + json;
  if (t === 'bossbar') return 'bossbar set <id> name ' + json;
  return 'tellraw ' + sel + ' ' + json;
}
function generateRawtext() {
  const arr = STATE.components.map(c => buildBedrockComponent(c));
  return JSON.stringify({ rawtext: arr }, null, 2);
}

const PV = { mode: 'final', showCodes: false };
function buildFinalText() {
  return STATE.components.map(c => {
    const raw = compTextForExport(c);
    return raw;
  }).join('');
}
function wrapMCLines(text) {
  const maxW = 320;
  const measure = document.getElementById('pvMeasure');
  const lines = [];
  const paragraphs = text.split('\n');
  paragraphs.forEach(p => {
    let line = '';
    for (const ch of Array.from(p)) {
      const test = line + ch;
      if (measure) {
        measure.textContent = test;
        if (measure.getBoundingClientRect().width > maxW && line) { lines.push(line); line = ch; }
        else line = test;
      } else {
        if (line.length * 8 > maxW && line) { lines.push(line); line = ch; }
        else line = test;
      }
    }
    lines.push(line);
  });
  return lines;
}

function parseCustomSelector(str) {
  str = (str || '').trim();
  const res = { base: '@a', type: 'a', params: {}, unknown: [], nameOnly: false, err: '' };
  if (!str) { res.err = '输入为空'; return res; }
  if (str[0] !== '@') {
    res.base = str; res.type = 'name'; res.nameOnly = true;
    return res;
  }
  const m = /^@([apesr])\b/.exec(str);
  if (!m) { res.base = str; res.type = '?'; res.err = '未知选择器类型（应为 @a @p @r @e @s）'; return res; }
  res.type = m[1];
  res.base = '@' + m[1];
  const rest = str.slice(m[0].length).trim();
  const inner = rest.startsWith('[') && rest.endsWith(']') ? rest.slice(1, -1) : rest.replace(/^\[|\]$/g, '');
  if (inner.trim()) {
    const parts = splitArgs(inner);
    parts.forEach(pair => {
      const eq = pair.indexOf('=');
      if (eq < 0) { res.unknown.push(pair); return; }
      const k = pair.slice(0, eq).trim();
      let v = pair.slice(eq + 1).trim();
      if (v.length >= 2 && v[0] === '"' && v[v.length - 1] === '"') v = v.slice(1, -1);
      if (!k) { res.unknown.push(pair); return; }
      const meta = SEL_PARAMS.find(p => p.k === k);
      if (!meta) res.unknown.push(k + '=' + v);
      else res.params[k] = v;
    });
  }
  return res;
}
function splitArgs(s) {
  const out = [];
  let cur = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '"') { q = !q; cur += ch; }
    else if (ch === ',' && !q) { if (cur.trim()) out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function buildSelectorString() {
  if (STATE.selector === 'custom') {
    let s = '@' + (STATE.csBaseType || 'a');
    const keys = Object.keys(STATE.selectorParams || {});
    if (keys.length) {
      s += '[' + keys.map(k => k + '=' + STATE.selectorParams[k]).join(',') + ']';
    }
    return s;
  }
  let s = STATE.selector;
  const params = STATE.selectorParams || {};
  const keys = Object.keys(params);
  if (!keys.length) return s;
  const isBE = STATE.version === 'bedrock';
  const valid = keys.filter(k => {
    const meta = SEL_PARAMS.find(p => p.k === k);
    if (!meta) return true;
    return isBE ? meta.be : meta.java;
  });
  if (!valid.length) return s;
  return s + '[' + valid.map(k => k + '=' + params[k]).join(',') + ']';
}
function escapeHtml(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

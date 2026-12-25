const CS = { ver: null, sync: true };
function csVersion() { return CS.ver || STATE.version; }
function csIsBE() { return csVersion() === 'bedrock'; }
function csVerLabel() { return csIsBE() ? '基岩版' : 'Java版'; }

function toast(t) {
  const el = $('#toast'); el.textContent = t; el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 1400);
}

function initUI() {
  $$('#verSeg button').forEach(b => b.onclick = () => {
    STATE.version = b.dataset.ver;
    $$('#verSeg button').forEach(x => x.classList.toggle('active', x === b));
    if (STATE.version === 'bedrock' && !['tellraw', 'titleraw'].includes(STATE.cmdType)) {
      STATE.cmdType = 'tellraw'; $('#cmdType').value = 'tellraw';
    }
    buildSelectorBuilder(); renderAll();
  });
  $('#cmdType').onchange = e => {
    STATE.cmdType = e.target.value;
    if (STATE.version === 'bedrock' && !['tellraw', 'titleraw'].includes(STATE.cmdType)) { STATE.cmdType = 'tellraw'; e.target.value = 'tellraw'; }
    renderAll();
  };
  const sp = $('#selPreset');
  SELECTORS.forEach(s => { const o = document.createElement('option'); o.value = s.v; o.textContent = s.v + ' — ' + s.d; sp.appendChild(o); });
  sp.onchange = e => {
    if (e.target.value === 'custom') { e.target.value = STATE.selector; openCustomSelectorModal(); }
    else { STATE.selector = e.target.value; STATE.selectorParams = {}; buildSelectorBuilder(); renderAll(); }
  };
  const cp = $('#colorPanel');
  COLORS.forEach(c => {
    const d = document.createElement('div'); d.className = 'cw'; d.style.background = c.hex; d.title = '§' + c.code + ' ' + c.name;
    d.onclick = () => applyColor(c.code); cp.appendChild(d);
  });
  const reset = document.createElement('div');
  reset.className = 'cw'; reset.style.background = 'linear-gradient(135deg,#000 50%,#fff 50%)'; reset.title = '重置(§r)';
  reset.onclick = () => applyColor(''); cp.appendChild(reset);
  $$('#fmtPanel .fmt-btn').forEach(b => b.onclick = () => toggleFmt(b.dataset.fmt));
  initSpecialPanel();
  $('#addComp').onclick = () => { STATE.components.push(newComp()); STATE.activeComp = STATE.components.length - 1; renderComps(); renderAll(); };
  $('#addNewline').onclick = () => { STATE.components.push(newComp('\n')); STATE.activeComp = STATE.components.length - 1; renderComps(); renderAll(); };
  $$('#outTabs .tab').forEach(t => t.onclick = () => { STATE.outTab = t.dataset.out; $$('#outTabs .tab').forEach(x => x.classList.toggle('active', x === t)); renderOutput(); });
  $$('#pvTabs .tab').forEach(t => {
    PV.mode = t.dataset.pv;
    $$('#pvTabs .tab').forEach(x => x.classList.toggle('active', x === t));
    $('#preview').style.display = PV.mode === 'visual' ? 'block' : 'none';
    $('#previewFinal').style.display = PV.mode === 'final' ? 'block' : 'none';
    renderPreview();
  });
  const pvCopy = $('#pvCopy'), pvCopyEsc = $('#pvCopyEsc'), pvToggle = $('#pvToggleCodes');
  if (pvCopy) pvCopy.onclick = () => copyText(buildFinalText(), '已复制最终输出字符');
  if (pvCopyEsc) pvCopyEsc.onclick = () => copyText(buildFinalText().replace(/§/g, '\\u00a7'), '已复制转义文本（\\u00a7）');
  if (pvToggle) pvToggle.onclick = () => { PV.showCodes = !PV.showCodes; pvToggle.classList.toggle('active', PV.showCodes); renderPreview(); };
  $('#copyBtn').onclick = () => copyText($('#output').textContent, '已复制');
  $('#copyAllBtn').onclick = () => copyAll();
  const doRefresh = () => {
    const icons = [$('#refreshIcon'), $('.refreshIcon2')];
    icons.forEach(ic => { if (ic) { ic.classList.remove('spinning'); void ic.offsetWidth; ic.classList.add('spinning'); } });
    buildSelectorBuilder(); renderCustomVerSwitch(); renderComps(); syncSpecialPanel(); renderAll();
    toast('已刷新所有输出');
  };
  const rb = $('#refreshBtn'); if (rb) rb.onclick = doRefresh;
  const rb2 = $('#refreshBtn2'); if (rb2) rb2.onclick = doRefresh;
  window.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'r' || e.key === 'R')) { e.preventDefault(); doRefresh(); }
  });
  document.addEventListener('input', e => { if (e.target.id === 'customSelInput') parseCustomSelectorLive(); });
  ['customSelInput'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); applyCustomSelector(); } });
  });
  $('#customSelSync').onclick = () => { CS.sync = !CS.sync; if (CS.sync) CS.ver = null; renderCustomVerSwitch(); parseCustomSelectorLive(); };
  $$('#customSelVerSwitch button').forEach(b => b.onclick = () => { CS.sync = false; CS.ver = b.dataset.ver; renderCustomVerSwitch(); parseCustomSelectorLive(); });
  $('#customSelClose').onclick = closeCustomSelectorModal;
  $('#customSelCancel').onclick = closeCustomSelectorModal;
  $('#customSelApply').onclick = applyCustomSelector;
  $$('[data-snip]').forEach(b => b.onclick = () => loadSnippet(b.dataset.snip));
  $('#clearAll').onclick = () => { STATE.components = [newComp()]; STATE.activeComp = 0; renderComps(); renderAll(); toast('已清空'); };
  if (STATE.components.length === 0) STATE.components.push(newComp());
  renderComps(); renderAll();
}

function buildSelectorBuilder() {
  const box = $('#selectorBuilder');
  if (!box) return;
  if (STATE.selector === 'custom') {
    box.innerHTML = '<div class="selector-builder">自定义选择器：<b id="selStrView">' + escapeHtml(buildSelectorString()) + '</b> · <button class="btn sm" id="editCustomSel">编辑/解析</button></div>';
    const ed = $('#editCustomSel'); if (ed) ed.onclick = openCustomSelectorModal;
    return;
  }
  let html = '<div class="selector-builder"><div class="row"><span class="small">当前：</span><b id="selStrView">' + escapeHtml(buildSelectorString()) + '</b>'
    + ' <button class="btn sm" id="toggleParamsBtn">编辑参数</button></div><div id="paramsBox" style="display:none;margin-top:8px">';
  SEL_PARAMS.forEach(p => {
    const supported = STATE.version === 'bedrock' ? p.be : p.java;
    html += '<div class="kv"><select data-pk="' + p.k + '" style="width:110px" title="' + p.d + '"><option value="">' + p.k + '</option></select>'
      + '<input type="text" data-pv="' + p.k + '" placeholder="' + p.d + (supported ? '' : '（当前版本不支持）') + '" value="' + escapeHtml(STATE.selectorParams[p.k] || '') + '" ' + (supported ? '' : 'disabled style="opacity:.5;text-decoration:line-through"') + '></div>';
  });
  html += '</div></div>';
  box.innerHTML = html;
  $('#toggleParamsBtn').onclick = () => toggleParams('#paramsBox');
  box.querySelectorAll('input[data-pv]').forEach(inp => {
    inp.oninput = () => {
      const k = inp.getAttribute('data-pv');
      if (inp.value === '') delete STATE.selectorParams[k]; else STATE.selectorParams[k] = inp.value;
      const v = $('#selStrView'); if (v) v.textContent = buildSelectorString();
      renderAll();
    };
  });
}
function toggleParams(sel) {
  const box = $(sel); if (!box) return;
  box.style.display = box.style.display === 'none' ? 'block' : 'none';
}
function refreshSelectorStr() {
  const v = $('#selStrView'); if (v) v.textContent = buildSelectorString();
}

function openCustomSelectorModal() {
  const mask = $('#customSelModal'); if (!mask) return;
  mask.classList.add('show');
  CS.sync = true; CS.ver = null;
  renderCustomVerSwitch();
  const ta = $('#customSelInput');
  const existing = (STATE.selector && STATE.selector !== 'custom') ? STATE.selector : '';
  const csParams = STATE.selectorParams || {};
  const paramStr = Object.keys(csParams).map(k => k + '=' + csParams[k]).join(',');
  ta.value = existing ? (existing + (paramStr ? '[' + paramStr + ']' : '')) : '';
  parseCustomSelectorLive();
  setTimeout(() => ta.focus(), 50);
}
function renderCustomVerSwitch() {
  const sw = $('#customSelVerSwitch'); if (!sw) return;
  const v = csVersion();
  sw.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.ver === v));
  const lbl = $('#customSelVer'); if (lbl) lbl.textContent = csVerLabel();
  const sync = $('#customSelSync');
  if (sync) sync.classList.toggle('on', !!CS.sync);
}
function closeCustomSelectorModal() { $('#customSelModal').classList.remove('show'); }
let _csTimer = null;
function parseCustomSelectorLive() {
  const ta = $('#customSelInput'); if (!ta) return;
  const raw = ta.value;
  const res = parseCustomSelector(raw);
  const box = $('#customSelResult');
  if (!raw.trim()) { box.style.display = 'none'; return; }
  box.style.display = 'block';
  $('#csrBase').textContent = res.base + (res.type === 'name' ? '（按名称）' : '');
  const pc = $('#csrParams'); pc.innerHTML = '';
  const isBE = csIsBE();
  Object.keys(res.params).forEach(k => {
    const meta = SEL_PARAMS.find(p => p.k === k);
    const supported = isBE ? (meta && meta.be) : (meta && meta.java);
    const chip = document.createElement('span');
    chip.className = 'pr-chip' + (supported ? '' : ' beoff');
    chip.innerHTML = '<b>' + escapeHtml(k) + '</b>=' + escapeHtml(res.params[k]);
    chip.title = (meta ? meta.d : k) + (supported ? '' : ' · 当前版本不支持，应用时忽略');
    pc.appendChild(chip);
  });
  res.unknown.forEach(u => {
    const chip = document.createElement('span');
    chip.className = 'pr-chip unknown';
    chip.textContent = u;
    chip.title = '未知参数';
    pc.appendChild(chip);
  });
  const err = $('#csrErr');
  err.textContent = res.err || '';
}
function applyCustomSelector() {
  const ta = $('#customSelInput');
  const res = parseCustomSelector(ta.value);
  if (res.err) { toast(res.err); return; }
  STATE.selector = 'custom';
  STATE.csBaseType = (res.type === 'name' || res.type === '?') ? 'a' : res.type;
  STATE.selectorParams = {};
  const isBE = csIsBE();
  Object.keys(res.params).forEach(k => {
    const meta = SEL_PARAMS.find(p => p.k === k);
    const supported = isBE ? (meta && meta.be) : (meta && meta.java);
    if (supported) STATE.selectorParams[k] = res.params[k];
  });
  if (res.nameOnly) { STATE.csName = res.base; }
  if (CS.ver && CS.ver !== STATE.version) {
    STATE.version = CS.ver;
    $$('#verSeg button').forEach(x => x.classList.toggle('active', x.dataset.ver === CS.ver));
    if (STATE.version === 'bedrock' && !['tellraw', 'titleraw'].includes(STATE.cmdType)) { STATE.cmdType = 'tellraw'; const ct = $('#cmdType'); if (ct) ct.value = 'tellraw'; }
  }
  const sp = $('#selPreset'); if (sp) sp.value = 'custom';
  closeCustomSelectorModal();
  buildSelectorBuilder(); renderAll();
  const pb = $('#paramsBox'); if (pb) pb.style.display = 'block';
  toast('已应用选择器');
}

function renderComps() {
  const list = $('#compList'); if (!list) return;
  list.innerHTML = '';
  STATE.components.forEach((c, i) => {
    const el = document.createElement('div');
    el.className = 'comp' + (i === STATE.activeComp ? ' active' : '');
    el.draggable = true;
    el.ondragstart = e => e.dataTransfer.setData('i', i);
    el.ondragover = e => e.preventDefault();
    el.ondrop = e => { const from = +e.dataTransfer.getData('i'); const arr = STATE.components; const[x] = arr.splice(from, 1); arr.splice(i, 0, x); STATE.activeComp = i; renderComps(); renderAll(); };
    const head = document.createElement('div'); head.className = 'comp-head';
    head.innerHTML = '<span class="idx">' + (i + 1) + '</span><span class="grip">⣿</span>';
    const ta = document.createElement('textarea'); ta.value = c.text; ta.placeholder = '文本…（可写 §a §l 等）';
    ta.onfocus = () => { STATE.activeComp = i; renderComps(); };
    ta.oninput = () => { c.text = ta.value; renderAll(); };
    const del = document.createElement('button'); del.className = 'icon-btn'; del.innerHTML = '×'; del.title = '删除';
    del.onclick = () => { STATE.components.splice(i, 1); if (STATE.activeComp >= STATE.components.length) STATE.activeComp = STATE.components.length - 1; renderComps(); renderAll(); };
    const up = document.createElement('button'); up.className = 'icon-btn'; up.innerHTML = '↑';
    up.onclick = () => { if (i > 0) { const a = STATE.components;[a[i - 1], a[i]] = [a[i], a[i - 1]]; STATE.activeComp = i - 1; renderComps(); renderAll(); } };
    const dn = document.createElement('button'); dn.className = 'icon-btn'; dn.innerHTML = '↓';
    dn.onclick = () => { const a = STATE.components; if (i < a.length - 1) {[a[i], a[i + 1]] = [a[i + 1], a[i]]; STATE.activeComp = i + 1; renderComps(); renderAll(); } };
    head.appendChild(ta); head.appendChild(up); head.appendChild(dn); head.appendChild(del);
    el.appendChild(head);
    const fmtRow = document.createElement('div'); fmtRow.className = 'row';
    FORMATS.forEach(f => {
      const lb = document.createElement('label'); lb.className = 'chk';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!c.fmt[f.k];
      cb.onchange = () => { c.fmt[f.k] = cb.checked; renderAll(); };
      lb.appendChild(cb); lb.appendChild(document.createTextNode(f.c === 'k' ? '§k混淆' : f.c === 'l' ? 'B' : f.c === 'o' ? 'I' : f.c === 'n' ? 'U' : f.c === 'm' ? 'S' : f.k));
      fmtRow.appendChild(lb);
    });
    const cs = document.createElement('select'); cs.style.width = '90px';
    cs.innerHTML = '<option value="">颜色</option>' + COLORS.map(x => '<option value="' + x.code + '"' + (c.color === x.code ? ' selected' : '') + '>§' + x.code + ' ' + x.name + '</option>').join('');
    cs.onchange = () => { c.color = cs.value; renderAll(); };
    fmtRow.appendChild(cs);
    el.appendChild(fmtRow);
    const det = document.createElement('details');
    const sum = document.createElement('summary'); sum.textContent = '悬停/点击/插入';
    det.appendChild(sum);
    const hv = document.createElement('select');
    hv.innerHTML = '<option value="">无悬停</option><option value="show_text"' + (c.hover && c.hover.action === 'show_text' ? ' selected' : '') + '>show_text</option><option value="show_item"' + (c.hover && c.hover.action === 'show_item' ? ' selected' : '') + '>show_item</option>';
    const hvIn = document.createElement('input'); hvIn.type = 'text'; hvIn.placeholder = '悬停内容'; hvIn.value = c.hover ? c.hover.value : '';
    hv.onchange = () => { if (!hv.value) c.hover = null; else c.hover = { action: hv.value, value: hvIn.value }; renderAll(); };
    hvIn.oninput = () => { if (c.hover) { c.hover.value = hvIn.value; renderAll(); } };
    det.appendChild(hv); det.appendChild(hvIn);
    const cs2 = document.createElement('select');
    cs2.innerHTML = '<option value="">无点击</option><option value="run_command"' + (c.click && c.click.action === 'run_command' ? ' selected' : '') + '>run_command</option><option value="suggest_command"' + (c.click && c.click.action === 'suggest_command' ? ' selected' : '') + '>suggest_command</option><option value="open_url"' + (c.click && c.click.action === 'open_url' ? ' selected' : '') + '>open_url</option><option value="copy_to_clipboard"' + (c.click && c.click.action === 'copy_to_clipboard' ? ' selected' : '') + '>copy_to_clipboard</option><option value="change_page"' + (c.click && c.click.action === 'change_page' ? ' selected' : '') + '>change_page</option>';
    const cv = document.createElement('input'); cv.type = 'text'; cv.placeholder = '点击值'; cv.value = c.click ? c.click.value : '';
    cs2.onchange = () => { if (!cs2.value) c.click = null; else c.click = { action: cs2.value, value: cv.value }; renderAll(); };
    cv.oninput = () => { if (c.click) { c.click.value = cv.value; renderAll(); } };
    det.appendChild(cs2); det.appendChild(cv);
    const iv = document.createElement('input'); iv.type = 'text'; iv.placeholder = 'insertion（Shift+点击插入）'; iv.value = c.insert || '';
    iv.oninput = () => { c.insert = iv.value; renderAll(); };
    det.appendChild(iv);
    if (STATE.version === 'java') {
      const exLb = document.createElement('label'); exLb.className = 'chk';
      const ex = document.createElement('input'); ex.type = 'checkbox'; ex.checked = !!c.extra;
      ex.onchange = () => { c.extra = ex.checked; renderAll(); };
      exLb.appendChild(ex); exLb.appendChild(document.createTextNode('强制 extra 数组'));
      det.appendChild(exLb);
    }
    el.appendChild(det);
    list.appendChild(el);
  });
  const cc = $('#compCount'); if (cc) cc.textContent = STATE.components.length;
  renderColorPanelState();
  syncSpecialPanel();
}
function renderColorPanelState() {
  const c = STATE.components[STATE.activeComp];
  const code = c ? c.color : '';
  $$('#colorPanel .cw').forEach(w => {
    w.classList.toggle('active', false);
  });
}
function applyColor(code) {
  const c = STATE.components[STATE.activeComp]; if (!c) return;
  c.color = (c.color === code) ? '' : code; renderComps(); renderAll();
}
function toggleFmt(k) {
  const c = STATE.components[STATE.activeComp]; if (!c) return;
  c.fmt[k] = !c.fmt[k]; renderComps(); renderAll();
}

function initSpecialPanel() {
  const mode = $('#spMode');
  const gsel = $('#spGrad');
  if (gsel) {
    gsel.innerHTML = GRADIENTS.filter(g => g.id !== 'none').map(g => '<option value="' + g.id + '">' + g.name + '</option>').join('');
    gsel.onchange = () => { const c = STATE.components[STATE.activeComp]; if (!c) return; c.sp.grad = gsel.value; renderGradBar(); renderAll(); };
  }
  if (mode) mode.onchange = () => { const c = STATE.components[STATE.activeComp]; if (!c) return; c.sp.mode = mode.value; syncSpecialPanel(); renderAll(); };
  const hold = $('#spHold');
  if (hold) hold.oninput = () => { const c = STATE.components[STATE.activeComp]; if (!c) return; c.sp.hold = +hold.value; const v = $('#spHoldVal'); if (v) v.textContent = hold.value; renderAll(); };
  const obf = $('#spObf');
  if (obf) obf.onchange = () => { const c = STATE.components[STATE.activeComp]; if (!c) return; c.sp.obf = obf.checked; renderAll(); };
  renderGradBar();
}
function renderGradBar() {
  const bar = $('#spGradBar'); if (!bar) return;
  const id = ($('#spGrad') || {}).value || 'rainbow';
  const g = GRADIENTS.find(x => x.id === id); if (!g) return;
  bar.innerHTML = '';
  const stops = g.stops.length ? g.stops : GRADIENTS[1].stops;
  stops.forEach(code => {
    const hex = (COLORS.find(c => c.code === code) || {}).hex || '#fff';
    const s = document.createElement('div'); s.style.cssText = 'flex:1;background:' + hex; s.title = '§' + code;
    bar.appendChild(s);
  });
}
function syncSpecialPanel() {
  const c = STATE.components[STATE.activeComp];
  const sp = spOf(c);
  const mode = $('#spMode'); if (mode) mode.value = sp.mode;
  const gsel = $('#spGrad'); if (gsel) gsel.value = sp.grad;
  const hold = $('#spHold'); if (hold) { hold.value = sp.hold; const v = $('#spHoldVal'); if (v) v.textContent = sp.hold; }
  const obf = $('#spObf'); if (obf) obf.checked = sp.obf;
  const gw = $('#spGradWrap'); if (gw) gw.style.display = (sp.mode === 'gradient' || sp.mode === 'rainbow') ? 'block' : 'none';
  const hw = $('#spHoldWrap'); if (hw) hw.style.display = sp.mode === 'obfhold' ? 'block' : 'none';
  renderGradBar();
}
function startObfAnim() {
  if (_obfTimer) return;
  _obfTimer = setInterval(() => {
    _obfTick++;
    if (PV.mode === 'final') renderPreviewFinal();
    else renderPreview();
  }, 120);
}

function renderPreviewFinal() {
  const box = $('#previewFinal'); if (!box) return;
  const text = buildFinalText();
  if (!text) { box.innerHTML = '（空）'; }
  else if (PV.showCodes) {
    box.innerHTML = escapeHtml(text).replace(/§([0-9a-fklmnor])/gi, '<span class="pv-code">§$1</span>');
  } else {
    const isTitle = ['title', 'subtitle', 'titleraw'].includes(STATE.cmdType);
    const isAction = STATE.cmdType === 'actionbar';
    const lines = wrapMCLines(text);
    box.innerHTML = lines.map((ln, i) => '<div class="pv-line' + (isTitle && i === 0 ? ' pv-title-line' : '') + '">' + colorizeSection(ln, isTitle || isAction) + '</div>').join('');
  }
  const stat = $('#pvStat');
  if (stat) {
    const plain = text.replace(/§./g, '');
    const codeCount = (text.length - plain.length);
    const lines = wrapMCLines(text).length;
    stat.textContent = '含§代码 ' + text.length + ' 字符 · 去代码 ' + plain.length + ' 字 · ' + lines + ' 行' + (text.length > 256 ? ' · 可能截断(>256)' : '');
  }
  startObfAnim();
}
function colorizeSection(seg, forceWhite) {
  let html = '';
  let color = '', fmt = { bold: false, italic: false, underlined: false, strikethrough: false, obfuscated: false };
  let cur = '';
  const cls = () => {
    let c = color ? 'mc' + color : (forceWhite ? 'mcf' : '');
    return c;
  };
  const flush = () => {
    if (!cur) return;
    let s = escapeHtml(cur);
    let out = '<span class="' + cls() + '">';
    if (fmt.bold) out += '<b>';
    if (fmt.italic) out += '<i>';
    if (fmt.underlined) out += '<u>';
    if (fmt.strikethrough) out += '<s>';
    if (fmt.obfuscated) out = out.replace('<span', '<span class-obf');
    out += s;
    if (fmt.strikethrough) out += '</s>';
    if (fmt.underlined) out += '</u>';
    if (fmt.italic) out += '</i>';
    if (fmt.bold) out += '</b>';
    out += '</span>';
    if (fmt.obfuscated) out = '<span class="obf">' + out + '</span>';
    html += out; cur = '';
  };
  for (let i = 0; i < seg.length; i++) {
    const ch = seg[i];
    if (ch === '§' && i + 1 < seg.length) {
      const c = seg[++i].toLowerCase();
      flush();
      if (c === 'r') { color = ''; fmt = {}; }
      else if (NAMED[c] !== undefined) color = c;
      else if (c === 'l') fmt.bold = true;
      else if (c === 'o') fmt.italic = true;
      else if (c === 'n') fmt.underlined = true;
      else if (c === 'm') fmt.strikethrough = true;
      else if (c === 'k') fmt.obfuscated = true;
    } else cur += ch;
  }
  flush();
  return html;
}
function renderPreview() {
  const box = $('#preview'); if (!box) return;
  if (PV.mode === 'final') { renderPreviewFinal(); return; }
  const isTitle = ['title', 'subtitle', 'titleraw'].includes(STATE.cmdType);
  const isAction = STATE.cmdType === 'actionbar';
  let html = '';
  STATE.components.forEach(c => {
    const raw = compTextForPreview(c, true);
    const segs = parseSectionCodes(raw, { code: c.color || '' }, c.fmt || {});
    segs.forEach(s => {
      let t = escapeHtml(s.text || '');
      if (!t) return;
      let cls = s.color ? 'mc' + s.color : (isTitle || isAction ? 'mcf' : '');
      let wrap = '<span class="' + cls + ' mc-inline' + (s.fmt && s.fmt.obfuscated ? ' obf' : '') + '">';
      if (s.fmt && s.fmt.bold) wrap += '<b>';
      if (s.fmt && s.fmt.italic) wrap += '<i>';
      if (s.fmt && s.fmt.underlined) wrap += '<u>';
      if (s.fmt && s.fmt.strikethrough) wrap += '<s>';
      wrap += t;
      if (s.fmt && s.fmt.strikethrough) wrap += '</s>';
      if (s.fmt && s.fmt.underlined) wrap += '</u>';
      if (s.fmt && s.fmt.italic) wrap += '</i>';
      if (s.fmt && s.fmt.bold) wrap += '</b>';
      wrap += '</span>';
      html += wrap;
    });
  });
  if (isTitle) box.innerHTML = '<div class="mc-title-preview">' + (html || '（空）') + '</div>';
  else box.innerHTML = html || '（空）';
  renderPreviewFinal();
}

function renderAll() { renderPreview(); renderOutput(); refreshSelectorStr(); }
function renderOutput() {
  const out = $('#output'); if (!out) return;
  let txt = '';
  if (STATE.outTab === 'command') txt = generateCommand();
  else if (STATE.outTab === 'json') txt = generateJSON();
  else txt = generateRawtext();
  out.textContent = txt;
  const li = $('#lenInfo'); if (li) li.textContent = txt.length + ' 字符';
}

function copyText(t, msg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(t).then(() => toast(msg || '已复制'), () => fallbackCopy(t, msg));
  } else fallbackCopy(t, msg);
}
function fallbackCopy(t, msg) {
  const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); toast(msg || '已复制'); } catch (e) { toast('复制失败'); }
  document.body.removeChild(ta);
}
function copyAll() {
  const parts = ['指令: ' + generateCommand(), '\nJSON: ' + generateJSON(), '\nrawtext: ' + generateRawtext()];
  copyText(parts.join('\n'), '已复制全部变体');
}

function loadSnippet(k) {
  const snips = {
    welcome: [{ text: '欢迎来到 ', color: 'a' }, { text: '服务器', color: 'e', fmt: { bold: true } }, { text: '！', color: 'a' }],
    warn: [{ text: '[警告] ', color: 'c', fmt: { bold: true } }, { text: '这是一个警告提示', color: 'e' }],
    clickcmd: [{ text: '点击执行命令', color: 'b', fmt: { underlined: true }, click: { action: 'run_command', value: '/help' } }],
    hoveritem: [{ text: '悬停看物品', color: 'd', hover: { action: 'show_item', value: '{id:"minecraft:diamond",Count:1b}' } }],
    rainbow: [{ text: '彩虹文字效果', sp: { mode: 'rainbow', grad: 'rainbow', hold: 0, obf: false } }]
  };
  const arr = snips[k]; if (!arr) return;
  STATE.components = arr.map(o => Object.assign(newComp(), o));
  STATE.activeComp = 0; renderComps(); renderAll(); toast('已载入片段');
}

initUI();

/* GridForge — UI kit + control schema */
(function () {
  var GF = (window.GF = window.GF || {});

  /* ---------------------------------------------------------------- store */
  function createStore(initial) {
    var data = JSON.parse(JSON.stringify(initial));
    var subs = [];

    function walk(path, create) {
      var parts = path.split('.');
      var o = data;
      for (var i = 0; i < parts.length - 1; i++) {
        if (!o[parts[i]]) o[parts[i]] = {};
        o = o[parts[i]];
      }
      return { obj: o, key: parts[parts.length - 1] };
    }

    function emit() {
      for (var i = 0; i < subs.length; i++) {
        try { subs[i](); } catch (e) { console.error(e); }
      }
    }

    return {
      state: function () { return data; },
      get: function (path) { return walk(path).obj[walk(path).key]; },
      set: function (path, value) {
        var w = walk(path);
        if (w.obj[w.key] === value) return;
        w.obj[w.key] = value;
        emit();
      },
      patch: function (path, obj) {
        var w = walk(path);
        if (!w.obj[w.key]) w.obj[w.key] = {};
        for (var k in obj) if (Object.prototype.hasOwnProperty.call(obj, k)) w.obj[w.key][k] = obj[k];
        emit();
      },
      replace: function (next) {
        data = JSON.parse(JSON.stringify(next));
        emit();
      },
      subscribe: function (fn) {
        subs.push(fn);
        try { fn(); } catch (e) { console.error(e); }
        return function () {
          var i = subs.indexOf(fn);
          if (i >= 0) subs.splice(i, 1);
        };
      },
      emit: emit
    };
  }

  /* ---------------------------------------------------------------- utils */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }

  function icon(name, size) {
    var s = el('span', 'ico');
    s.innerHTML = GF.Icons.svg(name, size || 16);
    return s;
  }

  /* Drover (Photoshop 27.7+) draws native <button> chrome above CSS. Use a
     div with button semantics instead; it is fully styleable in every host. */
  function fireClick(node) {
    try {
      if (typeof node.click === 'function') { node.click(); return; }
    } catch (e) { /* fall through */ }
    try {
      var ev = document.createEvent('Event');
      ev.initEvent('click', true, true);
      node.dispatchEvent(ev);
    } catch (e2) { /* ignore */ }
  }

  function bindButton(node) {
    if (!node || node.classList.contains('gf-bound')) return node;
    node.classList.add('gf-bound');
    node.setAttribute('role', 'button');
    node.setAttribute('tabindex', '0');
    node.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar' || ev.keyCode === 13 || ev.keyCode === 32) {
        if (ev.preventDefault) ev.preventDefault();
        if (node.getAttribute('aria-disabled') === 'true') return;
        fireClick(node);
      }
    });
    return node;
  }

  function button(cls, text) {
    return bindButton(el('div', cls, text));
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function fix(v) {
    return Math.round(v * 1000) / 1000;
  }

  function quantize(v, step) {
    var s = step || 1;
    return fix(Math.round(v / s) * s);
  }

  function fmt(v) {
    if (typeof v !== 'number') return String(v);
    return String(Math.round(v * 100) / 100);
  }

  /* -------------------------------------------------------------- controls */
  function addLabel(head, text) {
    head.appendChild(el('div', 'field-label', text));
  }

  function makeNumInput(spec, store) {
    var input = el('input', 'num');
    input.type = 'text';
    input.setAttribute('spellcheck', 'false');
    var editing = false;

    function commit() {
      editing = false;
      var raw = parseFloat(String(input.value).replace(',', '.'));
      if (isNaN(raw)) { sync(); return; }
      var v = clamp(quantize(raw, spec.step), spec.min, spec.max);
      store.set(spec.key, v);
      sync();
    }

    input.addEventListener('focus', function () { editing = true; input.select(); });
    input.addEventListener('blur', commit);
    input.addEventListener('change', commit);
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.keyCode === 13) { commit(); input.blur(); }
    });

    function sync() {
      if (editing || document.activeElement === input) return;
      var v = store.get(spec.key);
      if (String(input.value) !== fmt(v)) input.value = fmt(v);
    }
    store.subscribe(sync);
    return input;
  }

  function slider(spec, store) {
    var wrap = el('div', 'field');
    var head = el('div', 'field-head');
    addLabel(head, spec.label);
    var numWrap = el('div', 'num-wrap');
    var num = makeNumInput(spec, store);
    numWrap.appendChild(num);
    if (spec.unit) numWrap.appendChild(el('span', 'unit', spec.unit));
    head.appendChild(numWrap);
    wrap.appendChild(head);

    var sliderEl = el('div', 'slider');
    var track = el('div', 'slider-track');
    var fill = el('div', 'slider-fill');
    var thumb = el('div', 'slider-thumb');
    track.appendChild(fill);
    sliderEl.appendChild(track);
    sliderEl.appendChild(thumb);
    wrap.appendChild(sliderEl);

    var dragging = false;

    function apply(v) {
      store.set(spec.key, clamp(quantize(v, spec.step), spec.min, spec.max));
    }

    function fromEvent(ev) {
      var r = sliderEl.getBoundingClientRect();
      var t = (ev.clientX - r.left) / Math.max(1, r.width);
      return spec.min + clamp(t, 0, 1) * (spec.max - spec.min);
    }

    function onMove(ev) {
      if (!dragging) return;
      apply(fromEvent(ev));
    }

    sliderEl.addEventListener('mousedown', function (ev) {
      dragging = true;
      apply(fromEvent(ev));
      if (ev.preventDefault) ev.preventDefault();
    });
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', function () { dragging = false; });

    store.subscribe(function () {
      var v = store.get(spec.key);
      var pct = ((v - spec.min) / Math.max(0.0001, spec.max - spec.min)) * 100;
      fill.style.width = pct + '%';
      thumb.style.left = pct + '%';
    });

    return wrap;
  }

  function segmented(spec, store) {
    var wrap = el('div', 'segmented');
    if (spec.label) {
      var head = el('div', 'field-head');
      addLabel(head, spec.label);
      wrap.appendChild(head);
    }
    var row = el('div', 'seg-row');
    var buttons = [];

    spec.options.forEach(function (opt) {
      var b = button('seg');
      if (opt.icon) b.appendChild(icon(opt.icon, spec.compact ? 15 : 14));
      if (opt.label && !spec.compact) b.appendChild(el('span', 'seg-label', opt.label));
      if (opt.title) b.setAttribute('title', opt.title);
      b.addEventListener('click', function () { store.set(spec.key, opt.value); });
      row.appendChild(b);
      buttons.push({ b: b, opt: opt });
    });

    wrap.appendChild(row);

    store.subscribe(function () {
      var cur = store.get(spec.key);
      for (var i = 0; i < buttons.length; i++) {
        buttons[i].b.classList.toggle('active', buttons[i].opt.value === cur);
      }
    });

    return wrap;
  }

  function buildIconGrid(options, key, cols, store, iconSize, showLabels, onPick) {
    var grid = el('div', 'icon-grid');
    var buttons = [];
    var n = cols || 4;

    options.forEach(function (opt) {
      var b = button('icon-cell');
      b.style.width = (100 / n) + '%';
      var box = el('div', 'icon-cell-box');
      box.appendChild(icon(opt.icon || opt.value, iconSize || 18));
      if (showLabels !== false && opt.label) box.appendChild(el('div', 'icon-cell-label', opt.label));
      b.appendChild(box);
      b.setAttribute('title', opt.label || opt.value);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () {
        if (onPick) onPick(opt, store);
        else store.set(key, opt.value);
      });
      grid.appendChild(b);
      buttons.push({ b: b, opt: opt });
    });

    store.subscribe(function () {
      var cur = store.get(key);
      for (var i = 0; i < buttons.length; i++) {
        var on = buttons[i].opt.value === cur;
        buttons[i].b.classList.toggle('active', on);
        buttons[i].b.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    });

    return grid;
  }

  function iconGrid(spec, store) {
    var wrap = el('div', 'field');
    if (spec.label) {
      var head = el('div', 'field-head');
      addLabel(head, spec.label);
      wrap.appendChild(head);
    }
    wrap.appendChild(buildIconGrid(spec.options, spec.key, spec.cols, store, spec.iconSize, spec.labels !== false, spec.onPick));
    return wrap;
  }

  function toggle(spec, store) {
    var wrap = el('div', 'field field-inline');
    var text = el('div', 'field-inline-text');
    text.appendChild(el('div', 'field-label', spec.label));
    if (spec.hint) text.appendChild(el('div', 'field-hint', spec.hint));
    wrap.appendChild(text);

    var sw = el('div', 'switch');
    var knob = el('div', 'switch-knob');
    sw.appendChild(knob);
    wrap.appendChild(sw);

    sw.setAttribute('role', 'switch');
    sw.setAttribute('tabindex', '0');
    sw.addEventListener('click', function () { store.set(spec.key, !store.get(spec.key)); });
    sw.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar' || ev.keyCode === 13 || ev.keyCode === 32) {
        if (ev.preventDefault) ev.preventDefault();
        store.set(spec.key, !store.get(spec.key));
      }
    });

    store.subscribe(function () {
      var on = !!store.get(spec.key);
      sw.classList.toggle('on', on);
      sw.setAttribute('aria-checked', on ? 'true' : 'false');
    });

    return wrap;
  }

  function numberField(spec, store) {
    var wrap = el('div', 'field field-inline');
    var text = el('div', 'field-inline-text');
    text.appendChild(el('div', 'field-label', spec.label));
    if (spec.hint) text.appendChild(el('div', 'field-hint', spec.hint));
    wrap.appendChild(text);

    var numWrap = el('div', 'num-wrap');
    numWrap.appendChild(makeNumInput(spec, store));
    if (spec.unit) numWrap.appendChild(el('span', 'unit', spec.unit));
    wrap.appendChild(numWrap);
    return wrap;
  }

  function pairField(spec, store) {
    var wrap = el('div', 'field');
    var head = el('div', 'field-head');
    addLabel(head, spec.label);
    wrap.appendChild(head);

    var row = el('div', 'pair-row');
    spec.keys.forEach(function (key, idx) {
      if (idx > 0) row.appendChild(el('div', 'pair-x', '×'));
      var numWrap = el('div', 'num-wrap pair-num');
      var sub = { key: key, min: spec.min, max: spec.max, step: spec.step || 1 };
      numWrap.appendChild(makeNumInput(sub, store));
      if (spec.unit) numWrap.appendChild(el('span', 'unit', spec.unit));
      row.appendChild(numWrap);
    });
    wrap.appendChild(row);
    return wrap;
  }

  function textField(spec, store) {
    var wrap = el('div', 'field');
    var head = el('div', 'field-head');
    addLabel(head, spec.label);
    wrap.appendChild(head);

    var input = el('input', 'text-input');
    input.type = 'text';
    input.setAttribute('spellcheck', 'false');
    var editing = false;
    input.addEventListener('focus', function () { editing = true; });
    input.addEventListener('blur', function () {
      editing = false;
      store.set(spec.key, input.value);
    });
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.keyCode === 13) input.blur();
    });
    store.subscribe(function () {
      if (editing || document.activeElement === input) return;
      var v = store.get(spec.key) || '';
      if (input.value !== v) input.value = v;
    });
    wrap.appendChild(input);
    return wrap;
  }

  var PRESETS = ['#D0FE17', '#F2F2F2', '#AFAFAF', '#8E8E8E', '#334200', '#E5484D', '#1B1B1B', '#0B0B0B'];

  function colorField(spec, store) {
    var wrap = el('div', 'field');
    var head = el('div', 'field-head');
    addLabel(head, spec.label);
    wrap.appendChild(head);

    var row = el('div', 'color-row');
    var swatch = el('div', 'swatch');
    var hex = el('input', 'hex-input');
    hex.type = 'text';
    hex.setAttribute('spellcheck', 'false');
    var pick = button('mini-btn');
    pick.appendChild(icon('eyedrop', 13));
    pick.setAttribute('title', 'Use Photoshop foreground color');

    row.appendChild(swatch);
    row.appendChild(hex);
    row.appendChild(pick);
    wrap.appendChild(row);

    var presets = el('div', 'swatches');
    PRESETS.forEach(function (c) {
      var b = button('swatch-dot');
      b.style.backgroundColor = c;
      b.setAttribute('title', c);
      b.addEventListener('click', function () { store.set(spec.key, c); });
      presets.appendChild(b);
    });
    wrap.appendChild(presets);

    var editing = false;
    hex.addEventListener('focus', function () { editing = true; hex.select(); });
    hex.addEventListener('blur', function () {
      editing = false;
      var v = hex.value.trim();
      if (GF.Color.isValidHex(v)) store.set(spec.key, GF.Color.normalizeHex(v));
      else sync();
    });
    hex.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.keyCode === 13) hex.blur();
    });

    pick.addEventListener('click', function () {
      try {
        var fg = require('photoshop').app.foregroundColor;
        var rgb = fg && (fg.rgb || fg);
        if (rgb && typeof rgb.red === 'number') {
          store.set(spec.key, GF.Color.rgbToHex({ r: rgb.red, g: rgb.green, b: rgb.blue }));
        } else if (fg && typeof fg.hex === 'string' && GF.Color.isValidHex(fg.hex)) {
          store.set(spec.key, GF.Color.normalizeHex(fg.hex));
        }
      } catch (e) { /* not running inside Photoshop */ }
    });

    function sync() {
      var v = store.get(spec.key) || '#000000';
      swatch.style.backgroundColor = v;
      if (!editing && document.activeElement !== hex) hex.value = v;
    }
    store.subscribe(sync);
    return wrap;
  }

  function chips(spec, store) {
    var wrap = el('div', 'field');
    if (spec.label) {
      var head = el('div', 'field-head');
      addLabel(head, spec.label);
      wrap.appendChild(head);
    }
    var row = el('div', 'chips');
    var buttons = [];
    spec.options.forEach(function (opt) {
      var b = button('chip-btn', opt.label);
      b.addEventListener('click', function () {
        if (spec.onPick) spec.onPick(opt, store);
        else store.set(spec.key, opt.value);
      });
      row.appendChild(b);
      buttons.push({ b: b, opt: opt });
    });
    wrap.appendChild(row);
    store.subscribe(function () {
      var cur = store.get(spec.key);
      for (var i = 0; i < buttons.length; i++) {
        buttons[i].b.classList.toggle('active', buttons[i].opt.value === cur);
      }
    });
    return wrap;
  }

  function regionField(spec, store) {
    var wrap = el('div', 'field');
    var head = el('div', 'field-head');
    addLabel(head, spec.label || 'Area');
    wrap.appendChild(head);

    wrap.appendChild(buildIconGrid(spec.options, 'output.area', spec.cols || 3, store, 17, true, null));

    var rect = el('div', 'rect-wrap');
    function cell(label, key, max) {
      var c = el('div', 'rect-cell');
      c.appendChild(el('div', 'rect-label', label));
      var nw = el('div', 'num-wrap');
      nw.appendChild(makeNumInput({ key: key, min: 0, max: max || 12000, step: 1 }, store));
      c.appendChild(nw);
      return c;
    }
    var row1 = el('div', 'rect-row');
    row1.appendChild(cell('X', 'output.rect.x'));
    row1.appendChild(cell('Y', 'output.rect.y'));
    var row2 = el('div', 'rect-row');
    row2.appendChild(cell('W', 'output.rect.w'));
    row2.appendChild(cell('H', 'output.rect.h'));
    rect.appendChild(row1);
    rect.appendChild(row2);

    var read = button('wide-btn');
    read.appendChild(icon('areaSelection', 13));
    read.appendChild(el('span', 'wide-btn-text', 'Read from selection'));
    read.addEventListener('click', function () {
      if (GF.App && typeof GF.App.readSelection === 'function') {
        GF.App.readSelection(false);
        return;
      }
      try {
        var ev = document.createEvent('Event');
        ev.initEvent('gf:read-selection', true, true);
        document.dispatchEvent(ev);
      } catch (e) { /* ignore */ }
    });
    rect.appendChild(read);
    wrap.appendChild(rect);

    var hint = el('div', 'field-hint', 'Constrain the grid to a selection or a custom rectangle.');
    wrap.appendChild(hint);

    store.subscribe(function () {
      var area = store.get('output.area');
      var show = area !== 'canvas';
      rect.style.display = show ? '' : 'none';
      hint.style.display = show ? '' : 'none';
      read.style.display = area === 'selection' ? '' : 'none';
      hint.textContent = area === 'selection'
        ? 'Follows the active Photoshop selection — press Read to refresh.'
        : 'Constrain the grid to a rectangle inside the canvas.';
    });

    return wrap;
  }

  function makeControl(spec, store) {
    var node;
    switch (spec.type) {
      case 'icons': node = iconGrid(spec, store); break;
      case 'segmented': node = segmented(spec, store); break;
      case 'slider': node = slider(spec, store); break;
      case 'toggle': node = toggle(spec, store); break;
      case 'number': node = numberField(spec, store); break;
      case 'pair': node = pairField(spec, store); break;
      case 'color': node = colorField(spec, store); break;
      case 'text': node = textField(spec, store); break;
      case 'chips': node = chips(spec, store); break;
      case 'region': node = regionField(spec, store); break;
      default: node = el('div');
    }
    if (spec.show) {
      var upd = function () {
        node.style.display = spec.show(store.state()) ? '' : 'none';
      };
      store.subscribe(upd);
    }
    return node;
  }

  /* ---------------------------------------------------------------- schema */
  var ANYGRID = ['grid', 'stagger', 'hex', 'row', 'column'];

  function inList(list) {
    return function (s) { return list.indexOf(s.layout.pattern) >= 0; };
  }

  var SCHEMA = [
    {
      id: 'layout', title: 'Layout', icon: 'grid',
      controls: [
        {
          type: 'icons', key: 'layout.pattern', cols: 4, label: 'Pattern', iconSize: 17,
          options: [
            { value: 'grid', icon: 'grid', label: 'Grid' },
            { value: 'stagger', icon: 'stagger', label: 'Stagger' },
            { value: 'hex', icon: 'hex', label: 'Hex' },
            { value: 'row', icon: 'row', label: 'Row' },
            { value: 'column', icon: 'column', label: 'Column' },
            { value: 'radial', icon: 'radial', label: 'Radial' },
            { value: 'spiral', icon: 'spiral', label: 'Spiral' },
            { value: 'scatter', icon: 'scatter', label: 'Scatter' }
          ]
        },
        { type: 'slider', key: 'layout.rows', label: 'Rows / rings', min: 1, max: 30, step: 1, show: inList(['grid', 'stagger', 'hex', 'radial']) },
        { type: 'slider', key: 'layout.cols', label: 'Columns / per ring', min: 1, max: 30, step: 1, show: inList(['grid', 'stagger', 'hex', 'radial']) },
        { type: 'slider', key: 'layout.count', label: 'Count', min: 2, max: 240, step: 1, show: inList(['row', 'column', 'spiral', 'scatter']) },
        { type: 'toggle', key: 'layout.fit', label: 'Fit to area', hint: 'Auto-space items between margins', show: inList(ANYGRID) },
        { type: 'slider', key: 'layout.gapX', label: 'Gap X', min: 0, max: 400, step: 1, unit: 'px', show: function (s) { return !s.layout.fit && inList(ANYGRID)(s); } },
        { type: 'slider', key: 'layout.gapY', label: 'Gap Y', min: 0, max: 400, step: 1, unit: 'px', show: function (s) { return !s.layout.fit && inList(ANYGRID)(s); } },
        { type: 'slider', key: 'layout.stagger', label: 'Stagger', min: 0, max: 100, step: 1, unit: '%', show: function (s) { return s.layout.pattern === 'stagger'; } },
        { type: 'slider', key: 'layout.jitter', label: 'Jitter', min: 0, max: 100, step: 1, unit: '%' },
        { type: 'slider', key: 'layout.rotation', label: 'Rotation', min: 0, max: 360, step: 1, unit: '°' },
        { type: 'slider', key: 'layout.margin', label: 'Margin', min: 0, max: 500, step: 1, unit: 'px' },
        { type: 'number', key: 'seed', label: 'Seed', hint: 'Same seed = same result', min: 1, max: 999999, step: 1 }
      ]
    },
    {
      id: 'shape', title: 'Shape', icon: 'mixed',
      controls: [
        {
          type: 'icons', key: 'shape.type', cols: 6, label: 'Geometry', iconSize: 17,
          options: [
            { value: 'square', icon: 'square', label: 'Square' },
            { value: 'rounded', icon: 'rounded', label: 'Rounded' },
            { value: 'circle', icon: 'circle', label: 'Circle' },
            { value: 'triangle', icon: 'triangle', label: 'Triangle' },
            { value: 'diamond', icon: 'diamond', label: 'Diamond' },
            { value: 'pentagon', icon: 'pentagon', label: 'Pentagon' },
            { value: 'hexagon', icon: 'hexagon', label: 'Hexagon' },
            { value: 'star', icon: 'star', label: 'Star' },
            { value: 'cross', icon: 'cross', label: 'Cross' },
            { value: 'ring', icon: 'ring', label: 'Ring' },
            { value: 'bar', icon: 'bar', label: 'Bar' },
            { value: 'line', icon: 'line', label: 'Line' },
            { value: 'plus', icon: 'plus', label: 'Plus' },
            { value: 'slash', icon: 'slash', label: 'Slash' },
            { value: 'asterisk', icon: 'asterisk', label: 'Asterisk' },
            { value: 'mixed', icon: 'mixed', label: 'Mixed' }
          ]
        },
        {
          type: 'icons', key: 'shape.style', cols: 3, label: 'Style', iconSize: 18,
          options: [
            { value: 'fill', icon: 'styleFill', label: 'Fill' },
            { value: 'outline', icon: 'styleOutline', label: 'Outline' },
            { value: 'both', icon: 'styleBoth', label: 'Both' }
          ]
        },
        { type: 'slider', key: 'shape.size', label: 'Size', min: 2, max: 600, step: 1, unit: 'px' },
        { type: 'slider', key: 'shape.sizeVar', label: 'Size variance', min: 0, max: 100, step: 1, unit: '%' },
        { type: 'slider', key: 'shape.sizeRamp', label: 'Size ramp', min: 0, max: 100, step: 1, unit: '%' },
        { type: 'slider', key: 'shape.radius', label: 'Corner radius', min: 0, max: 50, step: 1, unit: '%', show: function (s) { return s.shape.type === 'rounded'; } },
        { type: 'slider', key: 'shape.stroke', label: 'Stroke width', min: 0.5, max: 40, step: 0.5, unit: 'px', show: function (s) { return s.shape.style !== 'fill' || s.shape.type === 'ring'; } }
      ]
    },
    {
      id: 'color', title: 'Color', icon: 'colSolid',
      controls: [
        {
          type: 'icons', key: 'color.mode', cols: 3, label: 'Mode', iconSize: 18,
          options: [
            { value: 'solid', icon: 'colSolid', label: 'Solid' },
            { value: 'gradient', icon: 'colGradient', label: 'Gradient' },
            { value: 'random', icon: 'colRandom', label: 'Random' }
          ]
        },
        { type: 'color', key: 'color.c1', label: 'Color 1' },
        { type: 'color', key: 'color.c2', label: 'Color 2', show: function (s) { return s.color.mode !== 'solid'; } },
        { type: 'slider', key: 'color.opacity', label: 'Opacity', min: 5, max: 100, step: 1, unit: '%' }
      ]
    },
    {
      id: 'connect', title: 'Connect', icon: 'chain',
      controls: [
        {
          type: 'icons', key: 'connect.mode', cols: 3, label: 'Connections', iconSize: 18,
          options: [
            { value: 'none', icon: 'connNone', label: 'None' },
            { value: 'chain', icon: 'chain', label: 'Chain' },
            { value: 'rows', icon: 'connRows', label: 'Rows' },
            { value: 'cols', icon: 'connCols', label: 'Cols' },
            { value: 'mesh', icon: 'mesh', label: 'Mesh' },
            { value: 'nearest', icon: 'nearest', label: 'Nearest' }
          ]
        },
        { type: 'slider', key: 'connect.width', label: 'Line width', min: 0.5, max: 24, step: 0.5, unit: 'px', show: function (s) { return s.connect.mode !== 'none'; } },
        {
          type: 'icons', key: 'connect.colorMode', cols: 2, label: 'Line color', iconSize: 18, show: function (s) { return s.connect.mode !== 'none'; },
          options: [
            { value: 'auto', icon: 'autoColor', label: 'Auto' },
            { value: 'custom', icon: 'customColor', label: 'Custom' }
          ]
        },
        { type: 'color', key: 'connect.color', label: 'Custom line color', show: function (s) { return s.connect.mode !== 'none' && s.connect.colorMode === 'custom'; } },
        { type: 'slider', key: 'connect.opacity', label: 'Line opacity', min: 5, max: 100, step: 1, unit: '%', show: function (s) { return s.connect.mode !== 'none'; } }
      ]
    },
    {
      id: 'output', title: 'Output', icon: 'layers',
      controls: [
        {
          type: 'icons', key: 'output.target', cols: 2, label: 'Destination', iconSize: 18,
          options: [
            { value: 'new', icon: 'docNew', label: 'New doc' },
            { value: 'current', icon: 'docCurrent', label: 'Current' }
          ]
        },
        {
          type: 'region', key: 'output.area', label: 'Area', cols: 3,
          options: [
            { value: 'canvas', icon: 'areaCanvas', label: 'Canvas' },
            { value: 'selection', icon: 'areaSelection', label: 'Selection' },
            { value: 'custom', icon: 'areaCustom', label: 'Custom' }
          ]
        },
        {
          type: 'icons', key: 'output.preset', cols: 5, label: 'Canvas', iconSize: 18, show: function (s) { return s.output.target === 'new'; },
          options: [
            { value: '1080', icon: 'presetSquare', label: '1080²' },
            { value: 'hd', icon: 'presetWide', label: '16:9' },
            { value: 'story', icon: 'presetTall', label: '9:16' },
            { value: 'a4', icon: 'presetA4', label: 'A4' },
            { value: 'custom', icon: 'presetCustom', label: 'Custom' }
          ],
          onPick: function (opt, store) {
            var map = {
              '1080': { width: 1080, height: 1080, res: 72 },
              hd: { width: 1920, height: 1080, res: 72 },
              story: { width: 1080, height: 1920, res: 72 },
              a4: { width: 2480, height: 3508, res: 300 },
              custom: { width: store.get('output.width'), height: store.get('output.height'), res: store.get('output.res') }
            };
            var m = map[opt.value] || map['1080'];
            var patch = { preset: opt.value, width: m.width, height: m.height, res: m.res };
            if (store.get('output.area') !== 'custom') patch.rect = { x: 0, y: 0, w: m.width, h: m.height };
            store.patch('output', patch);
          }
        },
        { type: 'pair', key: 'output.size', keys: ['output.width', 'output.height'], label: 'Canvas size', min: 16, max: 12000, step: 1, unit: 'px', show: function (s) { return s.output.target === 'new'; } },
        { type: 'number', key: 'output.res', label: 'Resolution', min: 18, max: 1200, step: 1, unit: 'ppi', show: function (s) { return s.output.target === 'new'; } },
        {
          type: 'icons', key: 'output.bg', cols: 4, label: 'Background', iconSize: 18, show: function (s) { return s.output.target === 'new'; },
          options: [
            { value: 'white', icon: 'bgWhite', label: 'White' },
            { value: 'transparent', icon: 'bgClear', label: 'Clear' },
            { value: 'dark', icon: 'bgDark', label: 'Dark' },
            { value: 'custom', icon: 'bgCustom', label: 'Custom' }
          ]
        },
        { type: 'color', key: 'output.bgColor', label: 'Background color', show: function (s) { return s.output.target === 'new' && s.output.bg === 'custom'; } },
        { type: 'text', key: 'output.group', label: 'Layer group' },
        { type: 'toggle', key: 'output.live', label: 'Live preview', hint: 'Draws into the active document as you edit' }
      ]
    }
  ];

  /* --------------------------------------------------------------- layout */
  function buildTabs(tabBar, container, store) {
    var tabs = [];
    var panels = {};
    var activeId = SCHEMA[0].id;

    function activate(id) {
      activeId = id;
      var i;
      for (i = 0; i < tabs.length; i++) {
        var on = tabs[i].id === id;
        tabs[i].node.classList.toggle('active', on);
        tabs[i].node.setAttribute('aria-selected', on ? 'true' : 'false');
      }
      for (i = 0; i < SCHEMA.length; i++) {
        panels[SCHEMA[i].id].style.display = SCHEMA[i].id === id ? '' : 'none';
      }
      var content = document.getElementById('content');
      if (content) content.scrollTop = 0;
    }

    SCHEMA.forEach(function (sec) {
      var tab = button('tab');
      tab.appendChild(icon(sec.icon, 16));
      tab.appendChild(el('span', 'tab-label', sec.title));
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', 'false');
      tab.addEventListener('click', function () { activate(sec.id); });
      tab.addEventListener('keydown', function (ev) {
        var key = ev.key;
        if (key !== 'ArrowLeft' && key !== 'ArrowRight') return;
        if (ev.preventDefault) ev.preventDefault();
        var idx = 0;
        for (var k = 0; k < tabs.length; k++) if (tabs[k].id === activeId) idx = k;
        var next = key === 'ArrowLeft' ? (idx + tabs.length - 1) % tabs.length : (idx + 1) % tabs.length;
        activate(tabs[next].id);
        try { tabs[next].node.focus(); } catch (e) { /* ignore */ }
      });
      tabBar.appendChild(tab);
      tabs.push({ id: sec.id, node: tab });

      var panel = el('div', 'tab-panel');
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('data-tab', sec.id);
      sec.controls.forEach(function (c) {
        panel.appendChild(makeControl(c, store));
      });
      container.appendChild(panel);
      panels[sec.id] = panel;
    });

    activate(activeId);
    return { activate: activate, active: function () { return activeId; } };
  }

  /* Stacked fallback (kept for callers that prefer an accordion). */
  function buildSections(container, store) {
    SCHEMA.forEach(function (sec) {
      var card = el('section', 'card');
      var head = el('div', 'card-head');
      head.appendChild(icon(sec.icon, 15));
      head.appendChild(el('div', 'card-title', sec.title));
      var chev = icon('chevron', 16);
      chev.className = 'ico card-chev';
      head.appendChild(chev);
      var body = el('div', 'card-body');
      sec.controls.forEach(function (c) {
        body.appendChild(makeControl(c, store));
      });
      card.appendChild(head);
      card.appendChild(body);
      head.setAttribute('role', 'button');
      head.setAttribute('tabindex', '0');
      head.setAttribute('aria-expanded', 'true');
      head.addEventListener('click', function () {
        var collapsed = card.classList.toggle('collapsed');
        head.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      });
      head.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar' || ev.keyCode === 13 || ev.keyCode === 32) {
          if (ev.preventDefault) ev.preventDefault();
          head.click();
        }
      });
      container.appendChild(card);
    });
  }

  GF.UI = {
    createStore: createStore,
    buildTabs: buildTabs,
    buildSections: buildSections,
    el: el,
    icon: icon,
    button: button,
    bindButton: bindButton,
    SCHEMA: SCHEMA
  };
})();

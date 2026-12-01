/* GridForge — Photoshop drawing engine (UXP batchPlay) */
(function () {
  var GF = (window.GF = window.GF || {});

  function ps() {
    return require('photoshop');
  }

  function u(v) { return { _unit: 'pixelsUnit', _value: Math.round(v * 100) / 100 }; }
  function floatPoint(x, y) { return { _obj: 'point', horizontal: x, vertical: y }; }
  function rgbDesc(c) {
    return {
      _obj: 'RGBColor',
      red: Math.round(c.r * 100) / 100,
      green: Math.round(c.g * 100) / 100,
      blue: Math.round(c.b * 100) / 100
    };
  }

  var DESELECT = {
    _obj: 'set',
    _target: [{ _ref: 'channel', _property: 'selection' }],
    to: { _enum: 'ordinal', _value: 'none' }
  };

  function selectionTarget() {
    return [{ _ref: 'channel', _property: 'selection' }];
  }

  function polyPoints(points) {
    var out = [];
    for (var i = 0; i < points.length; i++) {
      out.push({
        _obj: 'paint',
        horizontal: u(points[i].x),
        vertical: u(points[i].y)
      });
    }
    return out;
  }

  function scalePolygon(points, cx, cy, k) {
    var out = [];
    for (var i = 0; i < points.length; i++) {
      out.push({ x: cx + (points[i].x - cx) * k, y: cy + (points[i].y - cy) * k });
    }
    return out;
  }

  function polygonSides(type) {
    if (type === 'triangle') return 3;
    if (type === 'diamond') return 4;
    if (type === 'pentagon') return 5;
    return 6;
  }

  function shapeDescriptor(s) {
    var r = s.size / 2;

    if (s.kind === 'ellipse' || s.kind === 'ring') {
      return {
        _obj: 'ellipse',
        top: u(s.cy - r), left: u(s.cx - r),
        bottom: u(s.cy + r), right: u(s.cx + r),
        unitValueQuadVersion: 1
      };
    }

    if (s.kind === 'rect') {
      var d = {
        _obj: 'rectangle',
        top: u(s.cy - s.h / 2), left: u(s.cx - s.w / 2),
        bottom: u(s.cy + s.h / 2), right: u(s.cx + s.w / 2),
        unitValueQuadVersion: 1
      };
      if (s.radius > 0.01) d.radius = u(Math.min(s.radius, Math.min(s.w, s.h) / 2));
      return d;
    }

    var bb = s.bbox || { minX: -r, maxX: r, minY: -r, maxY: r };
    var left = s.cx + bb.minX, right = s.cx + bb.maxX;
    var top = s.cy + bb.minY, bottom = s.cy + bb.maxY;
    var sides = polygonSides(s.type);
    var corners = {
      rectangleCornerA: floatPoint(left, top),
      rectangleCornerB: floatPoint(right, top),
      rectangleCornerC: floatPoint(right, bottom),
      rectangleCornerD: floatPoint(left, bottom)
    };
    return {
      _obj: s.type === 'triangle' ? 'triangle' : 'polygon',
      sides: sides,
      keyOriginType: s.type === 'triangle' ? 7 : 8,
      keyOriginPolySides: sides,
      keyOriginShapeBBox: { _obj: 'classFloatRect', top: top, left: left, bottom: bottom, right: right },
      keyOriginBoxCorners: corners,
      keyOriginPolyPreviousTightBoxCorners: corners,
      keyOriginPolyTrueRectCorners: corners,
      keyOriginPolyPixelHSF: 1
    };
  }

  function strokeStyle(s) {
    var outline = s.style === 'outline' || s.kind === 'ring';
    return {
      _obj: 'strokeStyle',
      strokeStyleVersion: 2,
      strokeEnabled: true,
      fillEnabled: !outline,
      strokeStyleLineWidth: u(s.strokeWidth),
      strokeStyleLineDashOffset: { _unit: 'pointsUnit', _value: 0 },
      strokeStyleMiterLimit: 100,
      strokeStyleLineCapType: { _enum: 'strokeStyleLineCapType', _value: 'strokeStyleRoundCap' },
      strokeStyleLineJoinType: { _enum: 'strokeStyleLineJoinType', _value: 'strokeStyleRoundJoin' },
      strokeStyleLineAlignment: { _enum: 'strokeStyleLineAlignment', _value: 'strokeStyleAlignCenter' },
      strokeStyleScaleLock: false,
      strokeStyleStrokeAdjust: false,
      strokeStyleLineDashSet: [],
      strokeStyleBlendMode: { _enum: 'blendMode', _value: 'normal' },
      strokeStyleOpacity: { _unit: 'percentUnit', _value: 100 },
      strokeStyleContent: { _obj: 'solidColorLayer', color: rgbDesc(s.color) },
      strokeStyleResolution: 72
    };
  }

  function vectorMake(s) {
    var using = {
      _obj: 'contentLayer',
      name: s.name,
      type: { _obj: 'solidColorLayer', color: rgbDesc(s.color) },
      shape: shapeDescriptor(s),
      opacity: { _unit: 'percentUnit', _value: s.opacity }
    };
    if (s.style === 'outline' || s.style === 'both' || s.kind === 'ring') {
      using.strokeStyle = strokeStyle(s);
    }
    return { _obj: 'make', _target: [{ _ref: 'contentLayer' }], using: using };
  }

  function rasterCommands(s) {
    var cmds = [
      { _obj: 'make', _target: [{ _ref: 'layer' }], using: { _obj: 'layer', name: s.name } },
      {
        _obj: 'set',
        _target: selectionTarget(),
        to: { _obj: 'polygon', points: polyPoints(s.points) },
        antiAlias: true,
        feather: { _unit: 'pixelsUnit', _value: 0 }
      },
      {
        _obj: 'fill',
        using: { _enum: 'fillContents', _value: 'color' },
        color: rgbDesc(s.color),
        antiAlias: true,
        preserveTransparency: false
      },
      {
        _obj: 'set',
        _target: [{ _ref: 'layer', _enum: 'ordinal', _value: 'targetEnum' }],
        to: { _obj: 'layer', opacity: { _unit: 'percentUnit', _value: s.opacity } }
      }
    ];

    if (s.style === 'outline') {
      var k = 1 - (2 * s.strokeWidth) / Math.max(1, s.size);
      if (k > 0.05) {
        cmds.push({
          _obj: 'set',
          _target: selectionTarget(),
          to: { _obj: 'polygon', points: polyPoints(scalePolygon(s.points, s.cx, s.cy, k)) },
          antiAlias: true,
          feather: { _unit: 'pixelsUnit', _value: 0 }
        });
        cmds.push({
          _obj: 'clearEvent',
          _target: [{ _ref: 'layer', _enum: 'ordinal', _value: 'targetEnum' }]
        });
      }
    }
    cmds.push(DESELECT);
    return cmds;
  }

  function connectorQuad(c) {
    var dx = c.x2 - c.x1, dy = c.y2 - c.y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 0.0001) return null;
    var hw = Math.max(0.15, c.width / 2);
    var nx = (-dy / len) * hw, ny = (dx / len) * hw;
    var ux = (dx / len) * hw, uy = (dy / len) * hw;
    return [
      { x: c.x1 + nx - ux, y: c.y1 + ny - uy },
      { x: c.x2 + nx + ux, y: c.y2 + ny + uy },
      { x: c.x2 - nx + ux, y: c.y2 - ny + uy },
      { x: c.x1 - nx - ux, y: c.y1 - ny - uy }
    ];
  }

  function chunk(arr, n) {
    var out = [];
    for (var i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
    return out;
  }

  /* ------------------------------------------------------------- live state */
  var liveLayerIds = [];
  var liveDocId = null;
  var previewDocId = null;
  var LIVE_MAX_SHAPES = 450;
  var LIVE_MAX_CONNECTORS = 700;

  function findDocById(app, id) {
    if (!id || !app.documents) return null;
    for (var i = 0; i < app.documents.length; i++) {
      if (app.documents[i].id === id) return app.documents[i];
    }
    return null;
  }

  async function clearLiveLayers(bp, opts, docId) {
    if (!liveLayerIds.length) return;
    if (docId !== undefined && liveDocId !== null && liveDocId !== docId) {
      /* The tracked layers belong to another document. */
      liveLayerIds = [];
      liveDocId = null;
      return;
    }
    var ids = liveLayerIds.slice();
    liveLayerIds = [];
    for (var i = 0; i < ids.length; i++) {
      try {
        await bp([{ _obj: 'delete', _target: [{ _ref: 'layer', _id: ids[i] }] }], opts);
      } catch (e) { /* layer was already removed by the user */ }
    }
  }

  /* Remove live layers from the document we were drawing into when the user
     switches documents. Keeps every document free of stale preview layers. */
  async function purgeLiveDoc(app, bp, opts, keepDocId) {
    if (liveDocId === null || liveDocId === keepDocId) return;
    var oldId = liveDocId;
    var ids = liveLayerIds.slice();
    liveLayerIds = [];
    liveDocId = keepDocId;
    if (!ids.length) return;
    var oldDoc = findDocById(app, oldId);
    if (!oldDoc) return;
    try {
      await bp([{ _obj: 'select', _target: [{ _ref: 'document', _id: oldId }] }], opts);
      for (var i = 0; i < ids.length; i++) {
        try {
          await bp([{ _obj: 'delete', _target: [{ _ref: 'layer', _id: ids[i] }] }], opts);
        } catch (e) { /* layer was already removed */ }
      }
      if (keepDocId !== null && keepDocId !== undefined) {
        await bp([{ _obj: 'select', _target: [{ _ref: 'document', _id: keepDocId }] }], opts);
      }
    } catch (e) { /* best effort */ }
  }

  function readSelectionRectFromDoc(doc) {
    try {
      var b = doc.selection.bounds;
      if (!b) return null;
      var x = Number(b.left), y = Number(b.top);
      var w = Number(b.right) - x, h = Number(b.bottom) - y;
      if (!isFinite(x) || !isFinite(y) || !isFinite(w) || !isFinite(h)) return null;
      if (w < 1 || h < 1) return null;
      return { x: x, y: y, w: w, h: h };
    } catch (e) {
      return null;
    }
  }

  function readSelectionRect() {
    try {
      return readSelectionRectFromDoc(ps().app.activeDocument);
    } catch (e) {
      return null;
    }
  }

  function clampRect(r, W, H) {
    var x = Math.max(0, Math.min(W - 1, Math.round(Number(r && r.x) || 0)));
    var y = Math.max(0, Math.min(H - 1, Math.round(Number(r && r.y) || 0)));
    var w = Math.max(1, Math.min(W - x, Math.round(Number(r && r.w) || W)));
    var h = Math.max(1, Math.min(H - y, Math.round(Number(r && r.h) || H)));
    return { x: x, y: y, w: w, h: h };
  }

  function resolveRegion(state, W, H, doc) {
    var area = (state.output && state.output.area) || 'canvas';
    if (area === 'canvas') return { x: 0, y: 0, w: W, h: H };
    if (area === 'selection') {
      var sel = readSelectionRectFromDoc(doc);
      if (sel) return clampRect(sel, W, H);
    }
    var rect = (state.output && state.output.rect) || { x: 0, y: 0, w: W, h: H };
    return clampRect(rect, W, H);
  }

  /* ------------------------------------------------------------ live helpers */
  function circlePoly(cx, cy, r, n) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    return pts;
  }

  function rectPoly(cx, cy, w, h, rotation) {
    var hw = w / 2, hh = h / 2;
    var cos = Math.cos(rotation || 0), sin = Math.sin(rotation || 0);
    var corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
    var out = [];
    for (var i = 0; i < corners.length; i++) {
      var lx = corners[i][0], ly = corners[i][1];
      out.push({ x: cx + lx * cos - ly * sin, y: cy + lx * sin + ly * cos });
    }
    return out;
  }

  function liveOutlinePoints(s) {
    if (s.kind === 'ellipse' || s.kind === 'ring') {
      return circlePoly(s.cx, s.cy, s.size / 2, 44);
    }
    if (s.kind === 'rect') {
      return rectPoly(s.cx, s.cy, s.w, s.h, s.rotation);
    }
    return s.points;
  }

  function liveInnerPoints(s) {
    var k = 1 - (2 * (s.strokeWidth || 0)) / Math.max(1, s.size);
    if (k <= 0.08) return null;
    if (s.kind === 'ellipse' || s.kind === 'ring') {
      var innerR = Math.max(0.5, s.size / 2 - (s.strokeWidth || 0));
      return circlePoly(s.cx, s.cy, innerR, 44);
    }
    if (s.kind === 'rect') {
      return rectPoly(s.cx, s.cy, s.w * k, s.h * k, s.rotation);
    }
    return scalePolygon(s.points, s.cx, s.cy, k);
  }

  function setSelectionCmd(points) {
    return {
      _obj: 'set',
      _target: selectionTarget(),
      to: { _obj: 'polygon', points: polyPoints(points) },
      antiAlias: true,
      feather: { _unit: 'pixelsUnit', _value: 0 }
    };
  }

  function fillCmd(color) {
    return {
      _obj: 'fill',
      using: { _enum: 'fillContents', _value: 'color' },
      color: rgbDesc(color),
      antiAlias: true,
      preserveTransparency: false
    };
  }

  var CLEAR_ACTIVE = {
    _obj: 'clearEvent',
    _target: [{ _ref: 'layer', _enum: 'ordinal', _value: 'targetEnum' }]
  };

  async function makeLayer(bp, opts, name) {
    var res = await bp([{
      _obj: 'make',
      _target: [{ _ref: 'layer' }],
      using: { _obj: 'layer', name: name }
    }], opts);
    return res && res[0] && res[0].layerID;
  }

  async function setLayerOpacity(bp, opts, id, opacity) {
    if (!id) return;
    try {
      await bp([{
        _obj: 'set',
        _target: [{ _ref: 'layer', _id: id }],
        to: { _obj: 'layer', opacity: { _unit: 'percentUnit', _value: Math.max(0, Math.min(100, opacity)) } }
      }], opts);
    } catch (e) { /* cosmetic */ }
  }

  async function runChunks(bp, opts, cmds, size, onChunk) {
    var batches = chunk(cmds, size || 200);
    for (var i = 0; i < batches.length; i++) {
      await bp(batches[i], opts);
      if (onChunk) onChunk(i, batches.length);
    }
  }

  /* Draw the fast, single-layer-per-group raster preview used by live mode. */
  async function drawLive(bp, plan, state, opts, drawBackground) {
    var created = [];

    if (drawBackground && plan.bg !== 'transparent') {
      var bgId = await makeLayer(bp, opts, 'GridForge Live BG');
      if (bgId) {
        created.push(bgId);
        await bp([
          { _obj: 'select', _target: [{ _ref: 'layer', _id: bgId }] },
          { _obj: 'set', _target: selectionTarget(), to: { _enum: 'ordinal', _value: 'allEnum' } },
          fillCmd(GF.Color.hexToRgb(plan.bgColor)),
          DESELECT
        ], opts);
      }
    }

    if (plan.connectors.length) {
      var lineId = await makeLayer(bp, opts, 'GridForge Live Lines');
      if (lineId) {
        created.push(lineId);
        var lineCmds = [];
        for (var i = 0; i < plan.connectors.length; i++) {
          var quad = connectorQuad(plan.connectors[i]);
          if (!quad) continue;
          lineCmds.push(setSelectionCmd(quad));
          lineCmds.push(fillCmd(plan.connectors[i].color));
        }
        await runChunks(bp, opts, lineCmds, 200);
        await bp([DESELECT], opts);
        await setLayerOpacity(bp, opts, lineId, plan.connectorsOpacity || 100);
      }
    }

    if (plan.shapes.length) {
      var shapeId = await makeLayer(bp, opts, 'GridForge Live Shapes');
      if (shapeId) {
        created.push(shapeId);
        var cmds = [];
        for (var j = 0; j < plan.shapes.length; j++) {
          var s = plan.shapes[j];
          var outer = liveOutlinePoints(s);
          if (!outer || outer.length < 3) continue;
          cmds.push(setSelectionCmd(outer));
          cmds.push(fillCmd(s.color));
          if (s.style === 'outline' || s.kind === 'ring') {
            var inner = liveInnerPoints(s);
            if (inner && inner.length >= 3) {
              cmds.push(setSelectionCmd(inner));
              cmds.push(CLEAR_ACTIVE);
            }
          }
        }
        await runChunks(bp, opts, cmds, 200);
        await bp([DESELECT], opts);
        await setLayerOpacity(bp, opts, shapeId, state.color.opacity);
      }
    }

    return created;
  }

  async function ensurePreviewDoc(app, bp, state) {
    var W = Math.max(16, Math.round(Number(state.output.width) || 1080));
    var H = Math.max(16, Math.round(Number(state.output.height) || 1080));
    var res = Math.max(1, Math.round(Number(state.output.res) || 72));
    var doc = findDocById(app, previewDocId);
    if (doc && Math.round(doc.width) === W && Math.round(doc.height) === H) return doc;

    if (doc) {
      try {
        await bp([{ _obj: 'close', saving: false, _target: [{ _ref: 'document', _id: doc.id }] }], { synchronousExecution: false });
      } catch (e) { /* ignore */ }
      previewDocId = null;
    }

    var created = await app.createDocument({
      width: W,
      height: H,
      resolution: res,
      mode: 'RGBColorMode',
      fill: 'transparent'
    });
    if (!created) throw new Error('Photoshop could not create the preview document.');
    previewDocId = created.id;
    try {
      await bp([{
        _obj: 'rename',
        _target: [{ _ref: 'document', _id: created.id }],
        to: 'GridForge Preview'
      }], { synchronousExecution: false });
    } catch (e) { /* naming is cosmetic */ }
    return created;
  }

  async function closePreviewDoc(app, bp, opts) {
    if (previewDocId === null) return;
    var id = previewDocId;
    previewDocId = null;
    if (liveDocId === id) {
      liveLayerIds = [];
      liveDocId = null;
    }
    var doc = findDocById(app, id);
    if (!doc) return;
    try {
      await bp([{ _obj: 'close', saving: false, _target: [{ _ref: 'document', _id: id }] }], opts);
    } catch (e) { /* user may have closed it already */ }
  }

  /* --------------------------------------------------------------- live API */
  async function live(state) {
    var PS;
    try { PS = ps(); } catch (e) { return { ok: false, reason: 'Photoshop is not available' }; }
    var app = PS.app;
    var core = PS.core;
    var bp = PS.action.batchPlay;
    var opts = { synchronousExecution: false };
    var result = { ok: false, reason: 'Live preview did not run' };

    try {
      await core.executeAsModal(async function (ctx) {
        var useCurrent = state.output.target === 'current' && app.documents.length > 0;
        var doc = useCurrent ? app.activeDocument : await ensurePreviewDoc(app, bp, state);
        if (!doc) throw new Error('No document available for the live preview.');

        try {
          if (app.activeDocument !== doc) app.activeDocument = doc;
        } catch (e) { /* ignore */ }

        var W = Math.max(1, Math.round(doc.width));
        var H = Math.max(1, Math.round(doc.height));
        var region = resolveRegion(state, W, H, doc);
        var plan = GF.Plan.build(state, W, H, region);
        /* Keep the interactive preview responsive on very large grids. */
        if (plan.shapes.length > LIVE_MAX_SHAPES) plan.shapes = plan.shapes.slice(0, LIVE_MAX_SHAPES);
        if (plan.connectors.length > LIVE_MAX_CONNECTORS) plan.connectors = plan.connectors.slice(0, LIVE_MAX_CONNECTORS);

        if (liveDocId !== doc.id) {
          await purgeLiveDoc(app, bp, opts, doc.id);
        }

        var suspendId = null;
        try {
          suspendId = await ctx.hostControl.suspendHistory({ name: 'GridForge Live', documentID: doc.id });
        } catch (e) { /* history suspension is best-effort */ }

        try {
          await clearLiveLayers(bp, opts, doc.id);
          liveLayerIds = await drawLive(bp, plan, state, opts, doc.id === previewDocId);
        } finally {
          if (suspendId !== null && suspendId !== undefined && suspendId !== 4294967295) {
            try { await ctx.hostControl.resumeHistory(suspendId); } catch (e) { /* ignore */ }
          }
        }

        result = { ok: true, shapes: plan.shapes.length, layers: liveLayerIds.length, docId: doc.id };
      }, { commandName: 'GridForge — Live preview' });
    } catch (e) {
      result = { ok: false, reason: e && e.message ? e.message : String(e) };
    }
    return result;
  }

  /* ---------------------------------------------------------- final drawing */
  async function drawShapes(bp, plan, state, opts, ctx, progress) {
    var created = [];
    var total = plan.shapes.length || 1;
    var pendingVec = [];
    var pendingMeta = [];

    async function flushVec() {
      if (!pendingVec.length) return;
      var descs = pendingVec.slice();
      var metas = pendingMeta.slice();
      pendingVec = [];
      pendingMeta = [];

      var res = await bp(descs, opts);
      var ops = [];
      for (var i = 0; i < metas.length; i++) {
        var s = metas[i];
        var id = res && res[i] && res[i].layerID;
        if (id) {
          created.push(id);
          s._layerId = id;
          if (s.rotation && Math.abs(s.rotation) > 1e-4) {
            ops.push({
              _obj: 'transform',
              _target: [{ _ref: 'layer', _id: id }],
              angle: { _unit: 'angleUnit', _value: (s.rotation * 180 / Math.PI) },
              freeTransformCenterState: { _enum: 'quadCenterState', _value: 'QCSAverage' },
              _options: { dialogOptions: 'dontDisplay' }
            });
          }
          if (s.opacity < 99.99) {
            ops.push({
              _obj: 'set',
              _target: [{ _ref: 'layer', _id: id }],
              to: { _obj: 'layer', opacity: { _unit: 'percentUnit', _value: Math.max(0, Math.min(100, s.opacity)) } }
            });
          }
        }
      }
      if (ops.length) await bp(ops, opts);
    }

    for (var i = 0; i < plan.shapes.length; i++) {
      var s = plan.shapes[i];
      if (GF.Shapes.isVectorKind(s.kind)) {
        pendingVec.push(vectorMake(s));
        pendingMeta.push(s);
        if (pendingVec.length >= 40) await flushVec();
      } else {
        await flushVec();
        try {
          var res = await bp(rasterCommands(s), opts);
          if (res && res[0] && res[0].layerID) created.push(res[0].layerID);
        } catch (err) {
          /* one bad shape must not abort the whole grid */
          console.error('GridForge shape failed', s.name, err);
        }
      }

      if (i % 4 === 0 || i === plan.shapes.length - 1) {
        if (progress) progress(0.03 + 0.9 * ((i + 1) / total), 'Drawing shapes');
        if (ctx && ctx.isCancelled) throw new Error('Cancelled');
      }
    }
    await flushVec();
    return created;
  }

  async function drawConnectors(bp, plan, opts, ctx) {
    if (!plan.connectors.length) return [];
    var res = await bp([{
      _obj: 'make',
      _target: [{ _ref: 'layer' }],
      using: { _obj: 'layer', name: 'Connectors' }
    }], opts);
    var id = res && res[0] && res[0].layerID;
    if (!id) return [];

    var cmds = [];
    for (var i = 0; i < plan.connectors.length; i++) {
      var quad = connectorQuad(plan.connectors[i]);
      if (!quad) continue;
      cmds.push(setSelectionCmd(quad));
      cmds.push(fillCmd(plan.connectors[i].color));
    }
    await runChunks(bp, opts, cmds, 200, function () {
      if (ctx && ctx.isCancelled) throw new Error('Cancelled');
    });
    await bp([DESELECT], opts);
    await setLayerOpacity(bp, opts, id, plan.connectorsOpacity || 100);
    return [id];
  }

  function groupCommands(ids, name) {
    return [
      { _obj: 'select', _target: ids.map(function (id) { return { _ref: 'layer', _id: id }; }) },
      {
        _obj: 'make',
        _target: [{ _ref: 'layerSection' }],
        using: { _obj: 'layerSection', name: name },
        from: { _ref: 'layer', _enum: 'ordinal', _value: 'targetEnum' }
      }
    ];
  }

  async function run(plan, state, onProgress) {
    var PS = ps();
    var app = PS.app;
    var core = PS.core;
    var bp = PS.action.batchPlay;
    var created = [];
    var opts = { synchronousExecution: false };

    function progress(v, label) {
      if (onProgress) { try { onProgress(v, label); } catch (e) { /* ignore */ } }
    }

    await core.executeAsModal(async function (ctx) {
      var doc = null;
      var useCurrent = state.output.target === 'current' && app.documents.length > 0;

      if (useCurrent) {
        doc = app.activeDocument;
      } else {
        /* Reuse the live preview canvas: close it, then create the final doc. */
        await closePreviewDoc(app, bp, opts);
        doc = await app.createDocument({
          width: Math.round(plan.W),
          height: Math.round(plan.H),
          resolution: Math.max(1, Math.round(state.output.res || 72)),
          mode: 'RGBColorMode',
          fill: plan.bg === 'transparent' ? 'transparent' : 'white'
        });
        if (!doc) throw new Error('Photoshop could not create the document.');
      }

      /* Remove the live preview before committing a final grid. */
      if (useCurrent) {
        try { await purgeLiveDoc(app, bp, opts, doc.id); } catch (e) { /* ignore */ }
        try { await clearLiveLayers(bp, opts, doc.id); } catch (e) { /* ignore */ }
      }

      /* custom background — only for documents GridForge creates itself */
      if (!useCurrent && plan.bg !== 'transparent' && plan.bg !== 'white' && plan.bgColor) {
        try {
          await bp([
            { _obj: 'select', _target: [{ _ref: 'layer', _enum: 'ordinal', _value: 'back' }] },
            { _obj: 'set', _target: selectionTarget(), to: { _enum: 'ordinal', _value: 'allEnum' } },
            fillCmd(GF.Color.hexToRgb(plan.bgColor)),
            DESELECT
          ], opts);
        } catch (e) { /* background is cosmetic */ }
      }

      progress(0.02, 'Drawing connectors');
      created = created.concat(await drawConnectors(bp, plan, opts, ctx));

      var shapes = await drawShapes(bp, plan, state, opts, ctx, progress);
      created = created.concat(shapes);

      try { await bp([DESELECT], opts); } catch (e) { /* ignore */ }

      /* group everything */
      if (state.output.group && created.length > 1) {
        try {
          await bp(groupCommands(created, state.output.group), opts);
        } catch (e) {
          console.error('GridForge: could not group layers', e);
        }
      }

      progress(1, 'Done');
    }, { commandName: 'GridForge — Generate grid' });

    return { shapes: plan.shapes.length, layers: created.length };
  }

  async function clearLive() {
    var PS;
    try { PS = ps(); } catch (e) { return false; }
    var bp = PS.action.batchPlay;
    var core = PS.core;
    var opts = { synchronousExecution: false };
    try {
      await core.executeAsModal(async function (ctx) {
        var original = null;
        try { original = PS.app.activeDocument; } catch (e) { original = null; }
        var target = findDocById(PS.app, liveDocId) || original;
        if (!target) {
          liveLayerIds = [];
          liveDocId = null;
          return;
        }
        var switched = !!(original && original.id !== target.id);
        if (switched) {
          try {
            await bp([{ _obj: 'select', _target: [{ _ref: 'document', _id: target.id }] }], opts);
          } catch (e) { /* best effort */ }
        }
        var suspendId = null;
        try {
          suspendId = await ctx.hostControl.suspendHistory({ name: 'GridForge — Clear live preview', documentID: target.id });
        } catch (e) { /* best-effort */ }
        try {
          await clearLiveLayers(bp, opts, target.id);
        } finally {
          if (suspendId !== null && suspendId !== undefined && suspendId !== 4294967295) {
            try { await ctx.hostControl.resumeHistory(suspendId); } catch (e) { /* ignore */ }
          }
        }
        if (switched) {
          try {
            await bp([{ _obj: 'select', _target: [{ _ref: 'document', _id: original.id }] }], opts);
          } catch (e) { /* best effort */ }
        }
        liveDocId = null;
      }, { commandName: 'GridForge — Clear live preview' });
      return true;
    } catch (e) {
      return false;
    }
  }

  GF.Render = {
    run: run,
    live: live,
    readSelectionRect: readSelectionRect,
    clearLive: clearLive,
    /* exposed for testing/inspection */
    _shapeDescriptor: shapeDescriptor,
    _vectorMake: vectorMake,
    _rasterCommands: rasterCommands,
    _connectorQuad: connectorQuad,
    _liveOutlinePoints: liveOutlinePoints,
    _liveInnerPoints: liveInnerPoints,
    _resolveRegion: resolveRegion,
    _groupCommands: groupCommands
  };
})();

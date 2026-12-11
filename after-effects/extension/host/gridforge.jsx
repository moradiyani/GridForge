/* GridForge AE — ExtendScript host for After Effects (CEP).
   Loaded automatically by the panel manifest. Exposes GF_AE with:
     GF_AE.generate(json)  build or rebuild the GridForge layer group
     GF_AE.clear(json)     remove only GridForge-generated layers
     GF_AE.getInfo()       active composition info for the panel
   Every mutation runs inside a single undo group, so one Ctrl/Cmd+Z
   undoes a whole Generate or Live sync, exactly like native AE edits. */
var GF_AE = (function () {
  var TAU = Math.PI * 2;
  var MARK = "GridForge";
  var MARK_ROOT = "GridForge root";

  /* ---------------- helpers ---------------- */

  function P(parent, match) {
    if (!parent) return null;
    try { return parent.property(match); } catch (e) { return null; }
  }

  function setVal(prop, v) {
    if (prop) { try { prop.setValue(v); } catch (e) {} }
  }

  function keyAt(prop, t, v) {
    if (!prop) return;
    try { prop.setValueAtTime(Math.max(0, t), v); } catch (e) {}
  }

  function num(v, d) {
    var n = parseFloat(v);
    return isNaN(n) ? d : n;
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function parseJSON(s) {
    if (typeof JSON !== "undefined" && JSON && JSON.parse) return JSON.parse(s);
    return eval("(" + s + ")");
  }

  function esc(s) {
    return String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  }

  function okJSON(fields) {
    var parts = ['"ok":true'];
    for (var k in fields) {
      if (!fields.hasOwnProperty(k)) continue;
      var v = fields[k];
      if (typeof v === "boolean") parts.push('"' + k + '":' + (v ? "true" : "false"));
      else if (typeof v === "number") parts.push('"' + k + '":' + v);
      else parts.push('"' + k + '":"' + esc(v) + '"');
    }
    return "{" + parts.join(",") + "}";
  }

  function errJSON(msg) {
    return '{"ok":false,"error":"' + esc(msg) + '"}';
  }

  function colorArr(c) {
    if (!c) return [1, 1, 1, 1];
    return [clamp(num(c.r, 255) / 255, 0, 1), clamp(num(c.g, 255) / 255, 0, 1), clamp(num(c.b, 255) / 255, 0, 1), 1];
  }

  function hexToRgbArr(hex) {
    var h = String(hex || "").replace(/^#/, "");
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return [1, 1, 1];
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  }

  function easePair(kind) {
    /* Returns [firstKeyEase, lastKeyEase] KeyframeEase arrays (or null). */
    if (kind === "linear") return [[new KeyframeEase(0, 0)], [new KeyframeEase(0, 0)]];
    if (kind === "easeout") return [null, [new KeyframeEase(0, 75)]];
    if (kind === "easein") return [[new KeyframeEase(0, 75)], null];
    if (kind === "back") return [null, [new KeyframeEase(0, 75)]];
    return null; /* smooth = AE auto-bezier defaults */
  }

  function applyEase(prop, easing, firstKey, lastKey) {
    if (!prop || easing === "smooth") return;
    var pair = easePair(easing);
    if (!pair) return;
    try {
      if (pair[0]) prop.setTemporalEaseAtKey(firstKey, pair[0], pair[0]);
    } catch (e) {}
    try {
      if (pair[1]) prop.setTemporalEaseAtKey(lastKey, pair[1], pair[1]);
    } catch (e) {}
  }

  function transformOf(layer) {
    return P(layer, "ADBE Transform Group");
  }

  /* ---------------- project helpers ---------------- */

  function findCompByName(name) {
    for (var i = 1; i <= app.project.numItems; i++) {
      var it = app.project.item(i);
      if (it instanceof CompItem && it.name === name) return it;
    }
    return null;
  }

  function isGridForgeLayer(L) {
    var c = "";
    try { c = L.comment || ""; } catch (e) {}
    return c === MARK || c === MARK_ROOT;
  }

  function clearComp(comp) {
    var removed = 0;
    for (var i = comp.numLayers; i >= 1; i--) {
      var L = comp.layer(i);
      if (isGridForgeLayer(L)) { L.remove(); removed++; }
    }
    return removed;
  }

  function hasGridForge(comp) {
    for (var i = 1; i <= comp.numLayers; i++) {
      if (isGridForgeLayer(comp.layer(i))) return true;
    }
    return false;
  }

  function resolveTarget(plan) {
    var out = plan.output || {};
    var created = false;
    var comp = null;
    if (out.target === "active") {
      var active = app.project.activeItem;
      if (!(active instanceof CompItem)) {
        throw new Error("No active composition. Open a comp in After Effects, then press Generate.");
      }
      comp = active;
    } else {
      var name = out.compName || "GridForge";
      comp = findCompByName(name);
      if (!comp) {
        comp = app.project.items.addComp(name, num(out.width, 1920), num(out.height, 1080), 1, num(out.duration, 6), num(out.fps, 30));
        created = true;
      } else {
        /* Reuse: keep the user's comp settings, only layers are rebuilt. */
        try { comp.openInViewer(); } catch (e) {}
      }
    }
    return { comp: comp, created: created };
  }

  /* ---------------- shape construction ---------------- */

  function addFill(gc, arr, opacity) {
    var fill = null;
    try { fill = gc.addProperty("ADBE Vector Graphic - Fill"); } catch (e) {}
    if (!fill) return;
    setVal(P(fill, "ADBE Vector Fill Color"), arr);
    setVal(P(fill, "ADBE Vector Fill Opacity"), opacity);
  }

  function addStroke(gc, arr, width, opacity) {
    var stroke = null;
    try { stroke = gc.addProperty("ADBE Vector Graphic - Stroke"); } catch (e) {}
    if (!stroke) return;
    setVal(P(stroke, "ADBE Vector Stroke Color"), arr);
    setVal(P(stroke, "ADBE Vector Stroke Width"), width);
    setVal(P(stroke, "ADBE Vector Stroke Opacity"), opacity);
  }

  function customPath(gc, localPoints, closed) {
    var pg = null;
    try { pg = gc.addProperty("ADBE Vector Shape - Group"); } catch (e) {}
    if (!pg) return;
    var verts = [];
    var it = [];
    var ot = [];
    for (var i = 0; i < localPoints.length; i++) {
      verts.push([num(localPoints[i].x, 0), num(localPoints[i].y, 0)]);
      it.push([0, 0]);
      ot.push([0, 0]);
    }
    var shp = new Shape();
    shp.vertices = verts;
    shp.inTangents = it;
    shp.outTangents = ot;
    shp.closed = !!closed;
    var pathProp = P(pg, "ADBE Vector Shape");
    if (pathProp) { try { pathProp.setValue(shp); } catch (e) {} }
  }

  function addPath(gc, shape) {
    if (shape.kind === "rect") {
      var rp = null;
      try { rp = gc.addProperty("ADBE Vector Shape - Rect"); } catch (e) {}
      if (rp) {
        setVal(P(rp, "ADBE Vector Rect Size"), [num(shape.w, shape.size||10), num(shape.h, shape.size||10)]);
        setVal(P(rp, "ADBE Vector Rect Roundness"), Math.max(0, num(shape.radius, 0)));
      }
    } else if (shape.kind === "ellipse" || shape.kind === "ring") {
      var ep = null;
      try { ep = gc.addProperty("ADBE Vector Shape - Ellipse"); } catch (e) {}
      if (ep) {
        setVal(P(ep, "ADBE Vector Ellipse Size"), [num(shape.w, shape.size||10), num(shape.h, shape.size||10)]);
      }
    } else {
      customPath(gc, shape.localPoints || [], true);
    }
  }

  /* ---------------- animation ---------------- */

  function applyEntrance(layer, shape, motion) {
    var tr = transformOf(layer);
    if (!tr) return;
    var posP = P(tr, "ADBE Position");
    var rotP = P(tr, "ADBE Rotate Z");
    var sclP = P(tr, "ADBE Scale");
    var opP = P(tr, "ADBE Opacity");
    var basePos = [num(shape.cx, 0), num(shape.cy, 0)];
    var baseRot = num(shape.rotationDeg, 0);
    var baseOp = clamp(num(shape.opacity, 100), 0, 100);
    var kind = motion.entrance || "none";
    var d = Math.max(0, num(shape.delay, 0));
    var D = Math.max(0.05, num(motion.duration, 0.6));
    var easing = motion.easing || "smooth";
    var back = easing === "back";

    if (kind === "none") {
      setVal(posP, basePos);
      setVal(rotP, baseRot);
      setVal(sclP, [100, 100]);
      setVal(opP, baseOp);
      return;
    }

    function fadeIn(until) {
      keyAt(opP, d, 0);
      keyAt(opP, d + until, baseOp);
      applyEase(opP, easing, 1, opP ? opP.numKeys : 1);
    }

    if (kind === "fade") {
      fadeIn(D);
    } else if (kind === "scale") {
      keyAt(sclP, d, [0, 0]);
      keyAt(sclP, d + D, [100, 100]);
      applyEase(sclP, easing, 1, sclP ? sclP.numKeys : 1);
      fadeIn(D * 0.5);
    } else if (kind === "pop") {
      var over = back ? 120 : 112;
      keyAt(sclP, d, [0, 0]);
      keyAt(sclP, d + D * 0.72, [over, over]);
      keyAt(sclP, d + D, [100, 100]);
      applyEase(sclP, easing, 1, sclP ? sclP.numKeys : 1);
      fadeIn(D * 0.45);
    } else if (kind === "slide") {
      var off = 170;
      keyAt(posP, d, [basePos[0], basePos[1] + off]);
      if (back) keyAt(posP, d + D * 0.8, [basePos[0], basePos[1] - off * 0.08]);
      keyAt(posP, d + D, basePos);
      applyEase(posP, easing, 1, posP ? posP.numKeys : 1);
      fadeIn(D * 0.5);
    } else if (kind === "rotate") {
      keyAt(rotP, d, baseRot - 120);
      keyAt(rotP, d + D, baseRot);
      applyEase(rotP, easing, 1, rotP ? rotP.numKeys : 1);
      keyAt(sclP, d, [40, 40]);
      keyAt(sclP, d + D, [100, 100]);
      applyEase(sclP, easing, 1, sclP ? sclP.numKeys : 1);
      fadeIn(D * 0.45);
    } else if (kind === "bounce") {
      var fr = [0, 0.35, 0.55, 0.72, 0.86, 1];
      var vv = [0, 118, 88, 106, 97, 100];
      for (var i = 0; i < fr.length; i++) keyAt(sclP, d + D * fr[i], [vv[i], vv[i]]);
      fadeIn(D * 0.35);
    } else {
      setVal(posP, basePos);
      setVal(rotP, baseRot);
      setVal(sclP, [100, 100]);
      setVal(opP, baseOp);
      return;
    }

    /* Base transform values (also the values before the first key). */
    if (kind !== "slide") setVal(posP, basePos);
    setVal(rotP, basePos !== null ? baseRot : 0);
    if (kind === "fade") setVal(sclP, [100, 100]);
  }

  function applyLoop(group, shape, motion, compDuration) {
    var loop = motion.loop || "none";
    if (loop === "none" || !group) return;
    var gt = P(group, "ADBE Vector Transform Group");
    if (!gt) return;
    var speed = Math.max(0.05, num(motion.loopSpeed, 0.8));
    var amount = Math.max(0, num(motion.loopAmount, 0));
    var D = Math.max(0.05, num(motion.duration, 0.6));
    var start = (motion.entrance && motion.entrance !== "none") ? num(shape.delay, 0) + D : 0;
    var end = num(compDuration, 6);
    if (end <= start) return;
    var phase = num(shape.delay, 0) * speed * TAU;

    if (loop === "spin") {
      var rotP = P(gt, "ADBE Vector Rotation");
      var dps = clamp(amount, 0, 720);
      if (dps <= 0) dps = 45;
      keyAt(rotP, start, 0);
      keyAt(rotP, end, dps * (end - start));
      if (rotP) applyEase(rotP, "linear", 1, rotP.numKeys);
      return;
    }

    var step = clamp(1 / (speed * 10), 0.05, 0.25);
    var sclP = P(gt, "ADBE Vector Scale");
    var posP = P(gt, "ADBE Vector Position");
    var opP = P(gt, "ADBE Vector Group Opacity");
    var t, ph, s;
    for (t = start; t <= end + 1e-6; t += step) {
      ph = (t - start) * speed * TAU + phase;
      s = Math.sin(ph);
      if (loop === "pulse") {
        var a = 100 + clamp(amount, 0, 60) * s;
        keyAt(sclP, t, [a, a]);
      } else if (loop === "wave") {
        var a2 = 100 + clamp(amount, 0, 60) * s;
        keyAt(sclP, t, [100, a2]);
      } else if (loop === "float") {
        keyAt(posP, t, [0, clamp(amount, 0, 120) * s]);
      } else if (loop === "breathe") {
        var amp = clamp(amount, 0, 90);
        keyAt(opP, t, 100 - amp * (0.5 + 0.5 * s));
      }
    }
  }

  /* ---------------- builders ---------------- */

  function buildShapeLayer(comp, root, shape, motion, compDuration, groupName) {
    var layer = comp.layers.addShape();
    layer.name = groupName + " :: " + shape.name;
    layer.comment = MARK;
    try { layer.label = 13; } catch (e) {}
    var group = null;
    try { group = layer.content.addProperty("ADBE Vector Group"); } catch (e) {}
    if (!group) return layer;
    group.name = "Shape";
    var gc = group.content;
    addPath(gc, shape);
    var arr = colorArr(shape.color);
    var op = clamp(num(shape.opacity, 100), 0, 100);
    if (shape.style !== "outline" && shape.type !== "ring") addFill(gc, arr, op);
    if (shape.style !== "fill" || shape.type === "ring") addStroke(gc, arr, num(shape.strokeWidth, 2), op);
    if (root) { try { layer.parent = root; } catch (e) {} }
    applyEntrance(layer, shape, motion);
    applyLoop(group, shape, motion, compDuration);
    return layer;
  }

  function buildConnectorLayer(comp, root, plan, groupName) {
    if (!plan.connectors || !plan.connectors.length) return null;
    var layer = comp.layers.addShape();
    layer.name = groupName + " :: Connectors";
    layer.comment = MARK;
    try { layer.label = 13; } catch (e) {}
    var tr = transformOf(layer);
    if (tr) {
      setVal(P(tr, "ADBE Anchor Point"), [0, 0]);
      setVal(P(tr, "ADBE Position"), [0, 0]);
    }
    var drawDur = clamp(num(plan.motion.duration, 0.6) * 0.7, 0.15, 2);
    for (var i = 0; i < plan.connectors.length; i++) {
      var c = plan.connectors[i];
      var group = null;
      try { group = layer.content.addProperty("ADBE Vector Group"); } catch (e) {}
      if (!group) continue;
      group.name = "Line " + (i + 1);
      var gc = group.content;
      customPath(gc, [{ x: c.x1, y: c.y1 }, { x: c.x2, y: c.y2 }], false);
      addStroke(gc, colorArr(c.color), num(c.width, 1), clamp(num(plan.connectorsOpacity, 100), 0, 100));
      if (plan.drawOn) {
        var trim = null;
        try { trim = gc.addProperty("ADBE Vector Filter - Trim"); } catch (e) {}
        if (trim) {
          var startP = P(trim, "ADBE Vector Trim Start");
          var endP = P(trim, "ADBE Vector Trim End");
          setVal(startP, 0);
          var d0 = Math.max(0, num(c.delay, 0));
          keyAt(endP, d0, 0);
          keyAt(endP, d0 + drawDur, 100);
          applyEase(endP, plan.motion.easing || "smooth", 1, endP ? endP.numKeys : 1);
        }
      }
    }
    if (root) { try { layer.parent = root; } catch (e) {} }
    return layer;
  }

  /* ---------------- public API ---------------- */

  function generate(jsonStr) {
    var plan = null;
    try {
      plan = parseJSON(jsonStr);
      var out = plan.output || {};
      var groupName = out.group || "GridForge";
      var target = resolveTarget(plan);
      var comp = target.comp;
      var motion = plan.motion || {};

      app.beginUndoGroup("Generate GridForge");
      var removed = 0;
      try {
        removed = clearComp(comp);

        var compDuration = num(comp.duration, 6);
        if (target.created) {
          compDuration = Math.max(num(out.duration, 6), num(plan.animEnd, 0) + 0.25);
          try { comp.duration = compDuration; } catch (e) {}
          try { comp.frameRate = num(out.fps, 30); } catch (e) {}
        }

        /* Root null parents every generated layer (identity transform). */
        var root = comp.layers.addNull();
        root.name = groupName + " :: GridForge";
        root.comment = MARK_ROOT;
        try { root.label = 13; } catch (e) {}
        var rtr = transformOf(root);
        if (rtr) {
          setVal(P(rtr, "ADBE Anchor Point"), [0, 0]);
          setVal(P(rtr, "ADBE Position"), [0, 0]);
        }

        /* Background (new compositions only — never paint over user work). */
        if (plan.bg && plan.bg !== "transparent") {
          var arr = plan.bg === "custom" || plan.bg === "dark" || plan.bg === "white"
            ? hexToRgbArr(plan.bgColor)
            : [1, 1, 1];
          var bg = comp.layers.addSolid(arr, groupName + " :: Background", num(comp.width, plan.W), num(comp.height, plan.H), 1, compDuration);
          bg.comment = MARK;
          try { bg.parent = root; } catch (e) {}
        }

        buildConnectorLayer(comp, root, plan, groupName);

        var shapes = plan.shapes || [];
        for (var i = 0; i < shapes.length; i++) {
          buildShapeLayer(comp, root, shapes[i], motion, compDuration, groupName);
        }

        try { comp.openInViewer(); } catch (e) {}
      } catch (e) {
        try { app.endUndoGroup(); } catch (e2) {}
        throw e;
      }
      app.endUndoGroup();

      return okJSON({
        comp: comp.name,
        shapes: shapes_count(plan),
        connectors: plan.connectors ? plan.connectors.length : 0,
        removed: removed,
        created: target.created ? true : false
      });
    } catch (err) {
      return errJSON(err && err.message ? err.message : String(err));
    }
  }

  function shapes_count(plan) {
    return plan && plan.shapes ? plan.shapes.length : 0;
  }

  function clear(jsonStr) {
    try {
      var req = jsonStr ? parseJSON(jsonStr) : {};
      var out = req.output || {};
      var comp = null;
      if (out.target === "active") {
        var active = app.project.activeItem;
        if (!(active instanceof CompItem)) throw new Error("No active composition.");
        comp = active;
      } else {
        comp = findCompByName(out.compName || "GridForge");
        if (!comp) return okJSON({ removed: 0, comp: "" });
      }
      app.beginUndoGroup("Clear GridForge");
      var removed = clearComp(comp);
      app.endUndoGroup();
      return okJSON({ removed: removed, comp: comp.name });
    } catch (err) {
      return errJSON(err && err.message ? err.message : String(err));
    }
  }

  function getInfo() {
    try {
      var active = app.project.activeItem;
      if (active instanceof CompItem) {
        return okJSON({
          comp: active.name,
          width: num(active.width, 0),
          height: num(active.height, 0),
          duration: num(active.duration, 0),
          fps: num(active.frameRate, 0),
          hasGridForge: hasGridForge(active) ? true : false
        });
      }
      return '{"ok":true,"comp":""}';
    } catch (err) {
      return errJSON(err && err.message ? err.message : String(err));
    }
  }

  return { generate: generate, clear: clear, getInfo: getInfo };
})();

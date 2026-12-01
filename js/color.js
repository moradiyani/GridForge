/* GridForge — color helpers */
(function () {
  var GF = (window.GF = window.GF || {});

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function hexToRgb(hex) {
    if (!hex) return { r: 0, g: 0, b: 0 };
    var h = String(hex).trim().replace(/^#/, '');
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return { r: 0, g: 0, b: 0 };
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16)
    };
  }

  function toHex2(n) {
    var s = Math.round(clamp(n, 0, 255)).toString(16);
    return s.length === 1 ? '0' + s : s;
  }

  function rgbToHex(c) {
    return '#' + toHex2(c.r) + toHex2(c.g) + toHex2(c.b);
  }

  function css(c, alpha) {
    if (alpha === undefined || alpha >= 1) return rgbToHex(c);
    return 'rgba(' + Math.round(c.r) + ',' + Math.round(c.g) + ',' + Math.round(c.b) + ',' + (Math.round(alpha * 1000) / 1000) + ')';
  }

  function mix(a, b, t) {
    t = clamp(t, 0, 1);
    return {
      r: a.r + (b.r - a.r) * t,
      g: a.g + (b.g - a.g) * t,
      b: a.b + (b.b - a.b) * t
    };
  }

  function rgbToHsl(c) {
    var r = c.r / 255, g = c.g / 255, b = c.b / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h = 0, s = 0, l = (max + min) / 2;
    var d = max - min;
    if (d > 1e-6) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return { h: h * 360, s: s, l: l };
  }

  function hslToRgb(hsl) {
    var h = ((hsl.h % 360) + 360) % 360 / 360;
    var s = clamp(hsl.s, 0, 1), l = clamp(hsl.l, 0, 1);
    if (s === 0) {
      var v = Math.round(l * 255);
      return { r: v, g: v, b: v };
    }
    function hue2rgb(p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    return {
      r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
      g: Math.round(hue2rgb(p, q, h) * 255),
      b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255)
    };
  }

  function shiftHue(c, deg) {
    var hsl = rgbToHsl(c);
    hsl.h += deg;
    return hslToRgb(hsl);
  }

  function adjust(c, dh, ds, dl) {
    var hsl = rgbToHsl(c);
    hsl.h += (dh || 0);
    hsl.s = clamp(hsl.s + (ds || 0), 0, 1);
    hsl.l = clamp(hsl.l + (dl || 0), 0, 1);
    return hslToRgb(hsl);
  }

  function luminance(c) {
    return (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255;
  }

  /* A coherent palette derived from the two chosen colors. */
  function palette(c1, c2) {
    return [
      c1,
      c2,
      mix(c1, c2, 0.5),
      shiftHue(c1, 118),
      shiftHue(c2, -118),
      adjust(c1, 0, -0.08, 0.14)
    ];
  }

  function isValidHex(hex) {
    return /^#?[0-9a-fA-F]{6}$/.test(String(hex || '').trim());
  }

  function normalizeHex(hex) {
    var h = String(hex || '').trim();
    if (h.charAt(0) !== '#') h = '#' + h;
    return h.toUpperCase();
  }

  GF.Color = {
    clamp: clamp,
    hexToRgb: hexToRgb,
    rgbToHex: rgbToHex,
    css: css,
    mix: mix,
    rgbToHsl: rgbToHsl,
    hslToRgb: hslToRgb,
    shiftHue: shiftHue,
    adjust: adjust,
    luminance: luminance,
    palette: palette,
    isValidHex: isValidHex,
    normalizeHex: normalizeHex
  };
})();

/* JARVIS core visualizer (Milestone 1)
   Canvas-drawn animated AI core with four states:
   idle, listening, thinking, speaking.

   Honest note on the radial bars:
   - With "Live microphone waveform" ON, they show the real microphone spectrum.
   - Otherwise they are a decorative animation that reflects the state only. */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var BARS = 72;

  var STATES = {
    idle:      { speed: 0.35, glow: 0.55, pulse: 0.025 },
    listening: { speed: 0.9,  glow: 0.9,  pulse: 0.05 },
    thinking:  { speed: 2.1,  glow: 0.8,  pulse: 0.035 },
    speaking:  { speed: 1.2,  glow: 1.0,  pulse: 0.07 }
  };

  function hexToRgb(hex) {
    var h = (hex || '').replace('#', '').trim();
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n) || h.length !== 6) return [77, 225, 255];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  function CoreVisualizer(canvas) {
    var self = this;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = 'idle';
    this.level = 0;
    this.smoothLevel = 0;
    this.spectrum = null;
    this.t = 0;
    this.last = 0;
    this.reduced = false;
    this.w = 0; this.h = 0; this.dpr = 1;
    this.colA = [77, 225, 255];
    this.colB = [138, 123, 255];

    this.refreshColors();
    this._onResize = function () { self.resize(); };
    window.addEventListener('resize', this._onResize);
    if ('ResizeObserver' in window) {
      new ResizeObserver(this._onResize).observe(canvas.parentElement);
    }
    this.resize();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  CoreVisualizer.prototype.refreshColors = function () {
    var cs = getComputedStyle(document.documentElement);
    this.colA = hexToRgb(cs.getPropertyValue('--accent'));
    this.colB = hexToRgb(cs.getPropertyValue('--accent-2'));
  };
  CoreVisualizer.prototype.setState = function (s) { if (STATES[s]) this.state = s; };
  CoreVisualizer.prototype.setLevel = function (v) { this.level = Math.max(0, Math.min(1, v || 0)); };
  CoreVisualizer.prototype.setSpectrum = function (arr) { this.spectrum = arr || null; };
  CoreVisualizer.prototype.setReduced = function (b) { this.reduced = !!b; };

  CoreVisualizer.prototype.resize = function () {
    var r = this.canvas.parentElement.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = r.width; this.h = r.height; this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.round(r.width * dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * dpr));
  };

  CoreVisualizer.prototype._loop = function (ts) {
    var dt = this.last ? Math.min(0.05, (ts - this.last) / 1000) : 0.016;
    this.last = ts;
    var cfg = STATES[this.state];
    var motion = this.reduced ? 0.25 : 1;
    this.t += dt * cfg.speed * motion;
    this.draw(cfg, motion);
    requestAnimationFrame(this._loop);
  };

  CoreVisualizer.prototype.draw = function (cfg, motion) {
    var ctx = this.ctx, w = this.w, h = this.h, t = this.t;
    if (!w || !h) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var cx = w / 2, cy = h / 2;
    var R = Math.min(w, h) / 2;
    var A = this.colA, B = this.colB;
    var state = this.state;
    this.smoothLevel += (this.level - this.smoothLevel) * 0.2;

    var pulse;
    if (state === 'speaking') pulse = cfg.pulse * (0.6 + 0.4 * Math.sin(t * 9) + 0.3 * Math.sin(t * 5.3));
    else if (state === 'listening') pulse = cfg.pulse + this.smoothLevel * 0.14;
    else pulse = cfg.pulse * Math.sin(t * 2.2);
    var r = R * 0.36 * (1 + pulse * motion);

    // ambient glow
    var g = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, R);
    g.addColorStop(0, rgba(A, 0.28 * cfg.glow));
    g.addColorStop(0.5, rgba(B, 0.08 * cfg.glow));
    g.addColorStop(1, rgba(A, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // radial bars
    var useSpectrum = this.spectrum && state === 'listening';
    ctx.lineWidth = Math.max(1.6, R * 0.014);
    ctx.lineCap = 'round';
    for (var i = 0; i < BARS; i++) {
      var ang = (i / BARS) * TAU - Math.PI / 2 + t * 0.12;
      var v;
      if (useSpectrum) {
        var half = BARS / 2;
        var k = i < half ? i : BARS - 1 - i;
        var idx = Math.min(this.spectrum.length - 1, Math.floor((k / half) * this.spectrum.length * 0.75));
        v = this.spectrum[idx] / 255;
      } else if (state === 'speaking') {
        v = 0.12 + 0.3 * Math.abs(Math.sin(t * 6 + i * 0.7) * Math.sin(t * 2.3 + i * 0.2));
      } else if (state === 'thinking') {
        var d = Math.cos(ang - t * 3);
        v = 0.07 + 0.38 * Math.pow(Math.max(0, d), 4);
      } else if (state === 'listening') {
        v = 0.1 + 0.08 * Math.sin(t * 3 + i * 0.5);
      } else {
        v = 0.05 + 0.025 * Math.sin(t * 2 + i * 0.4);
      }
      var inner = r * 1.34;
      var outer = inner + r * (0.08 + v * 0.62);
      var cos = Math.cos(ang), sin = Math.sin(ang);
      ctx.strokeStyle = rgba(i % 2 ? B : A, 0.35 + Math.min(1, v) * 0.6);
      ctx.beginPath();
      ctx.moveTo(cx + cos * inner, cy + sin * inner);
      ctx.lineTo(cx + cos * outer, cy + sin * outer);
      ctx.stroke();
    }

    // rings
    ctx.lineWidth = 1.4;
    ctx.setLineDash([R * 0.05, R * 0.035]);
    ctx.strokeStyle = rgba(A, 0.5 * cfg.glow);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.16, t * 0.7, t * 0.7 + TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 2;
    ctx.strokeStyle = rgba(B, 0.65);
    for (var s = 0; s < 3; s++) {
      var a0 = -t * 0.5 + (s * TAU) / 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 2.2, a0, a0 + 0.9);
      ctx.stroke();
    }

    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(A, 0.25);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.5, 0, TAU);
    ctx.stroke();
    var da = t * 0.9;
    ctx.fillStyle = rgba(A, 0.95);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(da) * r * 2.5, cy + Math.sin(da) * r * 2.5, Math.max(2, R * 0.016), 0, TAU);
    ctx.fill();

    if (state === 'thinking') {
      for (var j = 0; j < 3; j++) {
        var oa = t * 2.4 + (j * TAU) / 3;
        ctx.fillStyle = rgba(B, 0.9);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(oa) * r * 1.62, cy + Math.sin(oa) * r * 1.62, Math.max(2.5, R * 0.02), 0, TAU);
        ctx.fill();
      }
    }

    // orb
    ctx.save();
    ctx.shadowColor = rgba(A, 0.85 * cfg.glow);
    ctx.shadowBlur = r * 0.9;
    var og = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.32, r * 0.05, cx, cy, r);
    og.addColorStop(0, 'rgba(255,255,255,0.95)');
    og.addColorStop(0.35, rgba(A, 0.92));
    og.addColorStop(0.8, rgba(B, 0.78));
    og.addColorStop(1, rgba(B, 0.38));
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, t * 1.3, t * 1.3 + 1.6);
    ctx.stroke();
  };

  window.CoreVisualizer = CoreVisualizer;
})();
/* JARVIS voice module (Milestone 1)
   - VoiceInput : browser SpeechRecognition (Chrome on Android uses Google's speech service)
   - VoiceOutput: browser speechSynthesis (uses the phone's text-to-speech engine)
   - MicLevel   : optional live microphone spectrum (analysed locally, never recorded) */
(function () {
  'use strict';

  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  var Voice = {
    inputSupported: !!SR,
    outputSupported: ('speechSynthesis' in window) && ('SpeechSynthesisUtterance' in window),
    secure: !!window.isSecureContext
  };

  /* ---------- Speech recognition ---------- */
  function VoiceInput(handlers) {
    this.h = handlers || {};
    this.rec = null;
    this.active = false;
    this.finalText = '';
    this.lastError = null;
  }

  VoiceInput.prototype.start = function (lang) {
    var self = this;
    if (!SR) throw new Error('unsupported');
    if (this.active || this.rec) return;

    var rec = new SR();
    rec.lang = lang || 'en-IN';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    this.finalText = '';
    this.lastError = null;

    rec.onstart = function () {
      self.active = true;
      if (self.h.onStart) self.h.onStart();
    };
    rec.onresult = function (e) {
      var interim = '';
      for (var i = e.resultIndex; i < e.results.length; i++) {
        var res = e.results[i];
        if (res.isFinal) self.finalText += res[0].transcript;
        else interim += res[0].transcript;
      }
      if (self.h.onInterim) self.h.onInterim((self.finalText + interim).trim());
    };
    rec.onerror = function (e) {
      self.lastError = e.error;
    };
    rec.onend = function () {
      var text = self.finalText.trim();
      var err = self.lastError;
      self.active = false;
      self.rec = null;
      self.lastError = null;
      if (self.h.onEnd) self.h.onEnd(text, err);
    };

    this.rec = rec;
    rec.start();
  };

  VoiceInput.prototype.stop = function () {
    if (this.rec) { try { this.rec.stop(); } catch (e) { /* ignore */ } }
  };

  /* ---------- Speech synthesis ---------- */
  function splitIntoChunks(text, max) {
    var parts = String(text).replace(/\s+/g, ' ').trim().match(/[^.!?\n]+[.!?]*\s*/g) || [text];
    var chunks = [], cur = '';
    parts.forEach(function (p) {
      if ((cur + p).length > max && cur) { chunks.push(cur.trim()); cur = p; }
      else cur += p;
    });
    if (cur.trim()) chunks.push(cur.trim());
    return chunks;
  }

  var Out = {
    voices: [],
    speaking: false,
    _token: 0,

    load: function () {
      var self = this;
      return new Promise(function (resolve) {
        if (!Voice.outputSupported) { resolve([]); return; }
        self.voices = window.speechSynthesis.getVoices() || [];
        if (self.voices.length) { resolve(self.voices); return; }
        setTimeout(function () {
          self.voices = window.speechSynthesis.getVoices() || [];
          resolve(self.voices);
        }, 1200);
      });
    },

    onVoicesChanged: function (cb) {
      var self = this;
      if (!Voice.outputSupported) return;
      window.speechSynthesis.addEventListener('voiceschanged', function () {
        self.voices = window.speechSynthesis.getVoices() || [];
        cb(self.voices);
      });
    },

    speak: function (text, opts) {
      opts = opts || {};
      if (!Voice.outputSupported) { if (opts.onEnd) opts.onEnd('unsupported'); return; }
      this.cancel();
      var self = this;
      var token = ++this._token;
      var chunks = splitIntoChunks(text, 180);
      var voice = null;
      if (opts.voiceURI) {
        voice = this.voices.filter(function (v) { return v.voiceURI === opts.voiceURI; })[0] || null;
      }
      var index = 0;

      function next() {
        if (token !== self._token) return;
        if (index >= chunks.length) {
          self.speaking = false;
          if (opts.onEnd) opts.onEnd(null);
          return;
        }
        var u = new SpeechSynthesisUtterance(chunks[index++]);
        if (voice) { u.voice = voice; u.lang = voice.lang; }
        u.rate = opts.rate || 1;
        u.pitch = opts.pitch || 1;
        u.onend = next;
        u.onerror = function (ev) {
          if (token !== self._token) return;
          self.speaking = false;
          if (opts.onEnd) opts.onEnd(ev.error || 'error');
        };
        window.speechSynthesis.speak(u);
      }

      this.speaking = true;
      if (opts.onStart) opts.onStart();
      next();
    },

    cancel: function () {
      if (!Voice.outputSupported) return;
      this._token++;
      this.speaking = false;
      window.speechSynthesis.cancel();
    }
  };

  /* ---------- Optional live mic level ---------- */
  function MicLevel() {
    this.stream = null;
    this.ctx = null;
    this.analyser = null;
    this.buf = null;
    this.active = false;
  }

  MicLevel.prototype.start = function () {
    var self = this;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return Promise.reject(new Error('unsupported'));
    }
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      .then(function (stream) {
        var AC = window.AudioContext || window.webkitAudioContext;
        self.stream = stream;
        self.ctx = new AC();
        var src = self.ctx.createMediaStreamSource(stream);
        self.analyser = self.ctx.createAnalyser();
        self.analyser.fftSize = 128;
        self.analyser.smoothingTimeConstant = 0.7;
        src.connect(self.analyser);
        self.buf = new Uint8Array(self.analyser.frequencyBinCount);
        self.active = true;
      });
  };

  MicLevel.prototype.read = function () {
    if (!this.active) return { spectrum: null, level: 0 };
    this.analyser.getByteFrequencyData(this.buf);
    var sum = 0;
    for (var i = 0; i < this.buf.length; i++) sum += this.buf[i];
    var level = Math.min(1, (sum / this.buf.length / 255) * 2);
    return { spectrum: this.buf, level: level };
  };

  MicLevel.prototype.stop = function () {
    this.active = false;
    if (this.stream) { this.stream.getTracks().forEach(function (t) { t.stop(); }); this.stream = null; }
    if (this.ctx) { try { this.ctx.close(); } catch (e) { /* ignore */ } this.ctx = null; }
    this.analyser = null;
  };

  Voice.VoiceInput = VoiceInput;
  Voice.Out = Out;
  Voice.MicLevel = MicLevel;
  window.JarvisVoice = Voice;
})();
/* JARVIS storage module (Milestone 1)
   Settings + conversation, kept in this browser's localStorage only.
   Later milestones will move long-term memory to the backend database. */
(function () {
  'use strict';

  var KEYS = {
    settings: 'jarvis.settings.v1',
    conversation: 'jarvis.conversation.v1'
  };
  var MAX_MESSAGES = 200;

  var DEFAULTS = {
    accent: 'arctic',
    voiceURI: '',
    rate: 1,
    pitch: 1,
    recLang: 'en-IN',
    autoSend: true,
    liveWave: false,
    reduceMotion: false
  };

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  var saved = read(KEYS.settings, {});
  var messages = read(KEYS.conversation, []);

  var Store = {
    settings: Object.assign({}, DEFAULTS, saved && typeof saved === 'object' ? saved : {}),
    messages: Array.isArray(messages) ? messages : [],

    set: function (key, value) {
      this.settings[key] = value;
      return write(KEYS.settings, this.settings);
    },

    resetSettings: function () {
      this.settings = Object.assign({}, DEFAULTS);
      return write(KEYS.settings, this.settings);
    },

    addMessage: function (role, text) {
      var msg = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        role: role,
        text: text,
        ts: Date.now()
      };
      this.messages.push(msg);
      if (this.messages.length > MAX_MESSAGES) {
        this.messages = this.messages.slice(-MAX_MESSAGES);
      }
      write(KEYS.conversation, this.messages);
      return msg;
    },

    clearMessages: function () {
      this.messages = [];
      try { localStorage.removeItem(KEYS.conversation); } catch (e) { /* ignore */ }
    },

    exportJSON: function () {
      return JSON.stringify({
        app: 'JARVIS',
        exportedAt: new Date().toISOString(),
        messages: this.messages
      }, null, 2);
    }
  };

  window.JarvisStore = Store;
})();
/*! page-tour runtime: zero-dependency guided tour player.
 *  Usage:  var tour = PageTour.init(spec, { onEvent: fn });   // spec = tour-spec.json
 *  API:    tour.start(id) · tour.stop() · tour.next() · tour.back() · tour.setLang('en') · tour.openHelp() · tour.destroy()
 *  Force a tour for QA:  add ?tour=<id> to the page URL.
 *  Theming: override CSS variables on .pt-root (--pt-accent, --pt-bg, --pt-fg, --pt-shade, --pt-radius).
 *  Copy is rendered with textContent only (never innerHTML), so spec text cannot inject markup.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PageTour = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEFAULT_UI = {
    en: { next: 'Next', back: 'Back', skip: 'Skip', done: 'Done', close: 'Close', later: 'Later', help: 'Help',
          listen: 'Listen', step: 'Step {n} of {total}', tap: 'Tap', click: 'Click', replay: 'Replay tours', lang: 'Français' },
    fr: { next: 'Suivant', back: 'Retour', skip: 'Passer', done: 'Terminé', close: 'Fermer', later: 'Plus tard', help: 'Aide',
          listen: 'Écouter', step: 'Étape {n} sur {total}', tap: 'Touchez', click: 'Cliquez', replay: 'Revoir les visites', lang: 'English' }
  };
  var SPEECH_LANG = { en: 'en-US', fr: 'fr-FR' };

  var CSS = [
    '.pt-root{--pt-accent:#0b5fff;--pt-bg:#fff;--pt-fg:#111;--pt-shade:rgba(0,0,0,.62);--pt-radius:12px;',
    'font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}',
    '.pt-shade{position:fixed;background:var(--pt-shade);z-index:2147483000}',
    '.pt-hole{position:fixed;z-index:2147483000;border-radius:8px;outline:3px solid var(--pt-accent);outline-offset:2px;',
    'box-shadow:0 0 0 5px rgba(255,255,255,.95)}',
    '.pt-pop{position:fixed;z-index:2147483001;box-sizing:border-box;width:min(340px,calc(100vw - 24px));',
    'background:var(--pt-bg);color:var(--pt-fg);border-radius:var(--pt-radius);padding:16px;',
    'box-shadow:0 8px 30px rgba(0,0,0,.4);font-size:18px;line-height:1.45;text-align:left}',
    '.pt-pop:focus{outline:none}',
    '.pt-head{display:flex;gap:10px;align-items:flex-start}',
    '.pt-icon{font-size:28px;line-height:1}',
    '.pt-title{font-size:20px;font-weight:700;margin:0;flex:1}',
    '.pt-body{margin:8px 0 0}',
    '.pt-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:14px;flex-wrap:wrap}',
    '.pt-prog{font-size:15px;opacity:.85}',
    '.pt-dots{display:flex;gap:5px;margin-top:6px}',
    '.pt-dot{width:8px;height:8px;border-radius:50%;background:#c5c9d1}',
    '.pt-dot.pt-on{background:var(--pt-accent)}',
    '.pt-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}',
    '.pt-btn{min-height:44px;min-width:44px;padding:0 16px;border-radius:10px;font:inherit;font-weight:600;',
    'border:2px solid var(--pt-accent);background:#fff;color:var(--pt-accent);cursor:pointer}',
    '.pt-btn.pt-primary{background:var(--pt-accent);color:#fff}',
    '.pt-btn.pt-link{border-color:transparent;background:transparent;color:inherit;text-decoration:underline;font-weight:500}',
    '.pt-btn:focus-visible{outline:3px solid #000;outline-offset:2px}',
    '.pt-x{margin:-8px -8px 0 0;font-size:22px;padding:0}',
    '.pt-sheet{left:12px!important;right:12px!important;bottom:12px!important;top:auto!important;width:auto!important}',
    '.pt-launch-wrap{position:fixed;right:16px;bottom:16px;z-index:2147482990;display:flex;flex-direction:column;align-items:flex-end;gap:8px}',
    '.pt-launch{display:flex;align-items:center;gap:8px;box-shadow:0 4px 16px rgba(0,0,0,.3)}',
    '.pt-menu{background:var(--pt-bg);color:var(--pt-fg);border-radius:var(--pt-radius);padding:8px;',
    'box-shadow:0 8px 30px rgba(0,0,0,.4);display:flex;flex-direction:column;gap:6px;min-width:220px;max-width:calc(100vw - 32px)}',
    '.pt-menu[hidden]{display:none}',
    '.pt-menu .pt-btn{text-align:left;justify-content:flex-start;display:flex;gap:8px;align-items:center}',
    '@media (prefers-reduced-motion:no-preference){.pt-pop{transition:opacity .15s ease}}'
  ].join('');

  function init(spec, opts) {
    opts = opts || {};
    var doc = document, win = window;
    var tours = (spec && spec.tours) || [];
    var languages = (spec && spec.languages) || ['en'];
    var cur = null, raf = 0, launcher = null, idSeq = 0, destroyed = false;

    /* ---------- storage (always guarded: it can be blocked) ---------- */
    function store() { try { return win.localStorage; } catch (e) { return null; } }
    function getItem(k) { try { var s = store(); return s ? s.getItem(k) : null; } catch (e) { return null; } }
    function setItem(k, v) { try { var s = store(); if (s) s.setItem(k, v); } catch (e) { /* ignore */ } }
    function seenKey(t) { return 'pagetour:' + t.id + ':v' + (t.version || 1); }

    /* ---------- language ---------- */
    function pickLang() {
      var c = [opts.lang, getItem('pagetour:lang'), (doc.documentElement.lang || '').slice(0, 2),
               ((win.navigator && navigator.language) || '').slice(0, 2), spec.defaultLang];
      for (var i = 0; i < c.length; i++) if (c[i] && languages.indexOf(c[i]) !== -1) return c[i];
      return languages[0];
    }
    var lang = pickLang();
    function T(obj) {
      if (obj == null) return '';
      if (typeof obj === 'string') return obj;
      return obj[lang] || obj[spec.defaultLang] || obj.en || '';
    }
    function ui(key) {
      var own = spec.ui && (spec.ui[lang] || spec.ui[spec.defaultLang]);
      if (own && own[key] != null) return own[key];
      return (DEFAULT_UI[lang] || DEFAULT_UI.en)[key];
    }
    function isTouch() { try { return win.matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } }
    function text(obj) { return T(obj).replace(/\{tap\}/g, isTouch() ? ui('tap') : ui('click')); }

    /* ---------- helpers ---------- */
    function el(tag, cls, txt) { var n = doc.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
    function btn(label, cls, onClick) {
      var b = el('button', 'pt-btn ' + (cls || ''), label); b.type = 'button';
      b.addEventListener('click', onClick); return b;
    }
    function emit(type, extra) {
      if (!opts.onEvent) return;
      var e = { type: type, lang: lang }; if (cur) { e.tourId = cur.tour.id; e.index = cur.index; }
      for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) e[k] = extra[k];
      try { opts.onEvent(e); } catch (err) { /* analytics must never break the page */ }
    }
    function visible(n) { return !!(n.offsetWidth || n.offsetHeight || (n.getClientRects && n.getClientRects().length)); }
    function find(sel) { try { var n = doc.querySelector(sel); return n && visible(n) ? n : null; } catch (e) { return null; } }
    function findTour(id) { for (var i = 0; i < tours.length; i++) if (tours[i].id === id) return tours[i]; return null; }
    function box(n, l, t, w, h) {
      n.style.left = Math.round(l) + 'px'; n.style.top = Math.round(t) + 'px';
      n.style.width = Math.max(0, Math.round(w)) + 'px'; n.style.height = Math.max(0, Math.round(h)) + 'px';
    }

    function injectStyle() {
      if (doc.getElementById('pt-style')) return;
      var s = el('style'); s.id = 'pt-style'; if (opts.nonce) s.setAttribute('nonce', opts.nonce);
      s.appendChild(doc.createTextNode(CSS)); (doc.head || doc.documentElement).appendChild(s);
    }

    /* ---------- tour lifecycle ---------- */
    function start(id, from) {
      var tour = findTour(id);
      if (!tour || !tour.steps || !tour.steps.length) return false;
      stop(true);
      injectStyle();
      cur = { tour: tour, index: -1, shown: -1, dir: 1, target: null, token: 0, timer: 0,
              prevFocus: doc.activeElement, nodes: {}, off: [], stepOff: [] };
      build();
      emit('tour_started', {});
      go(typeof from === 'number' ? from : 0, 1);
      return true;
    }

    function build() {
      var r = el('div', 'pt-root'); r.setAttribute('data-pt', 'tour');
      var shades = [el('div', 'pt-shade'), el('div', 'pt-shade'), el('div', 'pt-shade'), el('div', 'pt-shade')];
      shades.forEach(function (s) { r.appendChild(s); });
      var hole = el('div', 'pt-hole'); r.appendChild(hole);
      var pop = el('div', 'pt-pop'); pop.setAttribute('role', 'dialog'); pop.setAttribute('tabindex', '-1');
      r.appendChild(pop);
      doc.body.appendChild(r);
      cur.nodes = { root: r, shades: shades, hole: hole, pop: pop };

      function on(target, type, fn, capture) { target.addEventListener(type, fn, capture); cur.off.push(function () { target.removeEventListener(type, fn, capture); }); }
      on(doc, 'keydown', onKey, true);
      on(win, 'resize', schedule);
      on(win, 'scroll', schedule, true);
    }

    function go(i, dir) {
      if (!cur) return;
      clearStep();
      if (i < 0) return cur.shown >= 0 ? go(cur.shown, 1) : go(0, 1);
      if (i >= cur.tour.steps.length) return finish('completed');
      cur.index = i; cur.dir = dir;
      var step = cur.tour.steps[i];
      if (!step.target || step.type === 'modal') { cur.target = null; return show(step); }
      var token = ++cur.token, t0 = Date.now(), limit = step.waitMs || 2500;
      (function poll() {
        if (!cur || token !== cur.token) return;
        var n = find(step.target);
        if (n) { cur.target = n; reveal(n); return show(step); }
        if (Date.now() - t0 >= limit) { emit('step_missing', { stepId: step.id }); return go(i + dir, dir); }
        cur.timer = setTimeout(poll, 100);
      })();
    }

    function clearStep() {
      if (!cur) return;
      cur.token++; clearTimeout(cur.timer);
      cur.stepOff.forEach(function (f) { f(); }); cur.stepOff = [];
      speak(null);
    }

    function reveal(n) {
      try { n.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (e) { /* old browsers */ }
      if (win.innerWidth < 600) { // keep the target above the bottom sheet
        var r = n.getBoundingClientRect(), room = win.innerHeight - 260;
        if (r.bottom > room) win.scrollBy(0, r.bottom - room + 16);
      }
    }

    function show(step, silent) {
      var c = cur, pop = c.nodes.pop, id = ++idSeq;
      while (pop.firstChild) pop.removeChild(pop.firstChild);
      var total = c.tour.steps.length, n = c.index + 1;

      var head = el('div', 'pt-head');
      if (step.icon) { var ic = el('span', 'pt-icon', step.icon); ic.setAttribute('aria-hidden', 'true'); head.appendChild(ic); }
      var title = el('h2', 'pt-title', text(step.title)); title.id = 'pt-t' + id; head.appendChild(title);
      var x = btn('\u00d7', 'pt-link pt-x', function () { finish('skipped'); });
      x.setAttribute('aria-label', ui('close')); head.appendChild(x);
      pop.appendChild(head);

      var body = el('p', 'pt-body', text(step.body)); body.id = 'pt-b' + id; pop.appendChild(body);
      pop.setAttribute('aria-labelledby', title.id); pop.setAttribute('aria-describedby', body.id);

      var foot = el('div', 'pt-foot'), prog = el('div');
      prog.appendChild(el('div', 'pt-prog', ui('step').replace('{n}', n).replace('{total}', total)));
      var dots = el('div', 'pt-dots'); dots.setAttribute('aria-hidden', 'true');
      for (var d = 0; d < total; d++) dots.appendChild(el('span', 'pt-dot' + (d === c.index ? ' pt-on' : '')));
      prog.appendChild(dots); foot.appendChild(prog);

      var act = el('div', 'pt-actions');
      var last = c.index === total - 1;
      act.appendChild(btn(ui('skip'), 'pt-link', function () { finish('skipped'); }));
      if (c.index > 0) act.appendChild(btn(ui('back'), '', back));
      if (opts.speech && win.speechSynthesis) {
        act.appendChild(btn('\uD83D\uDD0A ' + ui('listen'), '', function () { speak(text(step.title) + '. ' + text(step.body)); }));
      }
      act.appendChild(btn(last ? ui('done') : ui('next'), 'pt-primary', next));
      foot.appendChild(act); pop.appendChild(foot);

      if (languages.length > 1) {
        var other = languages[(languages.indexOf(lang) + 1) % languages.length];
        var lb = btn(languages.length === 2 ? ui('lang') : other.toUpperCase(), 'pt-link', function () { setLang(other); });
        lb.setAttribute('lang', other); lb.style.marginTop = '8px'; pop.appendChild(lb);
      }

      if (step.action === 'click' && c.target) {
        var t = c.target, h = function () { setTimeout(function () { if (cur === c && c.index === n - 1) next(); }, 250); };
        t.addEventListener('click', h, true); c.stepOff.push(function () { t.removeEventListener('click', h, true); });
      }

      c.shown = c.index;
      c.nodes.hole.style.pointerEvents = step.action ? 'none' : 'auto';
      place();
      try { pop.focus({ preventScroll: true }); } catch (e) { pop.focus(); }
      if (!silent) emit('step_viewed', { stepId: step.id });
    }

    function next() { if (cur) go(cur.index + 1, 1); }
    function back() { if (cur) go(cur.index - 1, -1); }

    function finish(kind) {
      if (!cur) return;
      var t = cur.tour; setItem(seenKey(t), kind === 'completed' ? 'done' : 'skipped');
      emit(kind === 'completed' ? 'tour_completed' : 'tour_skipped', {});
      stop();
    }

    function stop(silent) {
      if (!cur) return;
      var c = cur; clearStep();
      c.off.forEach(function (f) { f(); });
      if (c.nodes.root && c.nodes.root.parentNode) c.nodes.root.parentNode.removeChild(c.nodes.root);
      cancelAnimationFrame(raf); raf = 0; // a cancelled frame never resets it, and schedule() would then do nothing
      cur = null;
      if (!silent && c.prevFocus && c.prevFocus.focus) { try { c.prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    }

    /* ---------- layout ---------- */
    function schedule() { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; place(); }); }

    function place() {
      if (!cur) return;
      var n = cur.nodes, vw = win.innerWidth, vh = win.innerHeight, rect = null;
      if (cur.target) {
        var r = cur.target.getBoundingClientRect(), p = 6;
        rect = { left: Math.max(0, r.left - p), top: Math.max(0, r.top - p),
                 right: Math.min(vw, r.right + p), bottom: Math.min(vh, r.bottom + p) };
        rect.width = rect.right - rect.left; rect.height = rect.bottom - rect.top;
      }
      if (!rect) {
        box(n.shades[0], 0, 0, vw, vh);
        for (var i = 1; i < 4; i++) box(n.shades[i], 0, 0, 0, 0);
        n.hole.style.display = 'none';
      } else {
        box(n.shades[0], 0, 0, vw, rect.top);
        box(n.shades[1], 0, rect.bottom, vw, vh - rect.bottom);
        box(n.shades[2], 0, rect.top, rect.left, rect.height);
        box(n.shades[3], rect.right, rect.top, vw - rect.right, rect.height);
        n.hole.style.display = 'block'; box(n.hole, rect.left, rect.top, rect.width, rect.height);
      }
      var pop = n.pop; pop.classList.remove('pt-sheet'); pop.style.left = pop.style.top = '';
      if (vw < 600) { pop.classList.add('pt-sheet'); return; }
      var pw = pop.offsetWidth, ph = pop.offsetHeight, m = 12, left, top;
      if (!rect) { left = (vw - pw) / 2; top = (vh - ph) / 2; }
      else {
        var pref = cur.tour.steps[cur.index].placement, space = { bottom: vh - rect.bottom, top: rect.top, right: vw - rect.right, left: rect.left };
        var order = (pref && pref !== 'auto' ? [pref] : []).concat(['bottom', 'top', 'right', 'left']), side = 'bottom';
        for (var k = 0; k < order.length; k++) {
          var s = order[k], need = (s === 'top' || s === 'bottom') ? ph + m * 2 : pw + m * 2;
          if (space[s] >= need) { side = s; break; }
        }
        if (side === 'bottom') { top = rect.bottom + m; left = rect.left + rect.width / 2 - pw / 2; }
        else if (side === 'top') { top = rect.top - ph - m; left = rect.left + rect.width / 2 - pw / 2; }
        else if (side === 'right') { left = rect.right + m; top = rect.top + rect.height / 2 - ph / 2; }
        else { left = rect.left - pw - m; top = rect.top + rect.height / 2 - ph / 2; }
      }
      pop.style.left = Math.max(m, Math.min(left, vw - pw - m)) + 'px';
      pop.style.top = Math.max(m, Math.min(top, vh - ph - m)) + 'px';
    }

    /* ---------- keyboard ---------- */
    function typing(t) { return t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable); }
    function onKey(e) {
      if (!cur) return;
      if (e.key === 'Escape') { e.preventDefault(); return finish('skipped'); }
      if (e.key === 'Tab') {
        var f = cur.nodes.pop.querySelectorAll('button'); if (!f.length) return;
        var first = f[0], lastB = f[f.length - 1], a = doc.activeElement;
        if (!cur.nodes.pop.contains(a)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && (a === first || a === cur.nodes.pop)) { e.preventDefault(); lastB.focus(); }
        else if (!e.shiftKey && a === lastB) { e.preventDefault(); first.focus(); }
        return;
      }
      if (typing(e.target)) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
    }

    /* ---------- speech (optional) ---------- */
    function speak(str) {
      try {
        if (!win.speechSynthesis) return;
        win.speechSynthesis.cancel();
        if (!str) return;
        var u = new SpeechSynthesisUtterance(str); u.lang = SPEECH_LANG[lang] || lang; win.speechSynthesis.speak(u);
      } catch (e) { /* ignore */ }
    }

    /* ---------- language switch ---------- */
    function setLang(l) {
      if (languages.indexOf(l) === -1) return;
      lang = l; setItem('pagetour:lang', l);
      if (cur && cur.index >= 0) show(cur.tour.steps[cur.index], true);
      buildLauncher();
    }

    /* ---------- help button ---------- */
    function buildLauncher() {
      if (launcher && launcher.parentNode) launcher.parentNode.removeChild(launcher);
      launcher = null;
      if (opts.launcher === false) return;
      var items = tours.filter(function (t) { return t.menu !== false; });
      if (!items.length) return;
      injectStyle();
      var wrap = el('div', 'pt-root pt-launch-wrap'), menu = el('div', 'pt-menu'); menu.hidden = true;
      var b = btn('', 'pt-primary pt-launch', function () {
        menu.hidden = !menu.hidden; b.setAttribute('aria-expanded', String(!menu.hidden));
      });
      b.appendChild(el('span', 'pt-icon', '?')); b.appendChild(el('span', '', ui('help')));
      b.setAttribute('aria-expanded', 'false');
      items.forEach(function (t) {
        var label = (t.icon ? t.icon + ' ' : '') + text(t.title);
        menu.appendChild(btn(label, '', function () { menu.hidden = true; b.setAttribute('aria-expanded', 'false'); start(t.id); }));
      });
      if (languages.length > 1) {
        var other = languages[(languages.indexOf(lang) + 1) % languages.length];
        var lb = btn(languages.length === 2 ? ui('lang') : other.toUpperCase(), 'pt-link', function () { setLang(other); }); lb.setAttribute('lang', other); menu.appendChild(lb);
      }
      wrap.appendChild(menu); wrap.appendChild(b);
      doc.body.appendChild(wrap); launcher = wrap;
    }

    /* ---------- auto start ---------- */
    function autoStart() {
      var forced = null;
      try { forced = new URLSearchParams(win.location.search).get('tour'); } catch (e) { /* ignore */ }
      if (forced && findTour(forced)) return start(forced);
      if (opts.autoStart === false) return;
      for (var i = 0; i < tours.length; i++) {
        var t = tours[i], tr = t.trigger || {};
        if (tr.type !== 'first-visit' || getItem(seenKey(t))) continue;
        (function (tour, trig) {
          var t0 = Date.now();
          (function wait() {
            if (destroyed || cur) return;
            var ready = !trig.when || find(trig.when);
            if (ready) return setTimeout(function () { if (!destroyed && !cur && !blocked()) start(tour.id); }, trig.delayMs == null ? 800 : trig.delayMs);
            if (Date.now() - t0 < 5000) setTimeout(wait, 200);
          })();
        })(t, tr);
        return; // only one automatic tour per page load
      }
    }
    function blocked() { // do not interrupt dialogs, typing, or errors
      return !!(doc.querySelector('dialog[open],[role="dialog"]:not([data-pt]),[role="alertdialog"],[aria-modal="true"]') ||
                typing(doc.activeElement));
    }

    buildLauncher();
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', autoStart); else autoStart();

    return {
      start: start, stop: function () { stop(); }, next: next, back: back, setLang: setLang,
      getLang: function () { return lang; }, openHelp: function () { if (launcher) { var m = launcher.querySelector('.pt-menu'); if (m) m.hidden = false; } },
      destroy: function () { destroyed = true; stop(true); if (launcher && launcher.parentNode) launcher.parentNode.removeChild(launcher); }
    };
  }

  return { init: init, version: '1.0.0' };
});

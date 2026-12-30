/* Live-page inventory of interactive elements.
 *
 * Browser console:   paste this file, then run:  copy(JSON.stringify(inventoryDom(), null, 2))
 * Playwright:        const items = await page.evaluate(`(${src})()`)  where src is this file's function body,
 *                    or simply: await page.addScriptTag({ path: 'inventory_dom.js' }); await page.evaluate(() => inventoryDom())
 *
 * Run it once per state that matters (see audit-checklist.md section 3): each role, empty vs filled data,
 * phone width vs desktop, and again after opening menus, tabs, drawers and dialogs, because hidden UI only
 * exists in the DOM once opened (or is listed here with visible:false when it is rendered but hidden).
 * Output is a list; merge it into tour/feature-inventory.json by hand, describing each item as a user action.
 */
function inventoryDom(options) {
  options = options || {};
  var SELECTOR = [
    'a[href]', 'button', 'input', 'select', 'textarea', 'summary', 'dialog', 'details',
    '[role=button]', '[role=link]', '[role=tab]', '[role=menuitem]', '[role=checkbox]', '[role=switch]',
    '[role=combobox]', '[role=option]', '[role=dialog]', '[role=menu]',
    '[contenteditable=""]', '[contenteditable=true]', '[draggable=true]',
    '[tabindex]:not([tabindex="-1"])', '[onclick]', '[aria-haspopup]', '[aria-expanded]', '[data-testid]', '[data-tour]'
  ].join(',');

  function isVisible(el) {
    var r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0';
  }
  function labelOf(el) {
    var s = el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('alt') || el.getAttribute('placeholder');
    if (!s && el.getAttribute('aria-labelledby')) {
      var t = document.getElementById(el.getAttribute('aria-labelledby'));
      s = t && t.textContent;
    }
    if (!s && el.id) { var l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]'); s = l && l.textContent; }
    if (!s) s = el.innerText || el.value || el.textContent;
    return (s || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  }
  function selectorOf(el) {
    var tour = el.getAttribute('data-tour'); if (tour) return '[data-tour="' + tour + '"]';
    var tid = el.getAttribute('data-testid'); if (tid) return '[data-testid="' + tid + '"]';
    if (el.id && document.querySelectorAll('#' + CSS.escape(el.id)).length === 1) return '#' + CSS.escape(el.id);
    var parts = [], n = el;
    for (var d = 0; n && n.nodeType === 1 && d < 4; d++, n = n.parentElement) {
      var tag = n.tagName.toLowerCase(), sib = n.parentElement ? Array.prototype.filter.call(n.parentElement.children, function (c) { return c.tagName === n.tagName; }) : [n];
      parts.unshift(sib.length > 1 ? tag + ':nth-of-type(' + (sib.indexOf(n) + 1) + ')' : tag);
    }
    return parts.join(' > ');
  }
  function collect(rootNode, out, seen) {
    rootNode.querySelectorAll(SELECTOR).forEach(function (el) {
      if (seen.has(el)) return; seen.add(el);
      out.push({
        tag: el.tagName.toLowerCase(),
        role: el.getAttribute('role') || '',
        type: el.getAttribute('type') || '',
        label: labelOf(el),
        selector: selectorOf(el),
        href: el.getAttribute('href') || '',
        visible: isVisible(el),
        disabled: !!(el.disabled || el.getAttribute('aria-disabled') === 'true'),
        expanded: el.getAttribute('aria-expanded') || '',
        hasPopup: el.getAttribute('aria-haspopup') || '',
        hasTourAttr: el.hasAttribute('data-tour'),
        inViewport: (function () { var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; })()
      });
    });
    rootNode.querySelectorAll('*').forEach(function (el) { if (el.shadowRoot) collect(el.shadowRoot, out, seen); }); // open shadow DOM
  }

  var out = [], seen = new Set();
  collect(options.root || document, out, seen);
  return {
    url: location.href,
    viewport: { w: innerWidth, h: innerHeight },
    lang: document.documentElement.lang || '',
    total: out.length,
    visible: out.filter(function (x) { return x.visible; }).length,
    hiddenButRendered: out.filter(function (x) { return !x.visible; }).length,
    items: out
  };
}
if (typeof module !== 'undefined') module.exports = inventoryDom;

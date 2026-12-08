const fs = require("fs"), assert = require("assert");
const path = require("path");
const { JSDOM } = require("jsdom");
const code = fs.readFileSync(path.join(__dirname, "..", "tip.embed.js"), "utf8");

function load(hoverNone) {
  const dom = new JSDOM('<!doctype html><html><head><script src="https://tip.jao.life/tip.embed.js" data-tip-compact></script></head><body><p id="outside">x</p></body></html>',
    { url: "https://example.com/", runScripts: "outside-only", pretendToBeVisual: true });
  dom.window.matchMedia = q => ({
    matches: hoverNone && q.includes("hover: none"),
    media: q, onchange: null,
    addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; }
  });
  const doc = dom.window.document;
  const addedClick = [], removedClick = [];
  const add = doc.addEventListener.bind(doc), remove = doc.removeEventListener.bind(doc);
  doc.addEventListener = function (type, fn, opts) { if (type === "click") addedClick.push(fn); return add(type, fn, opts); };
  doc.removeEventListener = function (type, fn, opts) { if (type === "click") removedClick.push(fn); return remove(type, fn, opts); };

  dom.window.eval(code);
  const host = doc.querySelector("[data-tip-badge]");
  const modal = doc.querySelector("[data-tip-modal-host]");
  const backdrop = modal.shadowRoot.querySelector(".tm-backdrop");
  return { dom, doc, host, addedClick, removedClick,
           btn: host.shadowRoot.querySelector("button.tip-badge"),
           isOpen: () => backdrop.getAttribute("aria-hidden") === "false" };
}

// touch: first tap reveals, second opens
const t = load(true);
assert.strictEqual(t.host.hasAttribute("data-expanded"), false, "starts collapsed");
assert.strictEqual(t.isOpen(), false, "dialog closed at rest");
t.btn.click();
assert.strictEqual(t.host.hasAttribute("data-expanded"), true, "first tap expands the pill");
assert.strictEqual(t.isOpen(), false, "first tap does not open the dialog");
t.btn.click();
assert.strictEqual(t.isOpen(), true, "second tap opens the dialog");
assert.strictEqual(t.host.hasAttribute("data-expanded"), false, "opening collapses the pill");

// tapping elsewhere collapses
const t2 = load(true);
t2.btn.click();
assert.ok(t2.host.hasAttribute("data-expanded"));
t2.doc.getElementById("outside").dispatchEvent(new t2.dom.window.MouseEvent("click", { bubbles: true }));
assert.strictEqual(t2.host.hasAttribute("data-expanded"), false, "outside tap collapses");

// hover devices keep the one-tap behaviour
const h = load(false);
h.btn.click();
assert.strictEqual(h.host.hasAttribute("data-expanded"), false, "no expand step where hover exists");
assert.strictEqual(h.isOpen(), true, "opens on the first tap");

// destroy() must detach the document-level collapse listener the badge adds.
// The modal runtime keeps a document click listener of its own, so track the
// badge's by unmounting and mounting it again to see which one is new.
const d = load(true);
const runtimeListeners = d.addedClick.length;
d.dom.window.TipEmbed.unmountBadge();
assert.strictEqual(d.removedClick.length, 1, "unmount removed the badge listener");
d.dom.window.TipEmbed.mountBadge();
assert.strictEqual(d.addedClick.length, runtimeListeners + 1, "mount adds one back");
const badgeListener = d.addedClick[d.addedClick.length - 1];

d.btn = d.host.shadowRoot.querySelector("button.tip-badge");
d.btn.click();
assert.ok(d.host.hasAttribute("data-expanded"), "badge expanded before destroy");
d.dom.window.TipEmbed.destroy();
assert.strictEqual(d.doc.querySelector("[data-tip-badge]"), null, "badge host removed");
assert.ok(d.removedClick.includes(badgeListener), "destroy removed the badge's click listener");
d.doc.body.dispatchEvent(new d.dom.window.MouseEvent("click", { bubbles: true }));  // must not throw

// destroy without ever expanding detaches it too
const d2 = load(true);
const badge2 = d2.addedClick[d2.addedClick.length - 1];
d2.dom.window.TipEmbed.destroy();
assert.ok(d2.removedClick.includes(badge2), "listener removed even when never expanded");

// an unmount/mount cycle leaves exactly one live badge listener
const u = load(true);
u.dom.window.TipEmbed.unmountBadge();
u.dom.window.TipEmbed.mountBadge();
const live = u.addedClick.filter(fn => !u.removedClick.includes(fn));
assert.strictEqual(live.length, u.addedClick.length - 1, "only the re-added badge listener is live");
u.dom.window.TipEmbed.destroy();
assert.strictEqual(u.addedClick.filter(fn => !u.removedClick.includes(fn)).length, 0,
                   "destroy leaves no document listeners behind (badge and runtime)");

// destroy() must also tear down the modal runtime it booted: its document click
// listener and its host would otherwise outlive the widget.
const m = load(true);
assert.ok(m.doc.querySelector("[data-tip-modal-host]"), "modal runtime booted on load");
m.dom.window.TipEmbed.destroy();
assert.strictEqual(m.doc.querySelector("[data-tip-modal-host]"), null, "modal host removed");
const liveAfterDestroy = m.addedClick.filter(fn => !m.removedClick.includes(fn));
assert.strictEqual(liveAfterDestroy.length, 0, "no document click listener survives destroy");
assert.strictEqual(m.dom.window.TipModal, undefined, "TipModal global cleared");

console.log("PASS: tap-to-reveal, outside tap collapses, hover devices unchanged, destroy detaches the badge and runtime listeners");

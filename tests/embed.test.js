const fs = require("fs");
const assert = require("assert");
const path = require("path");
const { JSDOM } = require("jsdom");
const code = fs.readFileSync(path.join(__dirname, "..", "tip.embed.js"), "utf8");

function load(html) {
  const dom = new JSDOM(html, { url: "https://example.com/", runScripts: "outside-only", pretendToBeVisual: true });
  dom.window.eval(code);
  return dom.window;
}

// 1. zero attributes: badge mounts with the built-in defaults
const w = load(`<!doctype html><html><head>
<script src="https://tip.jao.life/tip.embed.js" defer></script>
</head><body></body></html>`);
assert.strictEqual(w.TipEmbed.version, "3.3.1", "version");
assert.ok(w.TipModal && typeof w.TipModal.open === "function", "runtime available without a second file");
const host = w.document.querySelector("[data-tip-badge]");
assert.ok(host, "badge mounted with no attributes at all");
assert.strictEqual(host.shadowRoot.querySelector(".tip-badge-text").textContent, "Tips optional", "default label");
assert.strictEqual(host.style.getPropertyValue("--tip-accent"), "#a4c639", "default accent");
assert.strictEqual(host.getAttribute("data-pos"), "bottom-right", "default position");

// 2. clicking opens immediately: no second request, no injected runtime script
host.shadowRoot.querySelector("button.tip-badge").click();
assert.strictEqual(w.document.querySelector("script[data-tip-runtime]"), null, "no runtime script injected");
const modalHost = w.document.querySelector("[data-tip-modal-host]");
assert.ok(modalHost, "modal host created by the bundled runtime");
assert.ok(modalHost.shadowRoot.querySelector(".tm-backdrop").classList.contains("is-open"), "modal opened on click");

// 3. the bitcoin rule and every payment method came along
assert.ok(modalHost.shadowRoot.querySelector("style").textContent.includes(".tm-btc-box[hidden]"), "btc hidden rule present");
assert.deepStrictEqual(
  Array.from(modalHost.shadowRoot.querySelectorAll("[data-method]")).map(b => b.textContent.trim()),
  ["PayPal", "Cash App", "Venmo", "Chime", "Bitcoin"], "all methods present");

// 4. overrides still work when someone wants them
const wOver = load(`<!doctype html><html><head>
<script src="https://tip.jao.life/tip.embed.js" data-tip-label="Support" data-tip-position="top-left"></script>
</head><body></body></html>`);
const hOver = wOver.document.querySelector("[data-tip-badge]");
assert.strictEqual(hOver.shadowRoot.querySelector(".tip-badge-text").textContent, "Support", "label override");
assert.strictEqual(hOver.getAttribute("data-pos"), "top-left", "position override");

// 5. opt-out for pages that drive it themselves, and explicit mount still works
const w2 = load(`<!doctype html><html><head><script src="https://tip.jao.life/tip.embed.js" data-tip-auto="false"></script></head><body></body></html>`);
assert.strictEqual(w2.document.querySelector("[data-tip-badge]"), null, "opt-out suppresses the badge");
assert.ok(w2.TipEmbed, "API still exposed");
w2.TipEmbed.mountBadge();
assert.ok(w2.document.querySelector("[data-tip-badge]"), "explicit mountBadge works");

// 6. programmatic open before the runtime boots still works (DOMContentLoaded path)
const dom3 = new JSDOM(`<!doctype html><html><head></head><body></body></html>`, { url: "https://example.com/", runScripts: "outside-only", pretendToBeVisual: true });
dom3.window.eval(code);
dom3.window.TipEmbed.open();
dom3.window.document.dispatchEvent(new dom3.window.Event("DOMContentLoaded"));
const mh = dom3.window.document.querySelector("[data-tip-modal-host]");
assert.ok(mh, "queued open ran once the runtime booted");
assert.ok(mh.shadowRoot.querySelector(".tm-backdrop").classList.contains("is-open"), "queued open actually opened the dialog");

// 7. idempotent + destroy cleans up
w.eval(code);
assert.strictEqual(w.document.querySelectorAll("[data-tip-badge]").length, 1, "no double mount");
w.TipEmbed.destroy();
assert.strictEqual(w.document.querySelector("[data-tip-badge]"), null, "destroy unmounts");

console.log("PASS: zero-attribute embed, 7 scenarios");

const fs = require("fs");
const assert = require("assert");
const path = require("path");
const { JSDOM } = require("jsdom");
const code = fs.readFileSync(path.join(__dirname, "..", "tip.embed.js"), "utf8");

const dom = new JSDOM(`<!doctype html><html><head>
<script src="https://tip.jao.life/tip.embed.js" data-tip-auto="false"></script>
</head><body></body></html>`, { url: "https://example.com/", runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window;
w.eval(code);
w.TipEmbed.open();

const root = w.document.querySelector("[data-tip-modal-host]").shadowRoot;
const q = (sel) => root.querySelector(sel);
const type = (el, value) => {
  el.value = value;
  el.dispatchEvent(new w.Event("input", { bubbles: true }));
};
const pressed = (sel) => Array.from(root.querySelectorAll(sel + '[aria-pressed="true"]')).map((b) => b.getAttribute("data-preset") || b.getAttribute("data-method"));

// 1. sheet layout: header, scrolling body and a footer with the summary and main button
assert.ok(q(".tm-header") && q(".tm-body") && q(".tm-footer"), "dialog has header, body and footer");
assert.strictEqual(q(".tm-footer .tm-summary").textContent, "Send $15 with PayPal", "initial summary");
assert.strictEqual(q('[data-role="continue"]').textContent, "Continue", "main button label");
assert.strictEqual(q('[data-role="amount-display"]').textContent, "15", "initial amount display");
assert.strictEqual(q('[data-role="handoff-view"]').hidden, true, "handoff view starts hidden");
assert.strictEqual(q('[data-role="handoff-actions"]').hidden, true, "handoff actions start hidden");

// 2. presets and the custom field share one amount block and update the display and summary
root.querySelector('[data-preset="25"]').click();
assert.strictEqual(q('[data-role="amount-display"]').textContent, "25", "preset sets amount display");
assert.strictEqual(q(".tm-summary").textContent, "Send $25 with PayPal", "preset updates summary");
assert.deepStrictEqual(pressed("[data-preset]"), ["25"], "preset pressed");
assert.strictEqual(q(".tm-previews"), null, "no extra amount section");
assert.ok(q("#tm-custom-input").closest(".tm-section") === root.querySelector('[data-preset="5"]').closest(".tm-section"), "presets and custom field share one section");

type(q("#tm-custom-input"), "40");
assert.strictEqual(q('[data-role="amount-display"]').textContent, "40", "custom amount sets display");
assert.strictEqual(q(".tm-summary").textContent, "Send $40 with PayPal", "custom amount updates summary");
assert.deepStrictEqual(pressed("[data-preset]"), [], "custom amount clears presets");

// 3. invalid amount: error, display dash, main button disabled
type(q("#tm-custom-input"), "0");
assert.strictEqual(q("#tm-amount-error").textContent, "Amount must be between $1 and $10,000.", "range error");
assert.strictEqual(q("#tm-custom-input").getAttribute("aria-invalid"), "true", "invalid input marked");
assert.strictEqual(q('[data-role="amount-display"]').textContent, "\u2014", "invalid amount shows a dash");
assert.strictEqual(q(".tm-summary").textContent, "Choose an amount to continue", "invalid amount summary");
assert.strictEqual(q('[data-role="continue"]').disabled, true, "continue disabled on invalid amount");

type(q("#tm-custom-input"), "12.5");
assert.strictEqual(q("#tm-amount-error").textContent, "", "error clears");
assert.strictEqual(q("#tm-custom-input").getAttribute("aria-invalid"), "false", "valid input marked");
assert.strictEqual(q('[data-role="continue"]').disabled, false, "continue enabled on valid amount");
assert.deepStrictEqual(pressed("[data-preset]"), [], "12.5 is not a preset");

// 4. method tiles drive the detail card, the summary and the Bitcoin box
root.querySelector('[data-method="venmo"]').click();
assert.strictEqual(q('[data-role="detail-value"]').textContent, "@John0ogletree", "Venmo handle shown");
assert.strictEqual(q(".tm-summary").textContent, "Send $12.5 with Venmo", "summary follows method");
assert.deepStrictEqual(pressed("[data-method]"), ["venmo"], "method pressed");
assert.strictEqual(q('[data-role="btc-panel"]').hidden, true, "bitcoin box hidden for Venmo");

root.querySelector('[data-method="bitcoin"]').click();
const uri = q('[data-role="bip21-uri"]').textContent;
assert.strictEqual(q('[data-role="btc-panel"]').hidden, false, "bitcoin box shown");
assert.ok(uri.startsWith("bitcoin:bc1q") && uri.endsWith("?amount=12.5"), "BIP21 URI carries the amount");

// 5. continue opens the handoff step in the footer
q('[data-role="continue"]').click();
assert.strictEqual(q('[data-role="form-view"]').hidden, true, "form view hidden");
assert.strictEqual(q('[data-role="handoff-view"]').hidden, false, "handoff view shown");
assert.strictEqual(q('[data-role="form-actions"]').hidden, true, "form actions hidden");
assert.strictEqual(q('[data-role="handoff-actions"]').hidden, false, "handoff actions shown");
assert.strictEqual(q('[data-role="handoff-title"]').textContent, "Send $12.5 via Bitcoin", "handoff title");
assert.strictEqual(q('[data-role="handoff-kind"]').textContent, "BIP21 URI", "handoff kind");
assert.strictEqual(q('[data-role="handoff-target"]').textContent, uri, "handoff target is the URI");
assert.strictEqual(q('[data-role="handoff-copy-btn"]').textContent, "Copy URI", "handoff copy label");
assert.strictEqual(q('[data-role="handoff-launch"]').textContent, "Open Wallet", "handoff launch label");
assert.strictEqual(q('[data-role="handoff-note"]').textContent, "Opens your Bitcoin wallet.", "handoff note");
assert.strictEqual(q('[data-role="subtitle"]').textContent, "Finish in Bitcoin.", "handoff subtitle");

// 6. back returns to the form with the same amount and method
q('[data-role="handoff-back"]').click();
assert.strictEqual(q('[data-role="form-view"]').hidden, false, "form view shown again");
assert.strictEqual(q('[data-role="handoff-view"]').hidden, true, "handoff view hidden again");
assert.strictEqual(q('[data-role="form-actions"]').hidden, false, "form actions shown again");
assert.strictEqual(q('[data-role="handoff-actions"]').hidden, true, "handoff actions hidden again");
assert.strictEqual(q(".tm-summary").textContent, "Send $12.5 with Bitcoin", "summary stays the same");
assert.strictEqual(q('[data-role="subtitle"]').textContent, "Choose an amount and how to send it.", "form subtitle back");

// 7. PayPal handoff shows the handle, and the theme button still switches
root.querySelector('[data-preset="5"]').click();
root.querySelector('[data-method="paypal"]').click();
q('[data-role="continue"]').click();
assert.strictEqual(q('[data-role="handoff-title"]').textContent, "Send $5 via PayPal", "PayPal handoff title");
assert.strictEqual(q('[data-role="handoff-kind"]').textContent, "Handle", "PayPal handoff kind");
assert.strictEqual(q('[data-role="handoff-target"]').textContent, "john0ogletree", "PayPal handoff target");
assert.strictEqual(q('[data-role="handoff-copy-btn"]').textContent, "Copy Handle", "PayPal copy label");
assert.strictEqual(q('[data-role="handoff-launch"]').textContent, "Open PayPal", "PayPal launch label");
assert.strictEqual(q('[data-role="handoff-note"]').textContent, "Opens PayPal in a new tab.", "PayPal note");

q('[data-role="theme"]').click();
assert.strictEqual(q(".tm-root").getAttribute("data-theme"), "light", "theme switches to light");
assert.strictEqual(q('[data-role="theme"]').textContent, "Dark", "theme button label");
q('[data-role="theme"]').click();
assert.strictEqual(q(".tm-root").getAttribute("data-theme"), "dark", "theme switches back");

// 8. close and reopen keeps the dialog working
w.TipEmbed.close();
assert.strictEqual(q(".tm-backdrop").getAttribute("aria-hidden"), "true", "closed");
w.TipEmbed.open();
assert.strictEqual(q(".tm-backdrop").getAttribute("aria-hidden"), "false", "reopened");

console.log("PASS: sheet layout, amount and method controls, handoff step, back and theme");

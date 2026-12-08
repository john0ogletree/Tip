/*!
 * tip.embed.js — the tip.jao.life payment widget, in one file
 *
 * One tag, no attributes, no markup or CSS needed in the host page:
 *   <script src="https://tip.jao.life/tip.embed.js" defer></script>
 *
 * Holds the payment handles and amount handling, the dialog itself, and the
 * loader that mounts the badge — nothing else to fetch or configure.
 */
/* --- modal runtime: payment methods, amounts, dialog --- */
(function() {
  if (window.__TIP_MODAL_RUNTIME__ && typeof window.__TIP_MODAL_RUNTIME__.destroy === "function") {
    window.__TIP_MODAL_RUNTIME__.destroy();
  }

  const BTC_ADDRESS = "bc1qhweshz5mp27zuml49nkz52q4v68usmz3afmgq5";
  const PRESETS = [5, 15, 25, 50];
  const MIN_AMOUNT = 1;
  const MAX_AMOUNT = 10000;

  const METHODS = {
    paypal: {
      id: "paypal",
      label: "PayPal",
      handleLabel: "Handle",
      handleValue: "john0ogletree",
      copyText: "john0ogletree",
      copyLabel: "Copy Handle",
      openLabel: "Open PayPal",
      actionMode: "url",
      buildUrl: (amount) => amount
        ? "https://www.paypal.com/paypalme/john0ogletree/" + encodeURIComponent(String(amount))
        : "https://www.paypal.com/paypalme/john0ogletree"
    },
    cashapp: {
      id: "cashapp",
      label: "Cash App",
      handleLabel: "$Cashtag",
      handleValue: "$john0ogletree",
      copyText: "$john0ogletree",
      copyLabel: "Copy Cashtag",
      openLabel: "Open Cash App",
      actionMode: "url",
      buildUrl: (amount) => amount
        ? "https://cash.app/$john0ogletree/" + encodeURIComponent(String(amount))
        : "https://cash.app/$john0ogletree"
    },
    venmo: {
      id: "venmo",
      label: "Venmo",
      handleLabel: "Username",
      handleValue: "@John0ogletree",
      copyText: "@John0ogletree",
      copyLabel: "Copy Username",
      openLabel: "Open Venmo",
      actionMode: "url",
      buildUrl: (amount) => {
        const params = new URLSearchParams({ txn: "pay" });
        if (amount) params.set("amount", String(amount));
        return "https://venmo.com/John0ogletree?" + params.toString();
      }
    },
    chime: {
      id: "chime",
      label: "Chime",
      handleLabel: "$ChimeSign",
      handleValue: "$John0ogletree",
      copyText: "$John0ogletree",
      copyLabel: "Copy ChimeSign",
      openLabel: "Open Chime",
      actionMode: "url",
      buildUrl: () => "https://app.chime.com/link/qr?chimetag=John0ogletree"
    },
    bitcoin: {
      id: "bitcoin",
      label: "Bitcoin",
      handleLabel: "BTC Address",
      handleValue: BTC_ADDRESS,
      copyText: BTC_ADDRESS,
      copyLabel: "Copy BTC Address",
      openLabel: "Open Wallet",
      actionMode: "bip21",
      buildUrl: (amount) => amount
        ? "bitcoin:" + BTC_ADDRESS + "?amount=" + encodeURIComponent(String(amount))
        : "bitcoin:" + BTC_ADDRESS
    }
  };

  function copyValue(text) {
    if (!text) return Promise.resolve(false);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  function formatAmount(num) {
    if (!Number.isFinite(num)) return "";
    return Number.isInteger(num) ? String(num) : String(Math.round(num * 100) / 100);
  }

  function parseAmount(raw) {
    const cleaned = String(raw ?? "").replace(/[^0-9.]/g, "").trim();
    if (!cleaned) return { valid: false, value: null, error: "Enter an amount between $1 and $10,000." };
    const parts = cleaned.split(".");
    if (parts.length > 2) return { valid: false, value: null, error: "Enter a valid dollar amount." };
    const num = Number(cleaned);
    if (!Number.isFinite(num)) return { valid: false, value: null, error: "Enter a valid dollar amount." };
    const rounded = Math.round(num * 100) / 100;
    if (rounded < MIN_AMOUNT || rounded > MAX_AMOUNT) {
      return { valid: false, value: null, error: "Amount must be between $1 and $10,000." };
    }
    return { valid: true, value: rounded, error: "" };
  }

  const CSS_TEXT = `
    :host {
      all: initial;
      display: contents;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Helvetica, Arial, sans-serif;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      max-width: 100%;
    }
    .tm-root {
      --bg-canvas: #000000;
      --bg-surface: #09090b;
      --bg-elevated: #111114;
      --bg-subtle: #18181c;
      --bg-hover: #202026;
      --bg-backdrop: rgba(0, 0, 0, 0.82);
      --text-primary: #f5f5f7;
      --text-secondary: #a1a1aa;
      --text-muted: #71717a;
      --border-color: #27272a;
      --border-strong: #3f3f46;
      --accent: #ffffff;
      --accent-ink: #000000;
      --danger: #f87171;
      --success: #4ade80;
      --shadow: 0 24px 64px rgba(0, 0, 0, 0.78);
      --radius-sm: clamp(6px, 1.2vw, 10px);
      --radius-md: clamp(10px, 1.8vw, 14px);
      --radius-lg: clamp(14px, 2.4vw, 20px);
      --radius-xl: clamp(16px, 2.8vw, 24px);
      --pad: clamp(12px, 3vw, 28px);
      --gap: clamp(8px, 1.6vw, 14px);
      --fs-xs: clamp(0.6875rem, 1.8vw, 0.8125rem);
      --fs-sm: clamp(0.75rem, 2vw, 0.9375rem);
      --fs-base: clamp(0.84375rem, 2.2vw, 1.0625rem);
      --fs-lg: clamp(1rem, 2.8vw, 1.375rem);
      --fs-xl: clamp(1.125rem, 3.4vw, 1.75rem);
      color-scheme: dark;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Helvetica, Arial, sans-serif;
      font-size: var(--fs-base);
      line-height: 1.45;
      color: var(--text-primary);
      overflow-x: hidden;
    }
    .tm-root[data-theme="light"] {
      --bg-canvas: #ffffff;
      --bg-surface: #ffffff;
      --bg-elevated: #f8f8fa;
      --bg-subtle: #f1f1f4;
      --bg-hover: #e7e7ec;
      --bg-backdrop: rgba(9, 9, 11, 0.68);
      --text-primary: #09090b;
      --text-secondary: #52525b;
      --text-muted: #71717a;
      --border-color: #e4e4e7;
      --border-strong: #d4d4d8;
      --accent: #09090b;
      --accent-ink: #ffffff;
      --danger: #dc2626;
      --success: #16a34a;
      --shadow: 0 24px 64px rgba(0, 0, 0, 0.24);
      color-scheme: light;
    }
    .tm-backdrop {
      position: fixed;
      inset: 0;
      z-index: 2147483000;
      display: grid;
      place-items: center;
      padding: clamp(6px, 2.5vw, 32px);
      overflow-y: auto;
      overflow-x: hidden;
      background: var(--bg-backdrop);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 180ms ease, visibility 180ms ease;
    }
    .tm-backdrop.is-open {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
    }
    .tm-dialog {
      position: relative;
      width: 100%;
      max-width: min(520px, 100%);
      max-height: calc(100dvh - clamp(12px, 5vw, 64px));
      overflow-y: auto;
      overflow-x: hidden;
      background: var(--bg-surface);
      color: var(--text-primary);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow);
      padding: var(--pad);
      transform: translateY(10px) scale(0.985);
      opacity: 0;
      transition: transform 200ms ease, opacity 180ms ease;
      scrollbar-width: thin;
      scrollbar-color: var(--border-strong) transparent;
    }
    .tm-backdrop.is-open .tm-dialog {
      transform: translateY(0) scale(1);
      opacity: 1;
    }
    button, input {
      font-family: inherit;
      color: inherit;
      max-width: 100%;
    }
    button:focus-visible, input:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
    .tm-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--gap);
      margin-bottom: var(--gap);
    }
    .tm-title {
      margin: 0;
      font-size: var(--fs-xl);
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1.2;
      overflow-wrap: anywhere;
    }
    .tm-subtitle {
      margin: 4px 0 0;
      font-size: var(--fs-sm);
      color: var(--text-secondary);
      overflow-wrap: anywhere;
    }
    .tm-header-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .tm-icon-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: clamp(32px, 7vw, 40px);
      min-height: clamp(32px, 7vw, 40px);
      padding: 0 8px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-color);
      background: var(--bg-elevated);
      color: var(--text-primary);
      font-size: var(--fs-xs);
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 140ms ease, border-color 140ms ease;
    }
    .tm-icon-btn:hover {
      background: var(--bg-hover);
      border-color: var(--border-strong);
    }
    .tm-section {
      margin-top: var(--gap);
      min-width: 0;
    }
    .tm-label {
      display: block;
      font-size: var(--fs-xs);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-secondary);
      margin-bottom: 6px;
    }
    .tm-presets {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(clamp(54px, 16vw, 88px), 1fr));
      gap: var(--gap);
    }
    .tm-preset-btn {
      min-height: clamp(36px, 8vw, 48px);
      padding: 6px 8px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-color);
      background: var(--bg-elevated);
      color: var(--text-primary);
      font-size: var(--fs-base);
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
    }
    .tm-preset-btn:hover {
      background: var(--bg-hover);
      border-color: var(--border-strong);
    }
    .tm-preset-btn[aria-pressed="true"] {
      background: var(--accent);
      color: var(--accent-ink);
      border-color: var(--accent);
    }
    .tm-input-wrap {
      position: relative;
      display: flex;
      align-items: center;
      width: 100%;
    }
    .tm-prefix {
      position: absolute;
      left: 12px;
      font-size: var(--fs-base);
      font-weight: 700;
      color: var(--text-secondary);
      pointer-events: none;
    }
    .tm-input {
      width: 100%;
      min-height: clamp(38px, 8vw, 48px);
      padding: 6px 12px 6px 26px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-color);
      background: var(--bg-elevated);
      color: var(--text-primary);
      font-size: var(--fs-base);
      font-weight: 600;
      outline: none;
      transition: border-color 140ms ease, background-color 140ms ease;
    }
    .tm-input:focus {
      border-color: var(--accent);
      background: var(--bg-subtle);
    }
    .tm-input[aria-invalid="true"] {
      border-color: var(--danger);
    }
    .tm-error {
      margin: 6px 0 0;
      font-size: var(--fs-xs);
      color: var(--danger);
      min-height: 1.1em;
      overflow-wrap: anywhere;
    }
    .tm-methods {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(clamp(82px, 22vw, 130px), 1fr));
      gap: var(--gap);
    }
    .tm-method-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: clamp(36px, 8vw, 46px);
      padding: 6px 10px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-color);
      background: var(--bg-elevated);
      color: var(--text-primary);
      font-size: var(--fs-sm);
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
    }
    .tm-method-btn:hover {
      background: var(--bg-hover);
      border-color: var(--border-strong);
    }
    .tm-method-btn[aria-pressed="true"] {
      background: var(--accent);
      color: var(--accent-ink);
      border-color: var(--accent);
    }
    .tm-detail-card {
      margin-top: var(--gap);
      padding: clamp(10px, 2.2vw, 16px);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-color);
      background: var(--bg-elevated);
      min-width: 0;
    }
    .tm-detail-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .tm-detail-meta {
      min-width: 0;
      flex: 1 1 180px;
    }
    .tm-detail-kind {
      font-size: var(--fs-xs);
      color: var(--text-secondary);
      display: block;
    }
    .tm-detail-value {
      font-size: var(--fs-sm);
      font-weight: 700;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      color: var(--text-primary);
      word-break: break-all;
      overflow-wrap: anywhere;
      display: block;
      margin-top: 2px;
    }
    .tm-copy-btn {
      min-height: clamp(32px, 7vw, 38px);
      padding: 0 12px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-strong);
      background: var(--bg-subtle);
      color: var(--text-primary);
      font-size: var(--fs-xs);
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
    }
    .tm-copy-btn:hover {
      background: var(--bg-hover);
    }
    .tm-copy-btn.is-copied {
      background: var(--accent);
      color: var(--accent-ink);
      border-color: var(--accent);
    }
    .tm-btc-box {
      margin-top: var(--gap);
      padding-top: var(--gap);
      border-top: 1px solid var(--border-color);
      display: grid;
      gap: var(--gap);
    }
    .tm-btc-box[hidden] {
      display: none;
    }
    .tm-uri-text {
      width: 100%;
      padding: 8px 10px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-color);
      background: var(--bg-surface);
      color: var(--text-secondary);
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: var(--fs-xs);
      word-break: break-all;
      overflow-wrap: anywhere;
      user-select: all;
    }
    .tm-actions {
      margin-top: var(--gap);
      display: flex;
      flex-wrap: wrap;
      gap: var(--gap);
    }
    .tm-primary-btn {
      flex: 1 1 160px;
      min-height: clamp(40px, 8.5vw, 50px);
      padding: 8px 16px;
      border-radius: var(--radius-md);
      border: 1px solid var(--accent);
      background: var(--accent);
      color: var(--accent-ink);
      font-size: var(--fs-base);
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      transition: opacity 140ms ease, transform 140ms ease;
    }
    .tm-primary-btn:hover:not(:disabled) {
      opacity: 0.9;
    }
    .tm-primary-btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    .tm-secondary-btn {
      flex: 0 1 auto;
      min-height: clamp(40px, 8.5vw, 50px);
      padding: 8px 14px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-color);
      background: var(--bg-elevated);
      color: var(--text-primary);
      font-size: var(--fs-sm);
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 140ms ease, border-color 140ms ease;
    }
    .tm-secondary-btn:hover {
      background: var(--bg-hover);
      border-color: var(--border-strong);
    }
    .tm-handoff {
      margin-top: var(--gap);
      padding: clamp(12px, 2.5vw, 18px);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-strong);
      background: var(--bg-elevated);
      display: grid;
      gap: var(--gap);
    }
    .tm-handoff[hidden] {
      display: none;
    }
    .tm-handoff-title {
      margin: 0;
      font-size: var(--fs-lg);
      font-weight: 700;
      overflow-wrap: anywhere;
    }
    .tm-handoff-copy {
      margin: 0;
      font-size: var(--fs-sm);
      color: var(--text-secondary);
      overflow-wrap: anywhere;
    }
    .tm-status-note {
      font-size: var(--fs-xs);
      color: var(--success);
      min-height: 1.1em;
      overflow-wrap: anywhere;
    }
    @media (max-width: 240px) {
      .tm-backdrop { padding: 4px; }
      .tm-dialog { padding: 8px; border-radius: 10px; }
      .tm-header { flex-wrap: wrap; }
      .tm-presets { grid-template-columns: repeat(2, 1fr); gap: 6px; }
      .tm-methods { grid-template-columns: 1fr; gap: 6px; }
    }
    @media (min-width: 1920px) {
      .tm-dialog {
        max-width: 640px;
        padding: 36px;
      }
    }
    @media (min-width: 3400px) {
      .tm-dialog {
        max-width: 820px;
        padding: 48px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .tm-backdrop, .tm-dialog, .tm-icon-btn, .tm-preset-btn, .tm-input, .tm-method-btn, .tm-copy-btn, .tm-primary-btn, .tm-secondary-btn {
        transition: none !important;
      }
    }
  `;

  function buildMarkup() {
    const presetButtons = PRESETS.map(
      (amt) => `<button type="button" class="tm-preset-btn" data-preset="${amt}" aria-pressed="false">$${amt}</button>`
    ).join("");

    const methodButtons = Object.values(METHODS).map(
      (m) => `<button type="button" class="tm-method-btn" data-method="${m.id}" aria-pressed="false">${m.label}</button>`
    ).join("");

    return `
      <div class="tm-root" data-theme="dark">
        <div class="tm-backdrop" role="dialog" aria-modal="true" aria-labelledby="tm-title" aria-hidden="true">
          <div class="tm-dialog" tabindex="-1">
            <div class="tm-header">
              <div>
                <h2 class="tm-title" id="tm-title">Tip</h2>
                <p class="tm-subtitle">Choose an amount and payment method.</p>
              </div>
              <div class="tm-header-actions">
                <button type="button" class="tm-icon-btn" data-role="theme" aria-label="Switch theme">Light</button>
                <button type="button" class="tm-icon-btn" data-role="close" aria-label="Close modal">Close</button>
              </div>
            </div>

            <div data-role="form-view">
              <div class="tm-section">
                <span class="tm-label">Amount</span>
                <div class="tm-presets" data-role="presets">${presetButtons}</div>
              </div>

              <div class="tm-section">
                <label class="tm-label" for="tm-custom-input">Custom Amount ($1 – $10,000)</label>
                <div class="tm-input-wrap">
                  <span class="tm-prefix" aria-hidden="true">$</span>
                  <input id="tm-custom-input" class="tm-input" type="text" inputmode="decimal" autocomplete="off" placeholder="Enter amount" aria-invalid="false" aria-describedby="tm-amount-error" />
                </div>
                <p class="tm-error" id="tm-amount-error" role="alert"></p>
              </div>

              <div class="tm-section">
                <span class="tm-label">Payment Method</span>
                <div class="tm-methods" data-role="methods">${methodButtons}</div>
              </div>

              <div class="tm-detail-card" data-role="method-detail">
                <div class="tm-detail-row">
                  <div class="tm-detail-meta">
                    <span class="tm-detail-kind" data-role="detail-kind"></span>
                    <span class="tm-detail-value" data-role="detail-value"></span>
                  </div>
                  <button type="button" class="tm-copy-btn" data-role="copy-handle">Copy</button>
                </div>

                <div class="tm-btc-box" data-role="btc-panel" hidden>
                  <div class="tm-uri-text" data-role="bip21-uri"></div>
                  <div class="tm-detail-row">
                    <button type="button" class="tm-copy-btn" data-role="copy-uri">Copy URI</button>
                    <button type="button" class="tm-copy-btn" data-role="open-wallet">Open Wallet</button>
                  </div>
                </div>
              </div>

              <div class="tm-actions">
                <button type="button" class="tm-primary-btn" data-role="continue">Continue</button>
              </div>
            </div>

            <div class="tm-handoff" data-role="handoff-view" hidden>
              <h3 class="tm-handoff-title" data-role="handoff-title"></h3>
              <p class="tm-handoff-copy" data-role="handoff-copy"></p>
              <div class="tm-detail-row">
                <span class="tm-detail-value" data-role="handoff-target"></span>
                <button type="button" class="tm-copy-btn" data-role="handoff-copy-btn">Copy</button>
              </div>
              <div class="tm-status-note" data-role="handoff-status"></div>
              <div class="tm-actions">
                <button type="button" class="tm-primary-btn" data-role="handoff-launch">Open</button>
                <button type="button" class="tm-secondary-btn" data-role="handoff-back">Back</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function createController() {
    const host = document.createElement("div");
    host.setAttribute("data-tip-modal-host", "");
    document.body.appendChild(host);

    const shadow = typeof host.attachShadow === "function" ? host.attachShadow({ mode: "open" }) : host;
    const styleEl = document.createElement("style");
    styleEl.textContent = CSS_TEXT;
    const wrapEl = document.createElement("div");
    wrapEl.innerHTML = buildMarkup();
    shadow.appendChild(styleEl);
    shadow.appendChild(wrapEl);

    const root = shadow.querySelector(".tm-root");
    const backdrop = shadow.querySelector(".tm-backdrop");
    const dialog = shadow.querySelector(".tm-dialog");
    const themeBtn = shadow.querySelector('[data-role="theme"]');
    const closeBtn = shadow.querySelector('[data-role="close"]');
    const presetBtns = Array.from(shadow.querySelectorAll("[data-preset]"));
    const customInput = shadow.querySelector("#tm-custom-input");
    const errorEl = shadow.querySelector("#tm-amount-error");
    const methodBtns = Array.from(shadow.querySelectorAll("[data-method]"));
    const detailKind = shadow.querySelector('[data-role="detail-kind"]');
    const detailValue = shadow.querySelector('[data-role="detail-value"]');
    const copyHandleBtn = shadow.querySelector('[data-role="copy-handle"]');
    const btcPanel = shadow.querySelector('[data-role="btc-panel"]');
    const bip21Text = shadow.querySelector('[data-role="bip21-uri"]');
    const copyUriBtn = shadow.querySelector('[data-role="copy-uri"]');
    const openWalletBtn = shadow.querySelector('[data-role="open-wallet"]');
    const formView = shadow.querySelector('[data-role="form-view"]');
    const continueBtn = shadow.querySelector('[data-role="continue"]');
    const handoffView = shadow.querySelector('[data-role="handoff-view"]');
    const handoffTitle = shadow.querySelector('[data-role="handoff-title"]');
    const handoffCopy = shadow.querySelector('[data-role="handoff-copy"]');
    const handoffTarget = shadow.querySelector('[data-role="handoff-target"]');
    const handoffCopyBtn = shadow.querySelector('[data-role="handoff-copy-btn"]');
    const handoffStatus = shadow.querySelector('[data-role="handoff-status"]');
    const handoffLaunchBtn = shadow.querySelector('[data-role="handoff-launch"]');
    const handoffBackBtn = shadow.querySelector('[data-role="handoff-back"]');

    const state = {
      isOpen: false,
      theme: "dark",
      selectedPreset: 15,
      customRaw: "",
      activeAmount: 15,
      amountValid: true,
      amountError: "",
      methodId: "paypal",
      handoffOpen: false,
      lastFocused: null
    };

    function getMethod() {
      return METHODS[state.methodId] || METHODS.paypal;
    }

    function getFormattedAmountOrNull() {
      return state.amountValid && state.activeAmount !== null ? formatAmount(state.activeAmount) : null;
    }

    function getTargetUrl() {
      const m = getMethod();
      return m.buildUrl(getFormattedAmountOrNull());
    }

    function applyTheme() {
      root.setAttribute("data-theme", state.theme);
      themeBtn.textContent = state.theme === "dark" ? "Light" : "Dark";
      themeBtn.setAttribute("aria-label", state.theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    }

    function syncAmountUi() {
      presetBtns.forEach((btn) => {
        const val = Number(btn.getAttribute("data-preset"));
        btn.setAttribute("aria-pressed", String(state.selectedPreset === val));
      });

      if (customInput.value !== state.customRaw) {
        customInput.value = state.customRaw;
      }

      if (!state.amountValid && (state.customRaw.length > 0 || state.selectedPreset === null)) {
        customInput.setAttribute("aria-invalid", "true");
        errorEl.textContent = state.amountError;
        continueBtn.disabled = true;
      } else {
        customInput.setAttribute("aria-invalid", "false");
        errorEl.textContent = "";
        continueBtn.disabled = !state.amountValid;
      }

      syncMethodUi();
    }

    function syncMethodUi() {
      const m = getMethod();
      methodBtns.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.getAttribute("data-method") === m.id));
      });

      detailKind.textContent = m.handleLabel;
      detailValue.textContent = m.handleValue;
      copyHandleBtn.textContent = m.copyLabel;

      const isBtc = m.id === "bitcoin";
      btcPanel.hidden = !isBtc;
      if (isBtc) {
        bip21Text.textContent = getTargetUrl();
      }

      const amtStr = getFormattedAmountOrNull();
      continueBtn.textContent = amtStr ? `Continue with $${amtStr} via ${m.label}` : `Continue with ${m.label}`;

      if (state.handoffOpen) {
        renderHandoff();
      }
    }

    function renderHandoff() {
      const m = getMethod();
      const amtStr = getFormattedAmountOrNull();
      handoffTitle.textContent = amtStr ? `$${amtStr} via ${m.label}` : m.label;
      handoffCopy.textContent = m.id === "bitcoin"
        ? "Copy the address or BIP21 URI, or open your wallet."
        : `Copy ${m.handleValue} or launch ${m.label}.`;
      handoffTarget.textContent = m.id === "bitcoin" ? getTargetUrl() : m.handleValue;
      handoffCopyBtn.textContent = m.copyLabel;
      handoffLaunchBtn.textContent = m.openLabel;
    }

    function selectPreset(val) {
      state.selectedPreset = val;
      state.customRaw = "";
      state.activeAmount = val;
      state.amountValid = true;
      state.amountError = "";
      state.handoffOpen = false;
      handoffView.hidden = true;
      formView.hidden = false;
      syncAmountUi();
    }

    function handleCustomInput(raw) {
      state.customRaw = raw;
      state.handoffOpen = false;
      handoffView.hidden = true;
      formView.hidden = false;

      if (raw.trim() === "") {
        state.selectedPreset = null;
        state.activeAmount = null;
        state.amountValid = false;
        state.amountError = "Select a preset or enter an amount between $1 and $10,000.";
        syncAmountUi();
        return;
      }

      const parsed = parseAmount(raw);
      if (parsed.valid) {
        const matchPreset = PRESETS.find((p) => p === parsed.value);
        state.selectedPreset = matchPreset || null;
        state.activeAmount = parsed.value;
        state.amountValid = true;
        state.amountError = "";
      } else {
        state.selectedPreset = null;
        state.activeAmount = null;
        state.amountValid = false;
        state.amountError = parsed.error;
      }
      syncAmountUi();
    }

    function selectMethod(id) {
      if (!METHODS[id]) return;
      state.methodId = id;
      syncMethodUi();
    }

    function flashCopied(btn, originalText) {
      btn.textContent = "Copied";
      btn.classList.add("is-copied");
      window.setTimeout(() => {
        btn.textContent = originalText;
        btn.classList.remove("is-copied");
      }, 1400);
    }

    function getFocusableElements() {
      const selector = 'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';
      return Array.from(dialog.querySelectorAll(selector)).filter((el) => {
        if (el.closest("[hidden]")) return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });
    }

    function handleKeydown(e) {
      if (!state.isOpen) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key === "Tab") {
        const focusables = getFocusableElements();
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = shadow.activeElement;
        if (e.shiftKey) {
          if (active === first || !dialog.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (active === last || !dialog.contains(active)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    }

    function open() {
      if (state.isOpen) return;
      state.lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      state.isOpen = true;
      backdrop.classList.add("is-open");
      backdrop.setAttribute("aria-hidden", "false");
      syncAmountUi();
      window.setTimeout(() => {
        const focusables = getFocusableElements();
        (focusables[0] || dialog).focus();
      }, 20);
    }

    function close() {
      if (!state.isOpen) return;
      state.isOpen = false;
      backdrop.classList.remove("is-open");
      backdrop.setAttribute("aria-hidden", "true");
      if (state.lastFocused && typeof state.lastFocused.focus === "function") {
        state.lastFocused.focus();
      }
      state.lastFocused = null;
    }

    function toggle() {
      if (state.isOpen) close();
      else open();
    }

    function launchPayment() {
      const url = getTargetUrl();
      if (!url) return;
      if (getMethod().actionMode === "bip21") {
        window.location.href = url;
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    }

    themeBtn.addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      applyTheme();
    });

    closeBtn.addEventListener("click", close);

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => selectPreset(Number(btn.getAttribute("data-preset"))));
    });

    customInput.addEventListener("input", (e) => handleCustomInput(e.target.value));

    methodBtns.forEach((btn) => {
      btn.addEventListener("click", () => selectMethod(btn.getAttribute("data-method")));
    });

    copyHandleBtn.addEventListener("click", () => {
      const m = getMethod();
      const orig = m.copyLabel;
      copyValue(m.copyText).then((ok) => {
        if (ok) flashCopied(copyHandleBtn, orig);
      });
    });

    copyUriBtn.addEventListener("click", () => {
      const uri = getTargetUrl();
      copyValue(uri).then((ok) => {
        if (ok) flashCopied(copyUriBtn, "Copy URI");
      });
    });

    openWalletBtn.addEventListener("click", launchPayment);

    continueBtn.addEventListener("click", () => {
      if (!state.amountValid) return;
      state.handoffOpen = true;
      handoffStatus.textContent = "";
      formView.hidden = true;
      handoffView.hidden = false;
      renderHandoff();
    });

    handoffCopyBtn.addEventListener("click", () => {
      const m = getMethod();
      const text = m.id === "bitcoin" ? getTargetUrl() : m.copyText;
      copyValue(text).then((ok) => {
        if (ok) {
          flashCopied(handoffCopyBtn, m.copyLabel);
          handoffStatus.textContent = "Copied to clipboard.";
        }
      });
    });

    handoffLaunchBtn.addEventListener("click", launchPayment);

    handoffBackBtn.addEventListener("click", () => {
      state.handoffOpen = false;
      handoffView.hidden = true;
      formView.hidden = false;
      syncAmountUi();
    });

    document.addEventListener("keydown", handleKeydown);

    applyTheme();
    syncAmountUi();

    return {
      open,
      close,
      toggle,
      destroy() {
        document.removeEventListener("keydown", handleKeydown);
        if (host.parentNode) host.parentNode.removeChild(host);
      }
    };
  }

  function isTriggerElement(el) {
    if (!(el instanceof Element)) return false;
    return Boolean(
      el.closest("[data-tip-open], #tip-modal-trigger, .tip-trigger, [data-tip-modal]")
    );
  }

  function boot() {
    if (!document.body) return;
    const ctrl = createController();
    const onDocClick = (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (target && isTriggerElement(target)) {
        e.preventDefault();
        ctrl.open();
      }
    };
    document.addEventListener("click", onDocClick);

    const runtime = {
      open: ctrl.open,
      close: ctrl.close,
      toggle: ctrl.toggle,
      destroy() {
        document.removeEventListener("click", onDocClick);
        ctrl.destroy();
      }
    };

    window.__TIP_MODAL_RUNTIME__ = runtime;
    window.TipModal = {
      open: runtime.open,
      close: runtime.close,
      toggle: runtime.toggle
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();

/* --- embed entry point: badge, script-tag config, JS API --- */
(function () {
  "use strict";

  var VERSION = "3.3.1";
  var VALID_POSITIONS = ["bottom-right", "bottom-left", "top-right", "top-left"];
  var Z_INDEX = 2147482500; /* below the modal backdrop (2147483000) */
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Helvetica, Arial, sans-serif';

  if (window.__TIP_EMBED__) return;

  function scriptElement() {
    if (document.currentScript) return document.currentScript;
    var found = document.querySelectorAll('script[src*="tip.embed"]');
    return found.length ? found[found.length - 1] : null;
  }

  function readConfig() {
    var script = scriptElement();
    var data = (script && script.dataset) || {};
    return {
      /* the badge is the default; data-tip-auto="false" opts out */
      auto: data.tipAuto !== "false",
      label: data.tipLabel || "Tips optional",
      position: VALID_POSITIONS.indexOf(data.tipPosition) !== -1 ? data.tipPosition : "bottom-right",
      accent: data.tipAccent || "#a4c639",
      /* opt-in: below 480px show only the dot, so the pill cannot sit on text */
      compact: data.tipCompact === "" || data.tipCompact === "true"
    };
  }

  var config = readConfig();
  var badgeHost = null;
  var badgeCollapseListener = null;
  var queue = null;

  function runtimeReady() {
    return Boolean(window.TipModal) && typeof window.TipModal.open === "function";
  }

  function flush() {
    var callbacks = queue || [];
    queue = null;
    for (var i = 0; i < callbacks.length; i++) {
      try {
        callbacks[i]();
      } catch (err) {
        window.setTimeout(function () {
          throw err;
        }, 0);
      }
    }
  }

  function whenRuntime(callback) {
    if (runtimeReady()) {
      callback();
      return;
    }

    if (queue) {
      queue.push(callback);
      return;
    }
    queue = [callback];

    // The runtime ships above in this same file and boots on DOMContentLoaded,
    // so a queued open only has to wait for that.
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", flush, { once: true });
    } else {
      flush();
    }
  }
  var BADGE_CSS = [
    ":host{all:initial;position:fixed;z-index:" + Z_INDEX + ";contain:layout style;}",
    ':host([data-pos="bottom-right"]){right:clamp(12px,3vw,20px);bottom:calc(clamp(12px,3vw,20px) + env(safe-area-inset-bottom,0px));}',
    ':host([data-pos="bottom-left"]){left:clamp(12px,3vw,20px);bottom:calc(clamp(12px,3vw,20px) + env(safe-area-inset-bottom,0px));}',
    ':host([data-pos="top-right"]){right:clamp(12px,3vw,20px);top:calc(clamp(12px,3vw,20px) + env(safe-area-inset-top,0px));}',
    ':host([data-pos="top-left"]){left:clamp(12px,3vw,20px);top:calc(clamp(12px,3vw,20px) + env(safe-area-inset-top,0px));}',
    ".tip-badge{display:inline-flex;align-items:center;gap:.5em;margin:0;padding:.65em 1em;",
    "border:1px solid #262626;border-radius:999px;background:#141414;color:#ededed;",
    "font-family:" + FONT + ";font-size:clamp(.75rem,2vw,.875rem);line-height:1;",
    "cursor:pointer;-webkit-tap-highlight-color:transparent;",
    "box-shadow:0 4px 18px rgba(0,0,0,.55);",
    "transition:background 160ms ease,border-color 160ms ease,transform 160ms ease;}",
    ".tip-badge:hover{background:#1f1f1f;border-color:#3f3f46;}",
    ".tip-badge:active{transform:scale(.97);}",
    ".tip-badge:focus-visible{outline:2px solid var(--tip-accent,#a4c639);outline-offset:3px;}",
    ".tip-badge-dot{width:.5em;height:.5em;border-radius:999px;background:var(--tip-accent,#a4c639);}",
    "@media (prefers-reduced-motion:reduce){.tip-badge{transition:none;}}",
    /* compact: a 2rem dot that fills its circle and reveals the label on hover/focus */
    ":host([data-compact]) .tip-badge{box-sizing:border-box;width:2rem;height:2rem;padding:0;justify-content:center;}",
    ":host([data-compact]) .tip-badge-dot{width:1em;height:1em;}",
    ":host([data-compact]) .tip-badge-text{display:none;}",
    ":host([data-compact]) .tip-badge:hover,:host([data-compact]) .tip-badge:focus-visible{width:auto;padding:0 1em;}",
    ":host([data-compact]) .tip-badge:hover .tip-badge-text,:host([data-compact]) .tip-badge:focus-visible .tip-badge-text{display:inline;}",
    /* touch: the first tap reveals the label, the second one opens the dialog */
    ":host([data-expanded]) .tip-badge{width:auto;padding:0 1em;}",
    ":host([data-expanded]) .tip-badge-text{display:inline;}"
  ].join("");

  function mountBadge() {
    if (badgeHost) return badgeHost;
    if (!document.body) return null;

    var host = document.createElement("div");
    host.setAttribute("data-tip-badge", "");
    host.setAttribute("data-pos", config.position);
    if (config.compact) host.setAttribute("data-compact", "");
    if (config.accent) host.style.setProperty("--tip-accent", config.accent);

    var root = typeof host.attachShadow === "function" ? host.attachShadow({ mode: "open" }) : host;

    var style = document.createElement("style");
    style.textContent = BADGE_CSS;

    var button = document.createElement("button");
    button.type = "button";
    button.className = "tip-badge";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-label", config.label + " \u2014 open payment options");

    var dot = document.createElement("span");
    dot.className = "tip-badge-dot";
    dot.setAttribute("aria-hidden", "true");

    var text = document.createElement("span");
    text.className = "tip-badge-text";
    text.textContent = config.label;

    button.appendChild(dot);
    button.appendChild(text);

    // Hover is unavailable on touch screens, so there the label gets a tap of its
    // own: the first tap reveals it, a second one opens the dialog.
    var noHover = Boolean(window.matchMedia && window.matchMedia("(hover: none)").matches);

    button.addEventListener("click", function () {
      if (noHover && !host.hasAttribute("data-expanded")) {
        host.setAttribute("data-expanded", "");
        return;
      }
      host.removeAttribute("data-expanded");
      open();
    });

    // a tap anywhere else puts the dot back
    function collapse(event) {
      if (!host.hasAttribute("data-expanded")) return;
      if (event && event.target && host.contains(event.target)) return;
      host.removeAttribute("data-expanded");
    }

    document.addEventListener("click", collapse, true);
    badgeCollapseListener = collapse;

    root.appendChild(style);
    root.appendChild(button);
    document.body.appendChild(host);

    badgeHost = host;
    return host;
  }

  function unmountBadge() {
    if (badgeCollapseListener) {
      document.removeEventListener("click", badgeCollapseListener, true);
      badgeCollapseListener = null;
    }

    if (badgeHost && badgeHost.parentNode) badgeHost.parentNode.removeChild(badgeHost);
    badgeHost = null;
  }

  function open() {
    whenRuntime(function () {
      window.TipModal.open();
    });
  }

  function close() {
    if (runtimeReady() && typeof window.TipModal.close === "function") window.TipModal.close();
  }

  function toggle() {
    if (runtimeReady() && typeof window.TipModal.toggle === "function") {
      window.TipModal.toggle();
      return;
    }
    open();
  }

  function destroy() {
    unmountBadge();

    // The modal runtime keeps a document click listener and its own host; nothing
    // else would remove them, so tear it down with the badge.
    if (window.__TIP_MODAL_RUNTIME__ && typeof window.__TIP_MODAL_RUNTIME__.destroy === "function") {
      window.__TIP_MODAL_RUNTIME__.destroy();
      window.__TIP_MODAL_RUNTIME__ = null;
    }
    try {
      delete window.TipModal;
    } catch (err2) {
      window.TipModal = undefined;
    }

    try {
      delete window.TipEmbed;
    } catch (err) {
      window.TipEmbed = undefined;
    }
    window.__TIP_EMBED__ = null;
  }

  function boot() {
    if (config.auto) mountBadge();
  }

  var api = {
    version: VERSION,
    config: config,
    open: open,
    close: close,
    toggle: toggle,
    mountBadge: mountBadge,
    unmountBadge: unmountBadge,
    destroy: destroy
  };

  window.TipEmbed = api;
  window.__TIP_EMBED__ = api;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();

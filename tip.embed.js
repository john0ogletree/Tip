/*!
 * tip.embed.js — embeddable entry point for the tip.jao.life payment widget
 *
 * One tag, no markup or CSS needed in the host page:
 *   <script src="https://tip.jao.life/tip.embed.js" data-tip-auto defer></script>
 *
 * Payment handles, amounts and the modal itself live in tip-modal.embed.js,
 * which this loader fetches from its own origin on first open.
 */
(function () {
  "use strict";

  var VERSION = "2.0.1";
  var MODAL_FILE = "tip-modal.embed.js";
  var VALID_POSITIONS = ["bottom-right", "bottom-left", "top-right", "top-left"];
  var Z_INDEX = 2147482500; /* below the modal backdrop (2147483000) */
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Helvetica, Arial, sans-serif';

  if (window.__TIP_EMBED__) return;

  function scriptElement() {
    if (document.currentScript) return document.currentScript;
    var found = document.querySelectorAll('script[src*="tip.embed"]');
    return found.length ? found[found.length - 1] : null;
  }

  function resolveModalUrl(script) {
    try {
      if (script && script.src) return new URL(MODAL_FILE, script.src).href;
    } catch (err) {
      /* fall through to relative */
    }
    return MODAL_FILE;
  }

  function readConfig() {
    var script = scriptElement();
    var data = (script && script.dataset) || {};
    var has = function (key) {
      return Object.prototype.hasOwnProperty.call(data, key);
    };
    return {
      auto: has("tipAuto") && data.tipAuto !== "false",
      label: data.tipLabel || "Tip",
      position: VALID_POSITIONS.indexOf(data.tipPosition) !== -1 ? data.tipPosition : "bottom-right",
      accent: data.tipAccent || "",
      modalUrl: resolveModalUrl(script)
    };
  }

  var config = readConfig();
  var badgeHost = null;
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

    var existing = document.querySelector("script[data-tip-runtime]");
    if (existing) {
      existing.addEventListener("load", flush);
      return;
    }

    var script = document.createElement("script");
    script.src = config.modalUrl;
    script.async = true;
    script.setAttribute("data-tip-runtime", "");
    script.addEventListener("load", flush);
    script.addEventListener("error", function () {
      queue = null;
      if (window.console && typeof console.error === "function") {
        console.error("[tip.embed] could not load " + config.modalUrl);
      }
    });
    document.head.appendChild(script);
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
    ".tip-badge:focus-visible{outline:2px solid var(--tip-accent,#ededed);outline-offset:3px;}",
    ".tip-badge-dot{width:.5em;height:.5em;border-radius:999px;background:var(--tip-accent,#ededed);}",
    "@media (prefers-reduced-motion:reduce){.tip-badge{transition:none;}}"
  ].join("");

  // The runtime renders the Bitcoin panel with `display: grid`, which beats the
  // [hidden] attribute it sets for every other method, so the Bitcoin-only
  // controls (BIP21 URI, Copy URI, Open Wallet) showed no matter what was
  // selected. Restore what the attribute already asks for.
  var RUNTIME_FIX_CSS = '[data-role="btc-panel"][hidden]{display:none!important;}';

  function patchRuntimeStyles() {
    var host = document.querySelector("[data-tip-modal-host]");
    var root = host && host.shadowRoot;
    if (!root || root.querySelector("style[data-tip-fix]")) return;
    var style = document.createElement("style");
    style.setAttribute("data-tip-fix", "");
    style.textContent = RUNTIME_FIX_CSS;
    root.appendChild(style);
  }

  function mountBadge() {
    if (badgeHost) return badgeHost;
    if (!document.body) return null;

    var host = document.createElement("div");
    host.setAttribute("data-tip-badge", "");
    host.setAttribute("data-pos", config.position);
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
    button.addEventListener("click", function () {
      open();
    });

    root.appendChild(style);
    root.appendChild(button);
    document.body.appendChild(host);

    badgeHost = host;
    return host;
  }

  function unmountBadge() {
    if (badgeHost && badgeHost.parentNode) badgeHost.parentNode.removeChild(badgeHost);
    badgeHost = null;
  }

  function open() {
    whenRuntime(function () {
      patchRuntimeStyles();
      window.TipModal.open();
    });
  }

  function close() {
    if (runtimeReady() && typeof window.TipModal.close === "function") window.TipModal.close();
  }

  function toggle() {
    if (runtimeReady() && typeof window.TipModal.toggle === "function") {
      patchRuntimeStyles();
      window.TipModal.toggle();
      return;
    }
    open();
  }

  function destroy() {
    unmountBadge();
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

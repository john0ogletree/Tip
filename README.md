# Tip

Payment widget served at <https://tip.jao.life>. All donation handles, amount presets and payment URLs live in one file here; other sites load it with a single tag instead of copying the details in.

## Embed on any site

```html
<script src="https://tip.jao.life/tip.embed.js" data-tip-auto defer></script>
```

That is the whole integration: the tag injects a floating badge, and the modal runtime is fetched on first open. Nothing to copy, no markup or CSS to add.

### Options

Set these as `data-` attributes on the script tag itself.

| Attribute | Values | Default | Effect |
| --- | --- | --- | --- |
| `data-tip-auto` | present | off | mount the floating badge |
| `data-tip-label` | any text | `Tip` | badge label |
| `data-tip-position` | `bottom-right`, `bottom-left`, `top-right`, `top-left` | `bottom-right` | which corner the badge sits in |
| `data-tip-accent` | any CSS colour | `#ededed` | dot and focus-ring colour |

Leave `data-tip-auto` off to drive the widget from your own UI instead.

## Trigger from an existing button

Any of these selectors open the modal when clicked:

```html
<button type="button" data-tip-open>Tip</button>
```

`[data-tip-open]`, `#tip-modal-trigger`, `.tip-trigger` and `[data-tip-modal]` all work.

## JavaScript API

```js
TipEmbed.open();
TipEmbed.close();
TipEmbed.toggle();
TipEmbed.mountBadge();
TipEmbed.unmountBadge();
TipEmbed.destroy();
TipEmbed.config; // resolved settings read from the script tag
```

`window.TipModal` is the modal runtime once it has been loaded; `TipEmbed` is the stable surface to call.

## Loading it dynamically

```js
var s = document.createElement("script");
s.src = "https://tip.jao.life/tip.embed.js";
s.setAttribute("data-tip-auto", "");
s.setAttribute("data-tip-position", "bottom-left");
document.head.appendChild(s);
```

Config is read from the tag at execution time, so it works for injected scripts too.

## Payment methods

Held in `tip-modal.embed.js` as the single source of truth.

| Method | Handle |
| --- | --- |
| PayPal | `john0ogletree` — <https://paypal.me/john0ogletree> |
| Cash App | `$john0ogletree` |
| Venmo | `@John0ogletree` |
| Chime | `$John0ogletree` |
| Bitcoin | on-chain address in `tip-modal.embed.js` |

Presets are $5, $15, $25 and $50 with a custom amount from $1 to $10,000. Where the provider supports it, the chosen amount is carried into the payment URL.

## iframe fallback

`https://tip.jao.life/` renders the modal alone on a transparent page, opening itself on load — that is the target earlier integrations embedded:

```html
<iframe src="https://tip.jao.life/" title="Tip" loading="lazy"></iframe>
```

Prefer the script tag: it gets the badge, theme handling and postMessage-free behaviour in one file.

## Files

| File | Purpose |
| --- | --- |
| `tip.embed.js` | embeddable entry point — badge plus runtime loader |
| `tip-modal.embed.js` | modal UI, payment methods, amount handling |
| `index.html` | transparent iframe target |

## Notes

- Assets are cached by GitHub Pages; add `?v=` to either URL when you need a hard refresh after a change.
- The badge and modal are rendered in shadow roots, so host-page CSS does not leak in either direction.
- `data-tip-auto` is opt-in; including the tag without it changes nothing visible.

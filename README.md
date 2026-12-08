# Tip

Payment widget served at <https://tip.jao.life>. The handles, amount presets, payment URLs and the dialog itself all live in one file; other sites load it with a single tag instead of copying the details in.

## Embed on any site

```html
<script src="https://tip.jao.life/tip.embed.js" defer></script>
```

That is the whole integration: no attributes, no markup, no CSS. The tag mounts the floating badge and opens the dialog that ships in the same file — nothing else to fetch or configure.

### Optional overrides

The defaults above are the integration. Set these only if you want something different.

| Attribute | Values | Default | Effect |
| --- | --- | --- | --- |
| `data-tip-label` | any text | `Tips optional` | badge label |
| `data-tip-position` | `bottom-right`, `bottom-left`, `top-right`, `top-left` | `bottom-right` | which corner the badge sits in |
| `data-tip-accent` | any CSS colour | `#a4c639` | dot and focus-ring colour |
| `data-tip-auto` | `false` | on | `"false"` skips the badge so your own UI can drive the widget |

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
TipEmbed.config; // resolved settings, defaults included
```

`window.TipModal` is the modal runtime once it has been loaded; `TipEmbed` is the stable surface to call.

## Loading it dynamically

```js
var s = document.createElement("script");
s.src = "https://tip.jao.life/tip.embed.js";
document.head.appendChild(s);
```

No attributes needed; add `s.dataset.tipLabel = "Support"` (or any override above) only when you want one.

## Payment methods

Held in `tip.embed.js` as the single source of truth.

| Method | Handle |
| --- | --- |
| PayPal | `john0ogletree` — <https://paypal.me/john0ogletree> |
| Cash App | `$john0ogletree` |
| Venmo | `@John0ogletree` |
| Chime | `$John0ogletree` |
| Bitcoin | on-chain address in `tip.embed.js` |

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
| `tip.embed.js` | everything: payment methods, modal UI, amount handling, badge and JS API |
| `index.html` | transparent iframe target |

## Notes

- The badge mounts as soon as the file loads; there is nothing to switch on.
- Assets are cached by GitHub Pages; add `?v=` to the tag URL when you need a hard refresh after a change.
- The badge and modal are rendered in shadow roots, so host-page CSS does not leak in either direction.

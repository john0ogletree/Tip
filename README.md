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
| `data-tip-compact` | `true` | off | a 2rem accent dot at every width; the label appears on hover, focus, or a first tap on touch screens |
| `data-tip-auto` | `false` | on | `"false"` skips the badge so your own UI can drive the widget |

## Trigger from an existing button

Any of these selectors open the modal when clicked:

```html
<button type="button" data-tip-open>Tip</button>
```

`[data-tip-open]`, `#tip-modal-trigger`, `.tip-trigger` and `[data-tip-modal]` all work.

## In-flow badge on narrow screens

On phones the floating badge sits over the bottom of the page, which is fine on a short page and not fine when it lands on top of a text field or a card. Moving it into the flow fixes that, but a badge in the flow is only reachable if the page itself fits the screen — otherwise it sits below the fold.

Both at once is one layout change: make the page a viewport-filling column on narrow screens and let the main content absorb the leftover height. The badge then reserves its own space at the end of the column, and the page is exactly one screen tall, so the badge is on screen without covering anything.

```css
/* The badge sits under the content on phones instead of floating over it. */
@media (max-width: 600px) {
  body {
    min-height: 100vh;
    min-height: 100dvh;       /* browsers without dvh keep the vh line above */
    box-sizing: border-box;   /* so the padding counts inside the 100dvh */
    margin: 0 auto;
    padding: 1.5rem 1rem 1rem;
    display: flex;
    flex-direction: column;
  }

  /* whatever holds the page's main content absorbs the leftover height */
  .content {
    flex: 1 1 auto;
    min-height: 0;
  }

  /* its children fill what is left; see the specificity note below */
  .content textarea { height: 100%; }

  /* the badge host ships with position:fixed and takes up no space in the flow;
     a plain document rule beats the shadow root's :host rule, so this is enough */
  body > [data-tip-badge] {
    position: static;
    display: flex;            /* :host{all:initial} leaves display:inline */
    justify-content: center;  /* the badge inside shrink-wraps otherwise */
    margin-top: 1rem;
  }
}
```

Anything that should keep a minimum size needs its floor stated where the height is decided, so a short viewport scrolls a little instead of squeezing it away:

```css
/* if the content is a grid of two boxes, give the rows the floor */
.content { grid-template-rows: repeat(2, minmax(120px, 1fr)); }
```

### Two things that cost time the first time

**The badge host is fixed from inside its shadow root.** The host's own stylesheet is `:host{all:initial;position:fixed;...}`. A rule in the host page still wins over `:host`, so `body > [data-tip-badge]{position:static}` is enough — no `!important`, no patching the script. `all:initial` also leaves the host at `display:inline`, which is why the `display:flex` above is needed: without it the host shrink-wraps and the badge sits at the left edge. Nothing else needs resetting; `data-tip-position` still applies on wide screens.

**A media query does not beat a later rule just because it is a media query.** Cascade order is specificity first, source order second. This does nothing:

```css
@media (max-width: 600px) {
  textarea { height: 100%; }   /* loses */
}
textarea { height: 220px; }     /* wins: same specificity, later in the file */
```

Either give the override more specificity (`.content textarea`, as above) or move it after the base rule. The symptom is distinctive and easy to misdiagnose: the badge is below the fold by a few pixels and the boxes are still their desktop height, so the page overflows even though the media query looks right.

### Checking it

```js
getComputedStyle(document.querySelector("[data-tip-badge]")).position; // "static"
document.documentElement.scrollHeight <= window.innerHeight;           // no scroll needed
```

Measure at 320px and 390px wide, and once at a short height (~570px) where the floors kick in: the badge should be fully in the viewport, with zero overlap against the content boxes at every scroll position.

Pages that cannot fill the viewport (long articles, editors, feeds) should keep the floating badge: the recipe assumes the page is short enough for its content to shrink.

## Dialog layout

The dialog is a sheet with three parts:

- a fixed header: the accent mark, the title "Send a tip", a subtitle for the current step, the Light/Dark button and the Close button;
- a scrolling body with two steps. The form step holds the amount (four presets and the custom field in one block, with a large amount readout) and the payment method tiles beside the selected handle and its Copy button. The handoff step shows "Send $15 via PayPal", the handle or BIP21 URI with its Copy button, and a note about where Open goes;
- a sticky footer that always shows the live summary ("Send $15 with PayPal") and the main button: Continue on the form step, Back and Open on the handoff step.

The dialog follows the site accent: lime in the dark theme, deep green in the light theme.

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

## The page at tip.jao.life

`https://tip.jao.life/` is a real standalone page, not only a dialog target. It has a title, description and share card (`https://media.jao.life/tip/og.png`), a short lead, the three how-to steps (pick an amount, choose an app, copy the handle or open the app in a new tab; Bitcoin has a URI and a wallet button), and a **Send a tip** button that opens the same dialog in place. The dialog does not open on load: the visitor reads the page first, then taps the button.

- The page uses the shared stylesheet and `https://js.jao.life/site.js?v=1` from the `js` repo. The script adds the Auto, Light and Dark theme switch to the footer; the choice is saved in this browser only, under `jao-theme` in local storage, and is never sent anywhere.
- The page shows the work in progress notice under the lead and in the footer.
- The footer has the **About this site** note, an **Updated** date, a **Share this page** button (the system share sheet where there is one, otherwise it copies the link) and links to jao.life, the Updates page and the privacy policy.
- The widget is loaded with `data-tip-auto="false"`, so there is no floating badge on the page; the page's own `data-tip-open` button opens the dialog. Escape, the Close button and a click on the backdrop close it again.
- `404.html` is the shared not-found page.
- The page sets a content security policy that allows the shared stylesheet from `css.jao.life` and `site.js` from `js.jao.life`, the favicon and share card from `media.jao.life`, and `tip.embed.js` from the site itself.

## Files

| File | Purpose |
| --- | --- |
| `tip.embed.js` | everything: payment methods, modal UI, amount handling, badge and JS API |
| `index.html` | the standalone page at tip.jao.life with the how-to steps and the Send a tip button |
| `404.html` | the shared not-found page |
| `manifest.webmanifest` | adds the page to a phone home screen and opens it full screen |

The tab icon and app icons are in the `media` repo, served at `media.jao.life`, at `tip/`. The SVG tab icon follows the light or dark setting of the device; the app icons stay black on white. The share card is also in `media`, at `media.jao.life/tip/og.png`.

## Notes

- No build step, no npm and no server. `tip.embed.js` is plain browser JavaScript: put the script tag on a page and it runs. The other files are static too.
- The standalone page still works as a dialog target for an embed, but the script tag is the better integration: it gets the badge, theme handling and one file to load. A page that wants no badge can set `data-tip-auto="false"` and open the dialog from its own `[data-tip-open]` button, like tip.jao.life does.
- The badge mounts as soon as the file loads; there is nothing to switch on.
- Assets are cached by GitHub Pages; add `?v=` to the tag URL when you need a hard refresh after a change.
- The badge and modal are rendered in shadow roots, so host-page CSS does not leak in either direction.

# Tip

The payment widget for my sites, served at [john0ogletree.github.io/Tip](https://john0ogletree.github.io/Tip).

## In plain words

This is a small tip (payment) box for my sites.
One script tag adds a small **Tips** badge and a payment dialog to a page.
The payment details, amount choices, and the dialog all live in one file. Other sites do not need to copy them.

## Words used here

- **Widget:** a small tool that sits on a page. This widget adds the tip button and dialog.
- **Script tag:** a line of code that loads a script. A script is a set of instructions for the browser.
- **CSS:** the style language of web pages. A CSS colour is a colour value such as `red` or `#a4c639`.
- **Local storage (`localStorage`):** a small storage box inside the browser. It keeps data on this device only, not on a server.
- **Web manifest:** a small setup file. It gives a page a name, colours, and icons, and lets a visitor add the page to a phone home screen.
- **Tab icon:** the small picture in a browser tab. **Home-screen icons:** the pictures on a phone's main screen. **Share card:** the picture shown when a link is shared.
- **Content security policy:** a safety rule that limits which other sites a page may load files from.
- **Shadow root:** an isolated part of a page. The widget's styles stay inside it and do not leak out.
- **Script API:** a set of commands that another script can call.
- **GitHub Pages:** the service that keeps the page files online.

## Add it to a site

Put this tag on any page:

```html
<script src="https://john0ogletree.github.io/Tip/tip.embed.js" defer></script>
```

That is the whole setup. You need no extra settings, page code, or style sheet.
The tag adds the floating badge and opens the dialog that comes in the same file. Nothing else is loaded or set up.

## Optional settings

You do not need any of these. Use them only if you want something different.
Each one is an extra setting on the script tag.

| Setting | Values | Default | What it does |
| --- | --- | --- | --- |
| `data-tip-label` | any text | `Tips optional` | Changes the badge text. |
| `data-tip-position` | `bottom-right`, `bottom-left`, `top-right`, `top-left` | `bottom-right` | Picks the corner for the badge. |
| `data-tip-accent` | any CSS colour | `#a4c639` | Changes the dot and focus-ring colour. |
| `data-tip-compact` | `true` | off | Shows a small dot at every width. The label appears on hover, focus, or a first tap on a touch screen. |
| `data-tip-auto` | `false` | on | `"false"` skips the badge, so your own button can open the dialog. |

## Open it from your own button

To open the dialog from a button you already have, add one of these markers:

```html
<button type="button" data-tip-open>Tip</button>
```

These markers also work on your own buttons: `#tip-modal-trigger`, `.tip-trigger`, and `[data-tip-modal]`.

## Put the badge in the page on phones (optional)

On phones, a floating badge sits over the bottom of the page. That is fine on a short page. It is not fine when it covers a text field or a card.

To move the badge below the page content instead, make the page a column that fills the screen on narrow screens. Let the main content take the leftover height. The badge then gets its own space at the end of the column. The page stays one screen tall, so the badge is on screen without covering anything.

```css
/* The badge sits under the content on phones instead of floating over it. */
@media (max-width: 600px) {
  body {
    min-height: 100vh;
    min-height: 100dvh;       /* newer browsers use the visible screen height */
    box-sizing: border-box;   /* keep padding inside that height */
    margin: 0 auto;
    padding: 1.5rem 1rem 1rem;
    display: flex;
    flex-direction: column;
  }

  /* Replace .content with the part of the page that holds the main content. */
  .content {
    flex: 1 1 auto;
    min-height: 0;
  }

  /* Let the children fill what is left. */
  .content textarea { height: 100%; }

  /* The badge normally floats and takes no space in the page.
     A normal page rule wins over the widget's own rule, so this is enough. */
  body > [data-tip-badge] {
    position: static;
    display: flex;            /* the badge would otherwise shrink to inline */
    justify-content: center;  /* center the badge */
    margin-top: 1rem;
  }
}
```

If the content has boxes that need a minimum height, set that minimum where the height is decided. Then a short screen scrolls a little instead of squeezing the boxes away.

```css
/* If the content is a grid of two boxes, give the rows a minimum height. */
.content { grid-template-rows: repeat(2, minmax(120px, 1fr)); }
```

Two things to know:

- **The badge is fixed from inside an isolated part of the page.** The widget's own style says `:host{all:initial;position:fixed;...}`. A rule on your page still wins over `:host`, so `body > [data-tip-badge]{position:static}` is enough. You need no `!important` and no change to the script. `all:initial` also leaves the badge box as `display:inline`, so the `display:flex` above is needed. Without it, the badge sits at the left edge. Nothing else needs resetting. `data-tip-position` still applies on wide screens.
- **A rule for a small screen does not win just because it sits inside a media query.** A media query is a style rule for a certain screen size. The browser checks rule strength first, then order in the file. This next example does nothing:

```css
@media (max-width: 600px) {
  textarea { height: 100%; }   /* loses */
}
textarea { height: 220px; }     /* wins: same strength, later in the file */
```

Give the override more strength (`.content textarea`, as above), or move it after the base rule. If you get it wrong, the badge sits a little below the screen and the boxes keep their desktop height. The page then scrolls even though the media query looks right.

To check it:

```js
getComputedStyle(document.querySelector("[data-tip-badge]")).position; // "static"
document.documentElement.scrollHeight <= window.innerHeight;           // true
```

The first line should say `"static"`. The second should say `true`.
Test at 320 px and 390 px wide, and once at a short height, about 570 px, where the minimum heights take effect. The badge should be fully on screen, with no overlap over the content boxes at any scroll position.

Pages that cannot fill the screen, such as long articles, editors, and feeds, should keep the floating badge. This recipe assumes the page is short enough for its content to shrink.

## Dialog layout

The dialog is a sheet with three parts:

- A fixed header: the accent mark, the title **Send a tip**, a subtitle for the current step, the **Light / Dark** button, and the **Close** button.
- A scrolling body with two steps. The first step holds the amount (four preset amounts and the custom field in one block, with a large display of the amount) and the payment method buttons beside the selected handle and its **Copy** button. The next step shows **Send $15 via PayPal**, the handle or a Bitcoin payment link (called a BIP21 URI) with its **Copy** button, and a note about where **Open** goes.
- A sticky footer that always shows the live summary (**Send $15 with PayPal**) and the main button: **Continue** on the first step, and **Back** and **Open** on the next step.

The dialog follows the site accent: lime in the dark theme, deep green in the light theme.

## Commands for other scripts (script API)

```js
TipEmbed.open();
TipEmbed.close();
TipEmbed.toggle();
TipEmbed.mountBadge();
TipEmbed.unmountBadge();
TipEmbed.destroy();
TipEmbed.config; // resolved settings, defaults included
```

`window.TipModal` is the dialog code once it has been loaded. `TipEmbed` is the stable part to call.

## Load it from a script

```js
var s = document.createElement("script");
s.src = "https://john0ogletree.github.io/Tip/tip.embed.js";
document.head.appendChild(s);
```

No settings are needed. Add `s.dataset.tipLabel = "Support"` (or any optional setting above) only when you want one.

## Payment methods

These live in `tip.embed.js` as the one source of truth.

| Method | Handle |
| --- | --- |
| PayPal | `john0ogletree` — <https://paypal.me/john0ogletree> |
| Cash App | `$john0ogletree` |
| Venmo | `@John0ogletree` |
| Bitcoin | a Bitcoin address stored in `tip.embed.js` |

The preset amounts are $5, $15, $25, and $50. A custom amount can be from $1 to $10,000. Where the payment provider supports it, the chosen amount is carried into the payment link.

## The page at john0ogletree.github.io/Tip

`https://john0ogletree.github.io/Tip/` is a real standalone page, not only a dialog target.
It has a title, description, and share card (`https://john0ogletree.github.io/tip-og/og-v2.png`), a short lead, three how-to steps, and a **Send a tip** button that opens the same dialog in place.
The three steps are: pick an amount, choose an app, and copy the handle or open the app in a new tab. Bitcoin also has a payment link (called a URI) and a wallet button.
The dialog does not open when the page loads. The visitor reads the page first, then presses the button.

- The page uses the shared style sheet and `https://john0ogletree.github.io/js/site.js?v=1` from the `js` repo. The script adds the **Auto / Light / Dark** theme switch to the footer. The choice is saved in this browser only, in local storage under `jao-theme`, and is never sent anywhere.
- The page loads the shared search box script from `john0ogletree.github.io/search/search.embed.js`. The box highlights matching words on the page and keeps nothing.
- The page shows the work-in-progress notice under the lead and in the footer.
- The footer has the **About this site** note, an **Updated** date, a **Share this page** button (the system share sheet where there is one, otherwise it copies the link), and links to john0ogletree.github.io/Link-in-bio, Updates, and the privacy policy.
- The widget is loaded with `data-tip-auto="false"`, so there is no floating badge on the page. The page's own `data-tip-open` button opens the dialog. Escape, the Close button, and a click on the backdrop close it again.
- `404.html` is the shared not-found page.
- The page has a content security policy. It allows the shared style sheet from `john0ogletree.github.io/css`, `site.js` from `john0ogletree.github.io/js`, the tab icon from `john0ogletree.github.io/icon` and the share card from `john0ogletree.github.io/tip-og`, and `tip.embed.js` and `search.embed.js` from the site itself.

## Files

| File | Purpose |
| --- | --- |
| `tip.embed.js` | Everything: payment methods, dialog look and behaviour, amount handling, badge, and script API. |
| `index.html` | The standalone page at john0ogletree.github.io/Tip, with the how-to steps and the Send a tip button. |
| `404.html` | The shared not-found page. |
| `manifest.webmanifest` | The web manifest. It lets a visitor add the page to a phone home screen and open it full screen. |

The tab icon and home-screen icons are in the `icon` repo at `john0ogletree.github.io/icon/tip/`. The tab icon follows the light or dark setting of the device. The home-screen icons stay black on white. The share card is in the `tip-og` repo at `john0ogletree.github.io/tip-og/og-v2.png`.

## Notes

- There is no build step, no ready-made code packages, and no server. `tip.embed.js` is plain browser JavaScript. Put the script tag on a page and it runs. The other files are plain too.
- The standalone page still works as a dialog target for an embed. The script tag is the better way to add it: it gives you the badge, theme handling, and one file to load. A page that wants no badge can set `data-tip-auto="false"` and open the dialog from its own `[data-tip-open]` button, as john0ogletree.github.io/Tip does.
- The badge appears as soon as the file loads. There is nothing to switch on.
- GitHub Pages keeps a saved copy of files in the browser for a short time. Add `?v=` to the tag address when you need the browser to load the new file after a change.
- The badge and dialog are drawn in shadow roots. A shadow root is an isolated part of the page, so the page's styles do not leak in, and the dialog's styles do not leak out.

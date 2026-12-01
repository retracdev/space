# retrac.space
A little space for all the cool things I've built.

The homepage (`index.html`, with `home.css`, `home.js`, `license.js` and
`popup.js`) is a light grid of image cards. The V1 random shader shows at the
top and fades into a white page, and the logo has the V1 pixel wave on hover.
The footer's MIT License link opens a popup.

Digital Tug of War is a coming-soon tile. `soon.js` counts its corner badge
down to the tile's `data-unlock` time, and clicking it opens a popup with a
bigger countdown.

The old homepages are archived under `legacy/`: the original card page at
`/legacy/v1/` and the three.js solar system (V2) at `/legacy/v2/`. Nothing
links to them. `/home-v2/` and `/home-v3/` now forward to `/`.

V2 has been sunset. Visitors who opted into it with the old “Try out the new
look” switch still have a `retrac_new_look=1` cookie. `sunset.js` covers the
homepage with a black starfield for them and opens a note explaining the
change. Closing it clears the cookie, and the starfield pixelates away to
reveal the page. With reduced motion, the page shows at once.

The homepage updates itself in place, using the same mechanism as Simple
Soundboard. `version.yml` holds the published version. Every 30 seconds an open
tab (`live-update.js`) reads it, and when it's newer it downloads the new page,
then swaps it in without reloading. During the swap it shows the favicon on
black with a progress bar. Normal page loads show no loading screen. The
footer's Check for Updates button (`updates.js`) runs the same swap on demand,
and `toasts.js` says when it's done. To publish an update, raise the version in
`version.yml`. The "Sync version" workflow copies it into the
`<meta name="retrac-version">` tag, or run `bun scripts/set-version.cjs 3.2` to
set both yourself. Page scripts must not declare top-level `let`, `const` or
`class`, since an update runs them again in the same page.

Run the non-browser checks with `node --test tests/*.test.cjs`.

> [!IMPORTANT]
> **Source Available — MIT Licensed**
>
> This repository contains the source code for [retrac.space](https://retrac.space), my personal website.
>
> You're welcome to explore, [fork](https://github.com/retracdev/space/fork), modify, and use the code for your own projects, including commercial ones, as long as you retain the required copyright and license notices. Visible credit is appreciated, but not required.
>
> This repository is not accepting public contributions. Only authorized collaborators can make changes to the original project.
>
> For full terms and permissions, see the [MIT License](./LICENSE).

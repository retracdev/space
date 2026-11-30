# retrac.space
A little space for all the cool things I've built.

The experimental homepage lives at `/home-v2/` (static entry point:
`home-v2/index.html`). It is a three.js solar system: the sun is the bio and
each project is a planet. Drag to look around, click a planet to fly to it,
and click it again (or use the panel link) to visit the project. The planet
list at the bottom does the same from the keyboard. Without WebGL, the page
shows the bio and plain project links instead. Click a title letter to drop
the letters, or enter the Konami code (↑ ↑ ↓ ↓ ← → ← → B A) for warp speed.
With reduced motion (system setting or `?reduce_motion=true`), orbits stand
still, camera moves are instant and previews stay paused. There is no motion
toggle.

A third, in-progress homepage lives at `/home-v3/` (`home-v3/index.html`). It
is a light grid of image cards, and the logo has the V1 pixel wave on hover. The V1 random shader shows at the top and fades
into a white page. It is not linked from anywhere yet. Its “Try out the new
look” switch still goes to `/home-v2/`.

Run the non-browser checks with `node --test tests/*.test.cjs`.

Use “Try out the new look” before the account controls to switch homepages.
Opting in stores a host-only `retrac_new_look=1` cookie for one year and sends
visits to `/` to `/home-v2/`. Turn the same toggle off on V2 to clear the
cookie and return to `/`. Switching preserves the query string and fragment.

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

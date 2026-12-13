# alienation

Bilingual static notebook and interactive tech blog for **alienation** (Chu Kochen Honors College, Zhejiang University — AI-Native, AI4Sci & AutoResearch).

GitHub Pages publishes [the live site](https://zx070326-hash.github.io/alienation/) directly from the root of `main`. Edit the static files here. No build step or separate preview directory is needed. Review and approve changes before pushing or merging to `main`.

## Preview locally

From the repository root:

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

- Chinese notebook: http://127.0.0.1:4173/
- English notebook: http://127.0.0.1:4173/en-index.html
- Dashboard: http://127.0.0.1:4173/dashboard/

Open the dashboard over `http://localhost` or `https`. A `file://` URL cannot run the passphrase check.

The placeholder passphrase is `change-me`.

## Edit the public notebook

The root opens the Chinese edition. The old `zh-index.html` URL forwards to `index.html` and preserves anchors. Edit both language versions of each page directly in HTML. The dashboard has its own data.

- `index.html` and `en-index.html`
- `zh-metamaterials.html` and `en-metamaterials.html`
- `zh-optical-isolation.html` and `en-optical-isolation.html`
- `zh-dmgc.html` and `en-dmgc.html`
- `zh-etalon.html` and `en-etalon.html`
- `zh-projects.html` and `en-projects.html`
- `zh-reports.html` and `en-reports.html`
- `zh-ideas.html` and `en-ideas.html`
- `zh-playground.html` and `en-playground.html`
- `zh-about.html` and `en-about.html`

Breakwater Script is a custom Latin display face. Large signatures and English section names use Light (300). English navigation, card titles throughout the English edition, header and footer signatures, home section labels and the paused sea caption use Regular (400) to keep the fine strokes visible at smaller sizes. The two local WOFF2 files are in `assets-fonts/`. Apply `.signature` to the lowercase name to enable the hand-drawn OpenType alternate `ss01`. Keep the letters together with normal tracking and color the period separately. The Source Serif 4 license in `assets-fonts/OFL.txt` applies to the two Source Serif files.

The home pages use `coast.css` for layout, `coast.js` for navigation and the interference demo, and `tide.js` for the animated cover. The WebGL shader draws the wash from a moving wave profile and seeded noise, without external images. The same wave profile drives the Canvas 2D fallback. `sailboat.js` draws the sails and hull, clips the keel to the waterline, and reflects the rig in broken ripples. The near waves scale with the hull length across screen sizes. `sea-motion.js` handles steering, wake particles and ripple fronts for both renderers. Tap the sea to steer horizontally or tap the boat to reverse. With the turn button focused, use Left and Right to steer or Enter to reverse. The motion toggle pauses all three layers together. The home and project pages share decorative drawings from `illustrations.js`.

`shore.js` sets up the smaller seascape in each heading marked with `data-coast`. The value selects a sky drawing and initial wave phase. Use the same value for both translations and their chapters. Chapters keep a slower wash behind the title and omit the boat. The footer route in `assets-app.js` uses the header links and their current section.

`motion.js` shares the sea pause preference between the cover and inner pages. The optics simulation has its own preference. Both respect reduced motion and stop offscreen. Playground loads the original Three.js seascape when the visitor opens the dialog.

For manual updates, follow [the editorial guide](BLOG.md). Run `python3 tools/blog.py queue` to see pending topics and `python3 tools/blog.py check` before preview. The queue lives in `watched-repos.json`. Keep private source mappings in the Git common directory. No scheduler is required.

Shared styles live in `assets-style.css`. Body copy uses the system font stack. Chinese navigation, card titles and short section names use [Long Cang](https://github.com/google/fonts/tree/main/ofl/longcang). Longer headings pair [Noto Serif SC Medium](https://github.com/google/fonts/tree/main/ofl/notoserifsc) with Source Serif 4. The Chinese WOFF2 files are local subsets of the characters used in headings and controls. The corresponding SIL Open Font License files are in `assets-fonts/`. When adding new titles, extend the relevant subset for new characters or they will use the local fallback fonts.

The blog uses plates from `sketches.svg` and reading styles from `stories.css`. Native radio buttons and matching labels let readers compare scenarios with a keyboard or touch. The optical article preserves both continuous experiments. Keep model assumptions next to their figures and link to source material where relevant.

`awm-site` is a fork of `Ephemeral6/awm-site`. Its public commits are from the upstream author, so it is not listed as a personal project.

## Edit the dashboard

- `dashboard/data.json` holds the “now” note, projects, and milestones. Array order is the display order. Leave `verified` as `false` on anything that is still a placeholder.
- `dashboard/config.js` holds `passphrase`. Replace `change-me`.
- After changing the passphrase, press Lock once, or clear the `alienation-dashboard` key in localStorage. The old unlock is a hash of the previous string.

The footer link labeled 个人 / Me is the only public pointer. It is not in the header navigation.

## The dashboard is not private

GitHub Free Pages is public. Anyone can open `/dashboard/`, read `dashboard/config.js`, and download `dashboard/data.json`. The passphrase only hides the layout on a browser that has not unlocked it.

`robots.txt` in this repo is served at `/alienation/robots.txt`. Crawlers read `https://zx070326-hash.github.io/robots.txt`, which this repository does not control. The dashboard page also sends `noindex, nofollow`. That is a request to crawlers, not access control.

Do not put secrets, unpublished manuscripts, or private repository names in `data.json`. A real private notebook needs a private host later.

# hparpia.com

Hussein Parpia's landing page. Plain HTML and CSS: no build step.

Run it with `python3 -m http.server` and open http://localhost:8000.

- `index.html`, `404.html`, `styles.css`: the site.
- `scroll.js`: turns on the scroll motion, which is written in `styles.css` and run by the browser. Without it, or with reduced motion, the page is static.
- `images/`: app icons, and screenshots of each app with made-up sample data (390 x 844 at 2x, light and dark).
- `images/opening/`: the objects in the opening. `bar-roll` and the `wheel` files are strips of frames that step as the page scrolls.
- `share.png`: the link preview image.
- `favicon.svg`, `favicon.ico`: the HP icon for browser tabs, drawn on a 16 pixel grid with a shorter fade so it stays sharp. The title bar and `apple-touch-icon.png` use the full fade.

When https://pr.hparpia.com works, link Benchmate in the two places marked in `index.html`.

# Harmony is Two Sweet

The 5x7 invitation and RSVP website for Harmony's second birthday.

- `docs/`: the website, served by GitHub Pages at https://harmony.victoria-lewis.us
- `card/harmony-card-print.pdf`: front and back for a print shop, 5.25 x 7.25 in with 1/8 in bleed on every side
- `card/harmony-card-front.png`, `card/harmony-card-back.png`: trimmed 5x7 sides at 600 dpi, for photo-card sites
- `art/`: source for the truck, the stripes, the 50 ice creams, and the bear and animals (drawn as separate body parts)
- `docs/rig.js` moves and draws the characters, `docs/scene.js` directs the show
- `rsvp/Code.gs`: saves RSVPs to a Google Sheet

## Turn on RSVPs

1. Create a blank Google Sheet, then open **Extensions > Apps Script**.
2. Replace everything in the editor with `rsvp/Code.gs` and save.
3. Choose **Deploy > New deployment > Web app**. Set **Execute as** to **Me** and **Who has access** to **Anyone**. Deploy, and approve access to the sheet.
4. Copy the web app URL (it ends in `/exec`) into `RSVP_URL` at the top of `docs/rsvp.js`, then commit and push.

RSVPs show up as rows in the sheet. If someone answers twice, use the later row.

## Point the domain at the site

1. At the DNS host for `victoria-lewis.us`, add a `CNAME` record with host `harmony` and value `abcdmku.github.io`.
2. Once it resolves, set `harmony.victoria-lewis.us` as the custom domain in the repo's Pages settings, then turn on **Enforce HTTPS**.

## Rebuild

`npm install`, then `npm run art` (needs Python with numpy and opencv-python) and `npm run card`. Both use Chrome. Set `CHROME` if it isn't in the default Windows location.

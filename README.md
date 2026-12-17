# AIOS website

This repository contains the AIOS landing page and its pilot inquiry function.

## Vercel import

Import the private GitHub repository with **Other** as the framework and the repository root as the project directory. Use Node.js 24. The included `vercel.json` sets `npm run build` and the `public` output directory. Vercel serves the function at `/api/contact` and rewrites `/contact` to it. Importing a private repository does not automatically restrict access to its deployment. Review deployment protection before publishing.

## Pilot inquiries

The fixed recipient is `aios.gruop@gmail.com`. To enable automatic email, configure both server variables for the intended Vercel environment before building.

- `RESEND_API_KEY` needs permission to send email through Resend.
- `AIOS_MAIL_FROM` must be a plain sender address on a domain verified in Resend.

Use Vercel’s environment variable settings. Keep values out of Git and client scripts. Redeploy after changing configuration. Leave both variables unset for draft-only previews.

The browser checks the delivery mode with GET. Without configuration it prepares a local draft that the visitor must send. With configuration, POST validates the address and message before asking Resend to send plain text. The visitor’s address is used for Reply-To. The function never writes submissions to disk or logs message bodies. There is no local archive. Provider acceptance does not guarantee delivery. Check Resend for final status. Failures offer a manual draft without resending automatically.

The per-instance burst guard is local to a running function. For a public launch, configure shared rate limits for both contact paths in Vercel Firewall.

## Local development

Use Node.js 24 and run the following from the repository root.

```sh
npm ci
npm run build
npm test
npm start
```

Open http://127.0.0.1:3000 or change `PORT` if needed. Tests mock the email service. Local development uses the same contact function as Vercel.

## Editing

Browser files live in `public/`. Source and rebuild instructions use the repository root.

- The copy and AIOS wordmark are in `index.html`. The title is a custom SVG. The phoenix in `mark.svg` was drawn from the supplied screenshot. The emblem assembles from 4,900 points on load and on hover. The same silhouette defines the larger 3D flock in the FAQ.
- `field.js` draws the opening wave and the FAQ phoenix in WebGL. Move the cursor to bend the particles or click to impart momentum.
- `studies.js` draws illustrative workload paths over six orthographic hardware renders. Each path uses the matching Blender camera. The paused and WebGL fallback views use a still frame. To rebuild the models, run `blender -b -t 2 -P src/studies.py -- 0 1 2 3 4 5` with Blender 4.3, then encode the numbered PNGs from `src/` as transparent WebPs in `public/studies/` at quality 92. Drag the model in the Platform section or use the arrows to change resources.
- `site.js` handles navigation, generates the technical drawing, and runs the simulated CPU allocation and latency chart. The Safety example uses illustrative data and restores the previous allocation when latency exceeds 50 ms. The separate Benchmarks section in `index.html` reports two controlled single-host tests supplied by the project owner. See the methodology disclosure for limitations.
- Reduced motion disables navigation effects and starts the particle animation paused. The WebP images provide still views on devices without WebGL.
- AIOS Display is the custom chapter typeface. It contains A–Z, a space, a period and a question mark. The browser uses `fonts/display.woff`. The editable outlines and TTF are in `src/`. To rebuild the font, run `python3 src/lettering.py` with fontTools installed, then copy `src/AIOSDisplay.woff` to `public/fonts/display.woff`. Inter, Space Grotesk and IBM Plex are bundled locally with their licenses.

## Hardware scene

The build compiles `src/machine.js` to `public/machine.js`. Run `npm run build` again after editing the hardware geometry, camera path or shaders. The Three.js license is included in `src/`.

Scrolling advances the camera through the same 3D environment across the six sections. The hardware is a visual interpretation of the infrastructure and does not depict a particular server model. On software renderers the site draws a simpler model during movement and returns to full detail when idle. Without WebGL it uses the bundled still image of the interior. The motion button controls ambient movement, and visitors can always scroll manually.

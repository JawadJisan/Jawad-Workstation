# 6. The portrait is a 3D figure drawn with plain WebGL 2

Date: 2026-12-24 · Status: accepted

## Decision

- The portrait on the home page is a figure of about 90,000 small cells that turns in 3D. It is the only 3D on the site. The nerve cells behind the pages stay Canvas 2D.
- It uses WebGL 2 directly, without Three.js or another library.
- Every look is a real photo. A script on Jawad's computer straightens, cuts out and recolors it, and makes a relief from 478 measured points of the face.
- The photos are never merged, and no expression or head turn is made to look like a photo. Only the figure made of cells turns, and it is visibly a drawing.

## Why

Jawad asked for a figure that turns its head and eyes with the cursor and changes between looks. Canvas 2D can't move that many cells 60 times a second. Three.js would use up most of the 150 KB of JavaScript the home page may have, for one object with two small shaders.

## Consequences

- The head turns up to 28°. The photos only show the front, so there is nothing to see beyond that. A head that turns all the way needs 40 or more photos from all sides.
- A new look needs a photo, one line in `scripts/portrait-photo.py` and one entry in `content/portrait.ts`.
- Without WebGL 2, without JavaScript and with reduced motion, visitors see the photos. The buttons for the looks work with reduced motion too.
- The original photos never belong in the repository.

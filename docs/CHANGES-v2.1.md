# RailSaarthi v2.1 - what changed

## Printing (all devices)
* New `js/print/print-core.js`: fixed A4 + `@page margin:0`, measures the sheet on the real device
  (fonts, width) and shrinks it only if it would not fit, caps page height so no extra page appears.
* TA Journal = exactly 2 landscape pages, TA Report / Night Patrolling / Keyman = exactly 1 page,
  Attendance forced to A4 (was "device default paper").
* `js/print/print-hooks.js`: same layout when printing via browser menu / Ctrl+P.
* TA print no longer asks for manual paper settings on Chrome/Edge/Firefox/Android (they follow @page);
  iPhone/Safari still shows the reminder.
* Tested in Chromium: 1366x768, 1920x1080, tablet 820x1180, phone 390x844, A4 + Letter, wide-font stress.

## Speed
* images: bg/train0/homecard PNG 5.4 MB -> WebP ~250 KB (same file names, .webp)
* Google Fonts: CSS @import (chained, render-blocking) -> preconnect + <link>
* cache headers for images / css / js in vercel.json, lazy-load + priority hints on images

## Folders
* `images/` all pictures (logo moved here; old logo URL kept alive by a vercel.json rewrite)
* `docs/` documentation + `docs/reference/` old prototype pages (not deployed: listed in .vercelignore)
* Removed from the package: .venv, node_modules, .git, .vercel, .env.local (secrets - keep your own copy;
  `.env.example` lists the variable names). Run `npm install` after unzipping if needed.

## Paper lock
* TA Journal: locked to ISO A4 Landscape.
* Everything else (TA Report, Night Patrolling, Keyman, Attendance): locked to ISO A4 Portrait.

## Back button (system / browser)
* New `js/core/history-nav.js`: every screen change is a history entry, so Back goes to the previous
  app screen (Dashboard -> Night Patrolling -> Preview: Back = form, Back = dashboard) instead of
  leaving to Google. Forward also works. Back from the dashboard leaves the app as normal.

/* ==========================================================================
   RAILSAATHI - PRINT CORE (device independent printing)
   js/print/print-core.js

   Goal: the printed / saved PDF must look the same on Android, tablet,
   laptop and desktop, whatever the screen width, fonts or paper defaults.

   How it works
   1. Every print layout uses a FIXED paper size (A4) with @page margin 0.
      Margins are applied inside the sheet, so the browser's own margin /
      header / footer settings can never push content onto an extra page.
   2. Before printing, the sheet is measured at its real print width (using
      the real fonts of this device) and shrunk ONLY if it would not fit.
   3. Page heights are capped just below the physical page height, so a
      sheet can never spill onto an additional page.
   ========================================================================== */
(function (win, doc) {
  'use strict';

  var MM = 96 / 25.4;                       // CSS px per millimetre
  var PRINT_STYLE_ID = 'dynamic-print-style';
  var MEASURE_STYLE_ID = 'rs-print-measure-style';
  var MEASURE_CLASS = 'rs-measure';

  function mm(value) { return value * MM; }

  function removeStyle(id) {
    var el = doc.getElementById(id);
    if (el) el.remove();
  }

  function setStyle(id, css) {
    removeStyle(id);
    var el = doc.createElement('style');
    el.id = id;
    el.textContent = css;
    doc.head.appendChild(el);
    return el;
  }

  /* Wait (max 1.5 s) for web fonts so measuring uses the final glyph metrics. */
  function fontsReady() {
    var wait = new Promise(function (resolve) { setTimeout(resolve, 1500); });
    var ready = (doc.fonts && doc.fonts.ready) ? doc.fonts.ready.catch(function () { }) : Promise.resolve();
    return Promise.race([ready, wait]);
  }

  /* Chromium (Chrome, Edge, Opera, Android Chrome) and Firefox honour @page size.
     iOS browsers (WebKit) do not - for those the user must pick A4 manually. */
  function honorsPageSize() {
    var ua = navigator.userAgent || '';
    if (/CriOS|FxiOS|EdgiOS/.test(ua)) return false;
    return Boolean(win.chrome) || /Firefox\//.test(ua) || /Edg\//.test(ua);
  }

  /*
   * Iteratively find the zoom that makes the sheet fit.
   *   start    - preferred zoom (design size), never exceeded
   *   min      - lowest zoom allowed
   *   limit    - max allowed visual height in px
   *   build    - function(prefix, zoom, measuring) -> CSS rules text
   *   measure  - function() -> visual height in px of the tallest page
   */
  function fitZoom(opts) {
    var zoom = opts.start;
    var htmlEl = doc.documentElement;
    htmlEl.classList.add(MEASURE_CLASS);
    try {
      for (var i = 0; i < 6; i++) {
        setStyle(MEASURE_STYLE_ID, opts.build('html.' + MEASURE_CLASS, zoom, true));
        var height = opts.measure();
        if (!height || height <= opts.limit) break;
        var next = Math.max(opts.min, zoom * (opts.limit / height) * 0.995);
        if (Math.abs(next - zoom) < 0.001) break;
        zoom = next;
        if (zoom <= opts.min) break;
      }
    } finally {
      removeStyle(MEASURE_STYLE_ID);
      htmlEl.classList.remove(MEASURE_CLASS);
    }
    return zoom;
  }

  /* Runs fn while the sheet is laid out exactly as it will be printed. */
  function withMeasureLayout(css, fn) {
    var htmlEl = doc.documentElement;
    htmlEl.classList.add(MEASURE_CLASS);
    setStyle(MEASURE_STYLE_ID, css);
    try { return fn(); }
    finally {
      removeStyle(MEASURE_STYLE_ID);
      htmlEl.classList.remove(MEASURE_CLASS);
    }
  }

  function clearDynamicPrintStyles() { removeStyle(PRINT_STYLE_ID); }

  function applyPrintStyle(pageRule, mediaRules) {
    setStyle(PRINT_STYLE_ID, pageRule + '\n@media print {\n' + mediaRules + '\n}');
  }

  /* Common reset rules: hide everything except the sheet being printed. */
  function baseRules(P, sectionId, keepSelector) {
    return [
      P + ', ' + P + ' body { margin: 0 !important; padding: 0 !important; width: auto !important; height: auto !important; min-height: 0 !important; max-height: none !important; overflow: visible !important; background: #fff !important; display: block !important; }',
      P + ' body > *:not(#' + sectionId + ') { display: none !important; }',
      P + ' #' + sectionId + ' { display: block !important; position: static !important; width: auto !important; height: auto !important; min-height: 0 !important; max-height: none !important; margin: 0 !important; padding: 0 !important; overflow: visible !important; background: #fff !important; box-shadow: none !important; border: 0 !important; }',
      P + ' #' + sectionId + ' > *:not(' + keepSelector + ') { display: none !important; }',
      P + ' .no-print, ' + P + ' .preview-toolbar, ' + P + ' .preview-actions, ' + P + ' .duty-preview-bottom-actions { display: none !important; }',
      P + ' * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }'
    ].join('\n');
  }

  win.RSPrint = {
    MM: MM,
    mm: mm,
    fontsReady: fontsReady,
    honorsPageSize: honorsPageSize,
    fitZoom: fitZoom,
    withMeasureLayout: withMeasureLayout,
    setStyle: setStyle,
    removeStyle: removeStyle,
    applyPrintStyle: applyPrintStyle,
    baseRules: baseRules,
    clearDynamicPrintStyles: clearDynamicPrintStyles,
    PRINT_STYLE_ID: PRINT_STYLE_ID
  };
})(window, document);

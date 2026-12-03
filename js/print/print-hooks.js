/* ==========================================================================
   RAILSAATHI - PRINT HOOKS
   js/print/print-hooks.js

   Safety net: if the user prints with the browser menu / Ctrl+P instead of
   the in-app Print button, the same device-independent layout is prepared.
   ========================================================================== */
(function (win, doc) {
  'use strict';

  function isShown(id) {
    var el = doc.getElementById(id);
    return Boolean(el) && win.getComputedStyle(el).display !== 'none';
  }

  win.addEventListener('beforeprint', function () {
    try {
      if (doc.getElementById(win.RSPrint.PRINT_STYLE_ID)) return;   // in-app button already prepared it
      if (isShown('preview-section') && typeof win.prepareDutyPrint === 'function') {
        win.prepareDutyPrint();
      } else if (isShown('ta-preview-section')) {
        var report = doc.getElementById('ta-report-content');
        var reportVisible = report && win.getComputedStyle(report).display !== 'none';
        if (reportVisible) win.prepareTaReportPrint();
        else win.prepareTaJournalPrint();
      } else if (isShown('attendance-preview-section')) {
        win.RSPrint.applyPrintStyle('@page { size: A4 landscape; margin: 10mm; }', '#att-pdf-content { width: 100% !important; max-width: none !important; }');
      }
    } catch (error) {
      console.warn('Print preparation skipped:', error);
    }
  });

  win.addEventListener('afterprint', function () {
    win.RSPrint.clearDynamicPrintStyles();
  });
})(window, document);

/* ==========================================================================
   RAILSAATHI - ATTENDANCE PRINT ENGINE
   js/print/attendance-print.js
   ========================================================================== */

    function printAtt(mode) {
      if (mode === 'today') { buildAttTable([currentAttData], 'today'); executeAttPrint('portrait'); }
      else { showTillNow(); }
    }

    async function executeAttPrint(orientation) {
      await window.RSPrint.fontsReady();
      clearDynamicPrintStyles();
      // Fixed A4 (not the device default paper) so Letter-default PCs print the same as phones.
      const size = 'A4 portrait';   // locked: everything except the TA Journal is A4 portrait
      window.RSPrint.applyPrintStyle(
        `@page { size: ${size}; margin: 10mm; }`,
        `#att-pdf-content { width: 100% !important; max-width: none !important; }`
      );
      window.print();
    }

window.printAtt = printAtt;
window.executeAttPrint = executeAttPrint;

/* ==========================================================================
   RAILSAATHI - NIGHT PATROLLING & KEYMAN PRINT ENGINE
   js/print/night-patrolling-print.js

   One A4 portrait page, identical on every device (see print-core.js).
   ========================================================================== */

    /* CSS for the duty sheet. P = selector prefix (measure vs. real print). */
    function buildDutyPrintRules(P, zoom) {
      const z = zoom || 1;
      const pad = '16mm 12mm 18mm';
      return window.RSPrint.baseRules(P, 'preview-section', '#pdf-content') + `
        ${P} #pdf-content {
          display: block !important;
          position: relative !important;
          box-sizing: border-box !important;
          width: 100% !important;
          max-width: 210mm !important;
          height: auto !important;
          min-height: 0 !important;
          max-height: none !important;
          margin: 0 auto !important;
          padding: ${pad} !important;
          border: 0 !important;
          border-radius: 0 !important;
          overflow: visible !important;
          box-shadow: none !important;
          zoom: ${z.toFixed(4)};
          --duty-title-font-size: 15pt;
          break-inside: avoid !important;
          page-break-inside: avoid !important;
          break-after: avoid !important;
          page-break-after: avoid !important;
        }
        ${P} #dynamic-pdf-table { width: 100% !important; border-collapse: collapse !important; table-layout: fixed !important; break-inside: avoid !important; page-break-inside: avoid !important; }
        ${P} #dynamic-pdf-table tr { break-inside: avoid !important; page-break-inside: avoid !important; }
        ${P} #dynamic-pdf-table th,
        ${P} #dynamic-pdf-table td { border: 2px solid #000 !important; text-align: center !important; vertical-align: middle !important; }
        ${P} #dynamic-pdf-table th { background: #ffff00 !important; padding: 6px 3px !important; font-size: 10pt !important; }
        ${P} #dynamic-pdf-table td { height: 55px !important; font-size: 10pt !important; padding: 8px 4px !important; }
        ${P} #pdf-content #dynamic-pdf-table .th-bit,
        ${P} #pdf-content #dynamic-pdf-table .th-range { font-size: 12pt !important; }
        ${P} #pdf-content #dynamic-pdf-table .td-bit,
        ${P} #pdf-content #dynamic-pdf-table .td-range { font-size: 10pt !important; }
        ${P} #pdf-content #dynamic-pdf-table thead th { font-size: 12pt !important; }
        ${P} #pdf-content #dynamic-pdf-table thead th:nth-child(3) { font-size: 14pt !important; }
        ${P} #pdf-content #dynamic-pdf-table tbody td:nth-child(3) { font-size: 12pt !important; }
        ${P} #dynamic-pdf-table .td-name-green { background: #90ee90 !important; font-weight: 700 !important; }
        ${P} #dynamic-pdf-table .td-name-yellow { background: #ffff00 !important; font-weight: 700 !important; }
        ${P} #pdf-content .patrol-title { font-size: 15pt !important; padding: 7px 4px !important; border: 2px solid #000 !important; }
        ${P} #pdf-content .duty-pdf-watermark {
          display: block !important;
          position: fixed !important;
          left: 0 !important;
          right: 0 !important;
          bottom: 5mm !important;
          transform: none !important;
          text-align: center !important;
          color: #9ca3af !important;
          font-size: 8pt !important;
          font-weight: 400 !important;
          zoom: ${(1 / z).toFixed(4)};
        }
      `;
    }

    /* Measure on this device, shrink only if needed, then install the print style. */
    function prepareDutyPrint() {
      const RP = window.RSPrint;
      const pageLimit = RP.mm(297) - 6;            // keep ~1.5 mm spare below A4 height
      const zoom = RP.fitZoom({
        start: 1,
        min: 0.55,
        limit: pageLimit,
        build: (P, z) => buildDutyPrintRules(P, z),
        measure: () => {
          const el = document.getElementById('pdf-content');
          return el ? el.getBoundingClientRect().height : 0;
        }
      });
      RP.applyPrintStyle('@page { size: A4 portrait; margin: 0; }', buildDutyPrintRules('html', zoom));
    }

    async function handlePrint() {
      try {
        // Get the date range safely
        const dateDisplay = document.getElementById('pdf-date-display');
        if (!dateDisplay) {
          console.error('pdf-date-display element not found');
          window.print();
          return;
        }

        const range = dateDisplay.innerText || '';
        const type = currentDutyType === 'keyman' ? 'keyman' : 'night';
        const dutyName = type === 'keyman' ? 'Keyman' : 'Night Patrolling';

        await window.RSPrint.fontsReady();
        clearDynamicPrintStyles();
        prepareDutyPrint();

        window.addEventListener('afterprint', async function archivePrintedPdf() {
          try {
            const blob = await window.createDutyPdfBlob();
            const safeDate = range.replace(/[^\d-]+/g, '-').replace(/^-|-$/g, '');
            const fileType = type === 'keyman' ? 'Keyman' : 'Night-Patrolling';
            await window.saveDutyPdfHistory?.({
              blob,
              filename: `${fileType}-Duty${safeDate ? `-${safeDate}` : ''}.pdf`,
              dutyName,
              dutyDate: range,
              action: 'Printed'
            });
          } catch (archiveError) {
            console.warn('Could not archive the printed PDF:', archiveError);
          }
        }, { once: true });
        window.print();
      } catch (error) {
        console.error("Error in handlePrint:", error);
        clearDynamicPrintStyles();
        window.print();
      }
    }

window.handlePrint = handlePrint;
window.prepareDutyPrint = prepareDutyPrint;

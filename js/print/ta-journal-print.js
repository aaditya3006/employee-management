/* ==========================================================================
   RAILSAATHI - TA JOURNAL & TA REPORT PRINT ENGINE (RULE R3 IMMUTABLE)
   js/print/ta-journal-print.js
   ========================================================================== */

    function printCurrentTaView() {
      if (currentTaViewMode === 'journal') printTaJournal();
      else printTaReport();
    }

    window.shareCurrentTaView = async function () {
      const source = document.getElementById('ta-preview-content') || document.getElementById('ta-journal-section');
      const text = source?.innerText?.trim() || 'RailSaarthi TA Journal';
      if (navigator.share) {
        try {
          await navigator.share({ title: 'RailSaarthi TA Journal', text });
          return;
        } catch (error) {
          if (error.name === 'AbortError') return;
        }
      }
      if (typeof showToast === 'function') {
        showToast('Direct sharing is not supported on this device. Use Print Journal to save the PDF.');
      }
    };



    function clearDynamicPrintStyles() {
      const existingStyle = document.getElementById('dynamic-print-style');
      if (existingStyle) existingStyle.remove();
    }



    function generateTaReport() {
      const keys = Object.keys(taPageEntries).sort();
      const entries = keys.map(k => taPageEntries[k]);
      const header = getTaHeaderData();

      const monRaw = document.getElementById("ta-month-sel").value; // e.g. "AUG." or "JAN."
      const yr = document.getElementById("ta-year-sel").value; // e.g. "2026"
      // Convert month name abbreviation to zero-padded numeric (e.g. "AUG." -> "08")
      const monthAbbrs = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
      const monIndex = monthAbbrs.findIndex(abbr => monRaw.toUpperCase().startsWith(abbr));
      const mon = monIndex >= 0 ? String(monIndex + 1).padStart(2, '0') : monRaw;
      const monthYear = (monthAbbrs[monIndex] || monRaw) + '/' + yr;

      const yearNum = parseInt(yr, 10);
      const monthNum = monIndex >= 0 ? (monIndex + 1) : parseInt(monRaw, 10);
      let daysInMonth = 30;
      if (!isNaN(yearNum) && !isNaN(monthNum) && monthNum >= 1 && monthNum <= 12) {
        daysInMonth = new Date(yearNum, monthNum, 0).getDate();
      }

      const dateMap = {};
      for (let d = 1; d <= daysInMonth; d++) {
        const dayStr = String(d).padStart(2, '0');
        const dateValue = `${yr}-${mon}-${dayStr}`;
        dateMap[dateValue] = {
          dateRaw: dateValue,
          dateFormatted: formatTaDate(dateValue),
          type: 'Blank',
          work: ''
        };
      }

      // Add journey entries
      entries.forEach((e) => {
        const [y, m] = e.dateRaw.split('-');
        if (y === yr && m === mon) {
          dateMap[e.dateRaw] = {
            dateRaw: e.dateRaw,
            dateFormatted: formatTaDate(e.dateRaw),
            type: 'Work',
            work: e.obj || ''
          };
        }
      });

      // Add rest dates
      const restDatesRaw = JSON.parse(document.getElementById('ta-rest-dates-json').value || '[]');
      restDatesRaw.forEach(d => {
        const [y, m] = d.split('-');
        if (y === yr && m === mon) {
          dateMap[d] = {
            dateRaw: d,
            dateFormatted: formatTaDate(d),
            type: 'Rest',
            work: 'Rest'
          };
        }
      });

      // Add leave dates
      const leaveDatesRaw = JSON.parse(document.getElementById('ta-leave-dates-json').value || '[]');
      leaveDatesRaw.forEach(d => {
        const [y, m] = d.split('-');
        if (y === yr && m === mon) {
          dateMap[d] = {
            dateRaw: d,
            dateFormatted: formatTaDate(d),
            type: 'Leave',
            work: 'Leave'
          };
        }
      });

      // Add CR entries
      const crDetailsRaw = JSON.parse(document.getElementById('ta-cr-details-json').value || '[]');
      crDetailsRaw.forEach(dateVal => {
        if (dateVal) {
          const [y, m, d] = dateVal.split('-');
          if (y === yr && m === mon) {
            const crDateFormatted = `${d}/${m}/${y}`;
            dateMap[dateVal] = {
              dateRaw: dateVal,
              dateFormatted: crDateFormatted,
              type: 'CR',
              work: 'CR'
            };
          }
        }
      });

      const allDateEntries = Object.keys(dateMap).sort().map(k => dateMap[k]);

      let reportRows = allDateEntries.map(function (e) {
        var dateCell = '<td class="ta-report-cell" style="border:none;padding:3px 10px 3px 15px;font-size:26pt;font-weight:bold;font-family:Arial,sans-serif;text-align:left;vertical-align:top;width:22%;white-space:nowrap;line-height:1.3;">' + e.dateFormatted + '</td>';
        var workCell = '<td class="ta-report-cell" style="border:none;padding:3px 0 3px 10px;font-size:26pt;font-weight:bold;font-family:Arial,sans-serif;text-align:left;vertical-align:top;line-height:1.3;">' + (e.work || '') + '</td>';
        return '<tr>' + dateCell + workCell + '</tr>';
      }).join('');

      var reportHTML = '<div id="ta-report-wrapper" style="background:white;width:100%;min-height:272mm;box-sizing:border-box;font-family:Arial,sans-serif;color:#000;border:1.5px solid #000;border-radius:0 !important;padding:10px 14px 14px 14px;">'
        + '<div class="ta-report-title" style="text-align:center;font-size:34pt;font-weight:bold;text-decoration:underline;letter-spacing:0.06em;margin-bottom:6px;color:#000;">T.A MOVEMENT (' + monthYear + ')</div>'
        + '<div class="ta-report-header-line" style="font-size:26pt;line-height:1.4;color:#000;"><b>Name</b> &nbsp;:&nbsp; ' + (header.name || '') + '</div>'
        + '<div class="ta-report-header-line" style="font-size:26pt;line-height:1.4;color:#000;"><b>Designation</b> &nbsp;:&nbsp; ' + (header.post || header.designation || '') + '</div>'
        + '<div class="ta-report-header-line" style="font-size:26pt;line-height:1.4;color:#000;"><b>Station</b> &nbsp;:&nbsp; ' + (header.reportUnit || '') + '</div>'
        + '<div class="ta-report-header-line" style="font-size:26pt;line-height:1.4;color:#000;"><b>PF Number</b> &nbsp;:&nbsp; ' + (header.pfNumber || '') + '</div>'
        + '<div class="ta-report-header-line" style="font-size:26pt;line-height:1.4;color:#000;margin-bottom:5px;"><b>Month</b> &nbsp;:&nbsp; ' + monthYear + '</div>'
        + '<div style="border-top:1.5px solid #000;width:100%;margin:3px 0 5px 0;"></div>'
        + '<table style="width:100%;border-collapse:collapse;border:none;line-height:1;"><tbody>' + reportRows + '</tbody></table>'
        + '</div>';
      document.getElementById('ta-report-content').innerHTML = reportHTML;
      setTimeout(fitReportToPage, 60);
    }

    function fitReportToPage(options) {
      var wrapper = document.getElementById('ta-report-wrapper');
      if (!wrapper) return;
      options = options || {};

      // Save original style properties
      var origMinHeight = wrapper.style.minHeight;
      var origWidth = wrapper.style.width;
      var origPosition = wrapper.style.position;
      var origBoxSizing = wrapper.style.boxSizing;

      // On screen: measure at A4 layout width. For printing: keep the real print width.
      wrapper.style.minHeight = '0';
      if (!options.keepWidth) wrapper.style.width = '794px';
      wrapper.style.position = 'relative';
      wrapper.style.boxSizing = 'border-box';

      var MAX_HEIGHT = options.maxHeight || 1020;
      var MIN_FONT = 9.0;
      var largestFont = 26.0;
      var smallestFont = MIN_FONT;
      var titleElements = wrapper.querySelectorAll('.ta-report-title');
      var headerElements = wrapper.querySelectorAll('.ta-report-header-line');
      var cellElements = wrapper.querySelectorAll('.ta-report-cell');
      var applyFontSize = function (fontSize) {
        var px = fontSize.toFixed(1) + 'pt';
        var titleSize = (fontSize + 8.0).toFixed(1) + 'pt';
        titleElements.forEach(function (el) { el.style.fontSize = titleSize; });
        headerElements.forEach(function (el) { el.style.fontSize = px; });
        cellElements.forEach(function (el) { el.style.fontSize = px; });
      };

      applyFontSize(largestFont);
      if (wrapper.scrollHeight > MAX_HEIGHT) {
        while (largestFont - smallestFont > 0.1) {
          var midpoint = (largestFont + smallestFont) / 2;
          applyFontSize(midpoint);
          if (wrapper.scrollHeight > MAX_HEIGHT) {
            largestFont = midpoint;
          } else {
            smallestFont = midpoint;
          }
        }
        applyFontSize(smallestFont);
      }

      // Restore original styles
      wrapper.style.minHeight = origMinHeight || '272mm';
      wrapper.style.width = origWidth;
      wrapper.style.position = origPosition;
      wrapper.style.boxSizing = origBoxSizing;
    }

    /* ---- TA JOURNAL: 2 x A4 landscape pages, exactly two sheets on every device ---- */
    function buildTaJournalPrintRules(P, zoom, measuring) {
      const z = zoom || 0.79;
      const RP = window.RSPrint;
      const SHEET_W = 289;                         // 297mm paper - 4mm side margins
      const PAGE_H = 207;                          // 210mm paper - ~3mm spare (no extra page)
      const TOP = 4;                               // top margin inside each sheet
      const blockHeight = measuring ? 'auto' : (PAGE_H / z).toFixed(3) + 'mm';
      const blockOverflow = measuring ? 'visible' : 'hidden';
      return RP.baseRules(P, 'ta-preview-section', '#ta-pdf-content') + `
        ${P} #ta-report-content { display: none !important; }
        ${P} #ta-pdf-content {
          display: block !important;
          position: static !important;
          box-sizing: border-box !important;
          width: ${SHEET_W}mm !important;
          max-width: none !important;
          margin: 0 0 0 4mm !important;
          padding: 0 !important;
          box-shadow: none !important;
          border-radius: 0 !important;
          overflow: visible !important;
          background: #fff !important;
        }
        ${P} #ta-pdf-content .ta-page-1,
        ${P} #ta-pdf-content .ta-page-2 {
          display: block !important;
          box-sizing: border-box !important;
          width: 100% !important;
          max-width: none !important;
          height: ${blockHeight} !important;
          max-height: none !important;
          margin: 0 !important;
          padding: ${(TOP / z).toFixed(3)}mm 0 0 !important;
          overflow: ${blockOverflow} !important;
          zoom: ${z.toFixed(4)};
          break-inside: avoid !important;
          page-break-inside: avoid !important;
        }
        ${P} #ta-pdf-content .ta-page-1 { page-break-after: always !important; break-after: page !important; }
        ${P} #ta-pdf-content .ta-page-2 { page-break-after: auto !important; break-after: auto !important; }
        ${P} #ta-pdf-content .ta-j-table td { height: 44px !important; }
        ${P} #ta-pdf-content .ta-j-table td.ta-obj-cell { height: 44px !important; padding: 0 !important; }
        ${P} #ta-pdf-content .ta-j-table .ta-obj-container { height: 44px !important; max-height: 44px !important; line-height: 1.15 !important; }
        ${P} #ta-pdf-content .ta-certificate { font-size: 10pt !important; line-height: 1.2 !important; margin-top: 2mm !important; }
      `;
    }

    function prepareTaJournalPrint() {
      const RP = window.RSPrint;
      const zoom = RP.fitZoom({
        start: 0.79,
        min: 0.45,
        limit: RP.mm(207) - 4,
        build: (P, z, measuring) => buildTaJournalPrintRules(P, z, measuring),
        measure: () => {
          let tallest = 0;
          document.querySelectorAll('#ta-pdf-content .ta-page-1, #ta-pdf-content .ta-page-2').forEach(el => {
            tallest = Math.max(tallest, el.getBoundingClientRect().height);
          });
          return tallest;
        }
      });
      RP.applyPrintStyle('@page { size: A4 landscape; margin: 0; }', buildTaJournalPrintRules('html', zoom, false));
    }

    async function printTaJournal() {
      // Browsers that honour @page (Chrome, Edge, Android Chrome, Firefox) pick A4 landscape on their own.
      // Only iOS/Safari needs the manual reminder.
      if (!window.RSPrint.honorsPageSize()) {
        const acknowledged = window.confirm(
          'TA Journal print settings\n\n' +
          'Please set the following in the print dialog:\n' +
          '- Paper size: ISO A4\n' +
          '- Orientation: Landscape\n\n' +
          'Then select your printer or "Save as PDF".\n\n' +
          'Continue to the print dialog?'
        );
        if (!acknowledged) return;
      }
      await window.RSPrint.fontsReady();
      clearDynamicPrintStyles();
      prepareTaJournalPrint();
      window.print();
    }

    /* ---- TA REPORT: 1 x A4 portrait page ---- */
    function buildTaReportPrintRules(P) {
      return window.RSPrint.baseRules(P, 'ta-preview-section', '#ta-report-content') + `
        ${P} #ta-pdf-content { display: none !important; }
        ${P} #ta-report-content {
          display: block !important;
          position: static !important;
          box-sizing: border-box !important;
          width: 194mm !important;
          max-width: none !important;
          margin: 8mm auto 0 !important;
          padding: 0 !important;
          box-shadow: none !important;
          border-radius: 0 !important;
          background: #fff !important;
          overflow: visible !important;
          break-inside: avoid !important;
          page-break-inside: avoid !important;
        }
        ${P} #ta-report-wrapper { width: 100% !important; border: 1.5px solid #000 !important; border-radius: 0 !important; }
      `;
    }

    function prepareTaReportPrint() {
      const RP = window.RSPrint;
      // Fit the report text at the real print width (194mm) inside the 281mm printable height.
      RP.withMeasureLayout(buildTaReportPrintRules('html.rs-measure'), function () {
        fitReportToPage({ keepWidth: true, maxHeight: RP.mm(279) });
      });
      RP.applyPrintStyle('@page { size: A4 portrait; margin: 0; }', buildTaReportPrintRules('html'));
    }

    async function printTaReport() {
      await window.RSPrint.fontsReady();
      clearDynamicPrintStyles();
      prepareTaReportPrint();
      window.print();
    }

    /* After printing, restore normal screen preview sizing of the report. */
    window.addEventListener('afterprint', function () {
      clearDynamicPrintStyles();
      if (document.getElementById('ta-report-wrapper')) {
        try { fitReportToPage(); } catch (e) { /* preview only */ }
      }
    });





window.printCurrentTaView = printCurrentTaView;
window.clearDynamicPrintStyles = clearDynamicPrintStyles;
window.generateTaReport = generateTaReport;
window.fitReportToPage = fitReportToPage;
window.printTaJournal = printTaJournal;
window.printTaReport = printTaReport;
window.prepareTaJournalPrint = prepareTaJournalPrint;
window.prepareTaReportPrint = prepareTaReportPrint;

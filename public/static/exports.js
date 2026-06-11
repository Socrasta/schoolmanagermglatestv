// EduMada - Modules d'export PDF / CSV / Impression / Import
(function() {
  'use strict';

  const Exports = {
    // === CSV ===
    toCSV(rows, columns) {
      const escape = (v) => {
        if (v === null || v === undefined) return '';
        const s = String(v);
        if (/[",;\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
        return s;
      };
      const header = columns.map(c => escape(c.label)).join(';');
      const body = rows.map(r => columns.map(c => escape(typeof c.value === 'function' ? c.value(r) : r[c.value])).join(';')).join('\n');
      return '\uFEFF' + header + '\n' + body;
    },
    exportCSV(filename, rows, columns) {
      const csv = this.toCSV(rows, columns);
      window.Utils.download(filename, csv, 'text/csv;charset=utf-8');
      window.Utils.toast('Export CSV terminé', 'success');
      // Journalisation
      try {
        if (window.Journal) {
          const entity = (filename.split('_')[0] || 'données').replace(/\.csv$/i, '');
          window.Journal.log('export', `Export CSV — ${entity} (${rows.length} ligne(s))`, { entity });
        }
      } catch (e) {}
    },
    importCSV(file, callback) {
      window.Utils.readFile(file, true).then(text => {
        const t = String(text).replace(/^\uFEFF/, '');
        const lines = t.split(/\r?\n/).filter(Boolean);
        const sep = lines[0].includes(';') ? ';' : ',';
        const headers = this.parseCSVLine(lines[0], sep);
        const rows = lines.slice(1).map(l => {
          const cells = this.parseCSVLine(l, sep);
          const obj = {};
          headers.forEach((h, i) => obj[h.trim()] = cells[i] || '');
          return obj;
        });
        callback(rows, headers);
      });
    },
    parseCSVLine(line, sep) {
      const out = [];
      let cur = '', inq = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"' && line[i+1] === '"') { cur += '"'; i++; }
        else if (ch === '"') { inq = !inq; }
        else if (ch === sep && !inq) { out.push(cur); cur = ''; }
        else cur += ch;
      }
      out.push(cur);
      return out;
    },

    // === PDF ===
    exportPDF(title, rows, columns, opts = {}) {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ orientation: opts.orientation || 'landscape', unit: 'mm', format: 'a4' });
      const accent = window.DB.settings.accentColor || '#1e40af';
      const rgb = window.Utils.hexToRgb(accent);

      // Header
      doc.setFillColor(rgb.r, rgb.g, rgb.b);
      doc.rect(0, 0, doc.internal.pageSize.getWidth(), 20, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(window.DB.data.meta.schoolName || 'EduMada', 14, 13);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(title, doc.internal.pageSize.getWidth() - 14, 13, { align: 'right' });

      // Title
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text(title, 14, 32);
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text('Généré le ' + new Date().toLocaleString('fr-FR'), 14, 38);

      const head = [columns.map(c => c.label)];
      const body = rows.map(r => columns.map(c => {
        const v = typeof c.value === 'function' ? c.value(r) : r[c.value];
        return v === null || v === undefined ? '' : String(v);
      }));

      doc.autoTable({
        head, body,
        startY: 44,
        theme: 'grid',
        headStyles: { fillColor: [rgb.r, rgb.g, rgb.b], textColor: 255, fontSize: 9, fontStyle: 'bold' },
        bodyStyles: { fontSize: 8, textColor: [15, 23, 42] },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        margin: { left: 14, right: 14 },
      });

      // Footer
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text(`Page ${i}/${pageCount} — EduMada`, doc.internal.pageSize.getWidth() / 2, doc.internal.pageSize.getHeight() - 6, { align: 'center' });
      }

      doc.save((opts.filename || title.replace(/\s+/g, '_')) + '.pdf');
      window.Utils.toast('Export PDF terminé', 'success');
      // Journalisation
      try {
        if (window.Journal) {
          window.Journal.log('export', `Export PDF — ${title} (${rows.length} ligne(s))`, { entity: title });
        }
      } catch (e) {}
    },

    // === Print ===
    print(title, rows, columns) {
      const w = window.open('', '_blank');
      const accent = window.DB.settings.accentColor || '#1e40af';
      const head = columns.map(c => `<th>${window.Utils.escapeHtml(c.label)}</th>`).join('');
      const body = rows.map(r => '<tr>' + columns.map(c => {
        const v = typeof c.value === 'function' ? c.value(r) : r[c.value];
        return `<td>${window.Utils.escapeHtml(v === null || v === undefined ? '' : String(v))}</td>`;
      }).join('') + '</tr>').join('');

      w.document.write(`
        <!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
        <style>
          body { font-family: Inter, sans-serif; padding: 20px; color: #0f172a; }
          h1 { color: ${accent}; margin: 0 0 4px; }
          .meta { color: #64748b; font-size: 12px; margin-bottom: 16px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { background: ${accent}; color: #fff; padding: 8px; text-align: left; }
          td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; }
          tr:nth-child(even) td { background: #f8fafc; }
        </style></head><body>
        <h1>${window.DB.data.meta.schoolName || 'EduMada'}</h1>
        <div class="meta">${title} — ${new Date().toLocaleString('fr-FR')}</div>
        <table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
        <script>window.onload=()=>setTimeout(()=>window.print(),300);<\/script>
        </body></html>
      `);
      w.document.close();
    },

    // === Import dialog (CSV ou JSON pour une collection) ===
    importDialog(collection, mapping, onDone) {
      const t = window.I18n.t.bind(window.I18n);
      const html = `
        <div class="p-6">
          <h3 class="text-lg font-bold mb-2"><i class="fa-solid fa-file-import text-orange-600 mr-2"></i>${t('import')}</h3>
          <p class="text-sm text-slate-600 mb-4">Sélectionnez un fichier CSV ou JSON.</p>
          <input type="file" id="imp-file" accept=".csv,.json,.txt" class="input" />
          <div class="mt-4 flex justify-end gap-2">
            <button class="btn btn-secondary" data-close>${t('cancel')}</button>
            <button id="imp-go" class="btn btn-primary"><i class="fa-solid fa-upload"></i>${t('import')}</button>
          </div>
        </div>
      `;
      const overlay = window.Utils.modal(html, { width: '28rem' });
      overlay.querySelector('#imp-go').addEventListener('click', async () => {
        const f = overlay.querySelector('#imp-file').files[0];
        if (!f) return window.Utils.toast('Sélectionnez un fichier', 'warning');
        try {
          // On désactive temporairement la journalisation "create" automatique
          // pour éviter un log par ligne ; un seul log 'import' groupé sera émis.
          const prevAdd = window.DB.add;
          let count = 0;
          const silentAdd = function(col, item) {
            // Bypass : utilise la méthode interne sans hook journal
            const id = 'rec_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
            const obj = Object.assign({ id, createdAt: Date.now() }, item);
            if (!Array.isArray(window.DB.data[col])) window.DB.data[col] = [];
            window.DB.data[col].push(obj);
            window.DB.save();
            return obj;
          };
          window.DB.add = silentAdd;

          if (f.name.toLowerCase().endsWith('.json')) {
            const text = await window.Utils.readFile(f);
            const data = JSON.parse(text);
            const items = Array.isArray(data) ? data : (data.data && Array.isArray(data.data[collection]) ? data.data[collection] : []);
            items.forEach(item => { window.DB.add(collection, mapping ? mapping(item) : item); count++; });
            window.DB.add = prevAdd;
            if (window.Journal) window.Journal.log('import', `Import JSON — ${collection} (${count} ligne(s))`, { entity: collection });
            window.Utils.toast(count + ' éléments importés', 'success');
            overlay.remove();
            onDone && onDone();
          } else {
            this.importCSV(f, (rows) => {
              rows.forEach(r => { window.DB.add(collection, mapping ? mapping(r) : r); count++; });
              window.DB.add = prevAdd;
              if (window.Journal) window.Journal.log('import', `Import CSV — ${collection} (${count} ligne(s))`, { entity: collection });
              window.Utils.toast(count + ' éléments importés', 'success');
              overlay.remove();
              onDone && onDone();
            });
          }
        } catch (e) {
          window.Utils.toast('Erreur : ' + e.message, 'error');
        }
      });
    }
  };

  window.Exports = Exports;
})();

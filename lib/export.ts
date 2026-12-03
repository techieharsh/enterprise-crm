/**
 * Client-side CSV and PDF export utilities for CRM records.
 * Generates RFC 4180 UTF-8 CSV (with Excel BOM) and genuine multi-page PDF 1.4 documents
 * without external network dependencies.
 */

export interface ExportColumn<T> {
  header: string;
  accessor: (row: T) => string | number | boolean | null | undefined;
  widthWeight?: number;
  align?: 'left' | 'right' | 'center';
}

export interface ExportOptions<T> {
  filename: string;
  title: string;
  subtitle?: string;
  columns: ExportColumn<T>[];
  rows: T[];
  orientation?: 'portrait' | 'landscape';
}

export function formatExportDate(date: string | Date | null | undefined): string {
  if (!date) return '-';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

export function formatExportCurrency(amount: number | null | undefined, currency = 'INR'): string {
  const val = Number(amount || 0);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(val);
  if (currency === 'USD' || currency === 'INR') {
    return `INR ${formatted}`;
  }
  return `${currency} ${formatted}`;
}

function triggerFileDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  setTimeout(() => {
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, 250);
}

function sanitizeFilename(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function datedFilename(base: string, ext: 'csv' | 'pdf'): string {
  const today = new Date().toISOString().slice(0, 10);
  return `${sanitizeFilename(base)}-${today}.${ext}`;
}

function normalizeCellValue(val: string | number | boolean | null | undefined): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  return String(val);
}

function escapeCSVCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Exports tabular records to an Excel-friendly UTF-8 CSV file.
 */
export function exportRecordsToCSV<T>({
  filename,
  columns,
  rows,
}: Pick<ExportOptions<T>, 'filename' | 'columns' | 'rows'>): void {
  const headerLine = columns.map((col) => escapeCSVCell(col.header)).join(',');
  const dataLines = rows.map((row) =>
    columns
      .map((col) => escapeCSVCell(normalizeCellValue(col.accessor(row))))
      .join(',')
  );

  const csvContent = '\uFEFF' + [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerFileDownload(blob, datedFilename(filename, 'csv'));
}

/* ============================================================================
   Zero-Dependency Multi-Page PDF 1.4 Table Report Generator
   ============================================================================ */

function toPdfAscii(input: string): string {
  return input
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, '--')
    .replace(/[\u2013\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '-')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pdfEscape(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Approximate Helvetica text width in points for clean cell wrapping and right-alignment.
 */
function estimateTextWidth(text: string, fontSize: number, bold = false): number {
  let units = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ('iIlj1!|.,:;\'" '.includes(ch)) {
      units += 0.3;
    } else if ('mwMW@#%&QOGCD'.includes(ch)) {
      units += 0.82;
    } else if (ch >= 'A' && ch <= 'Z') {
      units += 0.68;
    } else {
      units += 0.54;
    }
  }
  return units * fontSize * (bold ? 1.06 : 1.0);
}

function wrapText(text: string, maxWidth: number, fontSize: number, bold = false, maxLines = 4): string[] {
  const clean = toPdfAscii(text);
  if (!clean) return ['-'];

  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  const fitWord = (word: string): string => {
    let w = word;
    while (w.length > 1 && estimateTextWidth(w + '...', fontSize, bold) > maxWidth) {
      w = w.slice(0, -1);
    }
    return w.length < word.length ? w + '...' : w;
  };

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (estimateTextWidth(candidate, fontSize, bold) <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        if (lines.length >= maxLines) break;
      }
      if (estimateTextWidth(word, fontSize, bold) <= maxWidth) {
        current = word;
      } else {
        current = fitWord(word);
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  } else if (lines.length === maxLines) {
    const last = lines[maxLines - 1];
    if (!last.endsWith('...') && words.length > 1) {
      lines[maxLines - 1] =
        estimateTextWidth(last + '...', fontSize, bold) <= maxWidth
          ? `${last}...`
          : `${last.slice(0, Math.max(1, last.length - 3))}...`;
    }
  }

  return lines.length > 0 ? lines : ['-'];
}

/**
 * Exports tabular records to a styled multi-page PDF report and triggers download.
 */
export function exportRecordsToPDF<T>({
  filename,
  title,
  subtitle,
  columns,
  rows,
  orientation,
}: ExportOptions<T>): void {
  const isLandscape = orientation ? orientation === 'landscape' : columns.length > 5;
  const pageWidth = isLandscape ? 842 : 595;
  const pageHeight = isLandscape ? 595 : 842;
  const marginX = 36;
  const marginTop = 36;
  const marginBottom = 40;
  const contentWidth = pageWidth - marginX * 2;

  const totalWeight = columns.reduce((sum, c) => sum + (c.widthWeight ?? 1), 0) || 1;
  const colWidths = columns.map((c) => ((c.widthWeight ?? 1) / totalWeight) * contentWidth);

  const generatedAt = toPdfAscii(
    new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date())
  );

  const cellPadX = 6;
  const headerFontSize = 8.5;
  const bodyFontSize = 8.5;
  const lineHeight = 11.5;
  const tableHeaderHeight = 24;

  const pages: string[][] = [];
  let cmds: string[] = [];
  let cursorY = pageHeight - marginTop;

  const drawText = (
    text: string,
    x: number,
    y: number,
    size: number,
    font: 'F1' | 'F2',
    rgb: [number, number, number]
  ) => {
    cmds.push(
      `BT /${font} ${size} Tf ${rgb[0]} ${rgb[1]} ${rgb[2]} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(
        2
      )} Tm (${pdfEscape(text)}) Tj ET`
    );
  };

  const drawRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    fillRgb?: [number, number, number],
    strokeRgb?: [number, number, number],
    lineWidth = 0.5
  ) => {
    if (fillRgb && strokeRgb) {
      cmds.push(
        `${lineWidth} w ${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg ${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG ${x.toFixed(
          2
        )} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re B`
      );
    } else if (fillRgb) {
      cmds.push(
        `${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(
          2
        )} ${h.toFixed(2)} re f`
      );
    } else if (strokeRgb) {
      cmds.push(
        `${lineWidth} w ${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG ${x.toFixed(2)} ${y.toFixed(
          2
        )} ${w.toFixed(2)} ${h.toFixed(2)} re S`
      );
    }
  };

  const startPage = (isFirstPage: boolean) => {
    cmds = [];
    cursorY = pageHeight - marginTop;

    // Top accent bar
    drawRect(marginX, cursorY - 4, contentWidth, 4, [0.145, 0.388, 0.922]);
    cursorY -= 18;

    if (isFirstPage) {
      drawText('TISHHA CONSULTANTS LLP', marginX, cursorY, 10, 'F2', [0.145, 0.388, 0.922]);
      drawText(
        `Generated: ${generatedAt}`,
        pageWidth - marginX - estimateTextWidth(`Generated: ${generatedAt}`, 8.5, false),
        cursorY,
        8.5,
        'F1',
        [0.39, 0.45, 0.55]
      );
      cursorY -= 16;

      drawText(toPdfAscii(title), marginX, cursorY, 15, 'F2', [0.06, 0.09, 0.16]);
      cursorY -= 15;

      const metaLine = subtitle
        ? `${toPdfAscii(subtitle)}  |  Total Records: ${rows.length}`
        : `Enterprise CRM Records Report  |  Total Records: ${rows.length}`;
      drawText(metaLine, marginX, cursorY, 9, 'F1', [0.39, 0.45, 0.55]);
      cursorY -= 16;
    } else {
      drawText(`TISHHA CONSULTANTS LLP - ${toPdfAscii(title)}`, marginX, cursorY, 9.5, 'F2', [0.28, 0.33, 0.41]);
      cursorY -= 14;
    }

    // Draw table header row
    drawRect(marginX, cursorY - tableHeaderHeight, contentWidth, tableHeaderHeight, [0.06, 0.09, 0.16]);
    let colX = marginX;
    columns.forEach((col, idx) => {
      const w = colWidths[idx];
      const headerLabel = wrapText(col.header, w - cellPadX * 2, headerFontSize, true, 1)[0];
      let textX = colX + cellPadX;
      if (col.align === 'right') {
        const tw = estimateTextWidth(headerLabel, headerFontSize, true);
        textX = Math.max(colX + cellPadX, colX + w - cellPadX - tw);
      } else if (col.align === 'center') {
        const tw = estimateTextWidth(headerLabel, headerFontSize, true);
        textX = colX + Math.max(cellPadX, (w - tw) / 2);
      }
      drawText(headerLabel, textX, cursorY - 15.5, headerFontSize, 'F2', [1, 1, 1]);
      colX += w;
    });
    cursorY -= tableHeaderHeight;
  };

  startPage(true);

  if (rows.length === 0) {
    const emptyHeight = 32;
    drawRect(marginX, cursorY - emptyHeight, contentWidth, emptyHeight, [0.98, 0.99, 1], [0.89, 0.91, 0.94]);
    drawText('No matching records available for export.', marginX + 12, cursorY - 19, 9.5, 'F1', [0.39, 0.45, 0.55]);
    cursorY -= emptyHeight;
  } else {
    rows.forEach((row, rowIndex) => {
      const wrappedCells = columns.map((col, idx) => {
        const raw = normalizeCellValue(col.accessor(row));
        return wrapText(raw || '-', colWidths[idx] - cellPadX * 2, bodyFontSize, false, 4);
      });

      const maxLines = wrappedCells.reduce((m, lines) => Math.max(m, lines.length), 1);
      const rowHeight = Math.max(22, maxLines * lineHeight + 10);

      if (cursorY - rowHeight < marginBottom) {
        pages.push(cmds);
        startPage(false);
      }

      const bgColor: [number, number, number] =
        rowIndex % 2 === 1 ? [0.973, 0.98, 0.988] : [1, 1, 1];
      drawRect(marginX, cursorY - rowHeight, contentWidth, rowHeight, bgColor, [0.886, 0.91, 0.941], 0.4);

      let colX = marginX;
      columns.forEach((col, colIdx) => {
        const w = colWidths[colIdx];
        const lines = wrappedCells[colIdx];
        lines.forEach((line, lineIdx) => {
          const textY = cursorY - 13.5 - lineIdx * lineHeight;
          let textX = colX + cellPadX;
          if (col.align === 'right') {
            const tw = estimateTextWidth(line, bodyFontSize, false);
            textX = Math.max(colX + cellPadX, colX + w - cellPadX - tw);
          } else if (col.align === 'center') {
            const tw = estimateTextWidth(line, bodyFontSize, false);
            textX = colX + Math.max(cellPadX, (w - tw) / 2);
          }
          drawText(line, textX, textY, bodyFontSize, 'F1', [0.12, 0.16, 0.23]);
        });

        // Subtle vertical column divider
        if (colIdx > 0) {
          cmds.push(
            `0.35 w 0.91 0.93 0.96 RG ${colX.toFixed(2)} ${cursorY.toFixed(2)} m ${colX.toFixed(
              2
            )} ${(cursorY - rowHeight).toFixed(2)} l S`
          );
        }
        colX += w;
      });

      cursorY -= rowHeight;
    });
  }

  pages.push(cmds);

  // Add page footers now that total page count is known
  const totalPages = pages.length;
  const pageStreams = pages.map((pageCmds, index) => {
    const footerY = 20;
    const footerLeft = 'Tishha Consultants LLP - Confidential CRM Export';
    const footerRight = `Page ${index + 1} of ${totalPages}`;
    const rightX = pageWidth - marginX - estimateTextWidth(footerRight, 8, false);
    const footerCmds = [
      `0.4 w 0.886 0.91 0.941 RG ${marginX} ${footerY + 11} m ${pageWidth - marginX} ${footerY + 11} l S`,
      `BT /F1 8 Tf 0.45 0.51 0.6 rg 1 0 0 1 ${marginX} ${footerY} Tm (${pdfEscape(footerLeft)}) Tj ET`,
      `BT /F1 8 Tf 0.45 0.51 0.6 rg 1 0 0 1 ${rightX.toFixed(2)} ${footerY} Tm (${pdfEscape(footerRight)}) Tj ET`,
    ];
    return [...pageCmds, ...footerCmds].join('\n');
  });

  // Assemble PDF binary objects
  // 1: Catalog, 2: Pages, 3: Helvetica, 4: Helvetica-Bold, then (Page, Stream) pairs
  const objects: string[] = [];
  const pageObjNums: number[] = [];

  for (let i = 0; i < pageStreams.length; i++) {
    const pageObjNum = 5 + i * 2;
    pageObjNums.push(pageObjNum);
  }

  objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${
      pageObjNums.length
    } >>\nendobj\n`
  );
  objects.push(`3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n`);
  objects.push(
    `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n`
  );

  pageStreams.forEach((stream, i) => {
    const pageObjNum = 5 + i * 2;
    const contentObjNum = pageObjNum + 1;
    objects.push(
      `${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjNum} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentObjNum} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`
    );
  });

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // obj 0 free entry

  const header = '%PDF-1.4\n';
  chunks.push(encoder.encode(header));
  let currentOffset = chunks[0].length;

  for (const objStr of objects) {
    offsets.push(currentOffset);
    const bytes = encoder.encode(objStr);
    chunks.push(bytes);
    currentOffset += bytes.length;
  }

  const xrefOffset = currentOffset;
  let xref = `xref\n0 ${offsets.length}\n`;
  xref += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  chunks.push(encoder.encode(xref));

  const totalLength = chunks.reduce((sum, c) => sum + c.length, 0);
  const pdfBytes = new Uint8Array(totalLength);
  let pos = 0;
  for (const c of chunks) {
    pdfBytes.set(c, pos);
    pos += c.length;
  }

  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  triggerFileDownload(blob, datedFilename(filename, 'pdf'));
}

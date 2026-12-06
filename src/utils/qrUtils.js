import QRCode from 'qrcode';

/**
 * Generates QR matrix cells locally using the qrcode package
 * so tickets do not depend on third-party QR image servers.
 */
export function getQrMatrix(text) {
  const value = String(text || 'TRAVIO-VERIFIED').trim() || 'TRAVIO-VERIFIED';
  const qr = QRCode.create(value, { errorCorrectionLevel: 'M' });
  const size = qr.modules.size;
  const cells = [];

  for (let row = 0; row < size; row += 1) {
    const rowCells = [];
    for (let col = 0; col < size; col += 1) {
      rowCells.push(Boolean(qr.modules.get(row, col)));
    }
    cells.push(rowCells);
  }

  return { size, cells };
}

/**
 * Generates an inline SVG markup string for printable HTML e-ticket exports.
 */
export function buildQrSvgString(text, pixelSize = 76) {
  const { size, cells } = getQrMatrix(text);
  const padding = 2;
  const viewSize = size + padding * 2;
  const rects = [];

  cells.forEach((rowCells, rowIdx) => {
    rowCells.forEach((isDark, colIdx) => {
      if (isDark) {
        rects.push(`<rect x="${colIdx + padding}" y="${rowIdx + padding}" width="1" height="1" fill="#0f172a"/>`);
      }
    });
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pixelSize}" height="${pixelSize}" viewBox="0 0 ${viewSize} ${viewSize}" role="img" aria-label="Ticket verification QR code"><rect width="${viewSize}" height="${viewSize}" fill="#ffffff"/>${rects.join('')}</svg>`;
}

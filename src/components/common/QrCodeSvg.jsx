import { useMemo } from 'react';
import { getQrMatrix } from '../../utils/qrUtils';

/**
 * Renders a scannable SVG QR code locally without external image requests.
 */
export default function QrCodeSvg({ value, size = 70, className = '' }) {
  const { size: modulesSize, cells } = useMemo(() => getQrMatrix(value), [value]);
  const padding = 2;
  const viewBoxSize = modulesSize + padding * 2;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      className={className}
      role="img"
      aria-label={`QR verification code for ${value}`}
    >
      <rect width={viewBoxSize} height={viewBoxSize} fill="#ffffff" rx="2" />
      {cells.map((rowCells, rowIdx) =>
        rowCells.map((isDark, colIdx) =>
          isDark ? (
            <rect
              key={`${rowIdx}-${colIdx}`}
              x={colIdx + padding}
              y={rowIdx + padding}
              width="1"
              height="1"
              fill="#0f172a"
            />
          ) : null
        )
      )}
    </svg>
  );
}

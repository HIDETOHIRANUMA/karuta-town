'use client';

import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

/** A QR code as inline SVG, drawn on the device (the code it holds never goes to a QR service). */
export function QrCode({ text, className, label }: { text: string; className?: string; label?: string }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    let alive = true;
    QRCode.toString(text, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#24201b', light: '#ffffff00' } }).then(
      (s) => alive && setSvg(s),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [text]);
  return <span role="img" aria-label={label} className={className} dangerouslySetInnerHTML={{ __html: svg }} />;
}

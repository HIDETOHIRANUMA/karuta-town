// Filters shared by every paper-cut scene on the page: a soft shadow under each layer,
// a slight wobble along the cut edges, and the grain of the paper. Defined once.

export function PaperDefs() {
  return (
    <svg width="0" height="0" aria-hidden style={{ position: 'absolute' }} focusable="false">
      <defs>
        <filter id="kt-cut" x="-5%" y="-5%" width="110%" height="115%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="7" result="wob" />
          <feDisplacementMap in="SourceGraphic" in2="wob" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="edge" />
          <feDropShadow in="edge" dx="0" dy="5" stdDeviation="4" floodColor="#2b1a0b" floodOpacity="0.26" />
        </filter>
        <filter id="kt-cut-soft" x="-5%" y="-5%" width="110%" height="115%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="3" result="wob" />
          <feDisplacementMap in="SourceGraphic" in2="wob" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="edge" />
          <feDropShadow in="edge" dx="0" dy="2.5" stdDeviation="2.2" floodColor="#2b1a0b" floodOpacity="0.22" />
        </filter>
        <filter id="kt-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="11" stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 0.42  0 0 0 0 0.32  0 0 0 0 0.2  0 0 0 0.11 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
    </svg>
  );
}

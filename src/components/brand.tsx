export function Wordmark() {
  return (
    <svg className="brand-wordmark" viewBox="0 0 700 132" role="img" aria-label="DumpMap">
      <text x="0" y="126" textLength="700" lengthAdjust="spacingAndGlyphs">DUMPMAP</text>
    </svg>
  );
}

export default function Brand() {
  return (
    <span className="brand">
      <Wordmark />
    </span>
  );
}

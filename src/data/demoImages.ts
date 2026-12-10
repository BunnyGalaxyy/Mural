/** Small inline SVG artworks used as demo images so the app works fully offline. */
function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const demoImageSand = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" width="880" height="600" viewBox="0 0 880 600">
  <defs>
    <linearGradient id="a" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#e9d8c2"/><stop offset="0.55" stop-color="#c9a88a"/><stop offset="1" stop-color="#8a6c58"/>
    </linearGradient>
    <linearGradient id="b" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="#f4e9da" stop-opacity="0.92"/><stop offset="1" stop-color="#f4e9da" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="880" height="600" fill="url(#a)"/>
  <path d="M0 470 C180 360 300 470 470 390 C650 305 760 350 880 300 L880 600 L0 600Z" fill="#6f594b" opacity="0.55"/>
  <path d="M0 520 C200 440 340 540 520 470 C690 405 780 440 880 420 L880 600 L0 600Z" fill="#3b3029" opacity="0.55"/>
  <circle cx="640" cy="170" r="118" fill="url(#b)"/>
  <circle cx="246" cy="210" r="74" fill="none" stroke="#f4e9da" stroke-width="2" opacity="0.7"/>
  <path d="M105 120 L300 120 M105 152 L245 152" stroke="#f4e9da" stroke-width="2" opacity="0.5"/>
</svg>`);

export const demoImageSea = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" width="760" height="600" viewBox="0 0 760 600">
  <defs>
    <linearGradient id="a" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#dce9ec"/><stop offset="0.5" stop-color="#7c9fac"/><stop offset="1" stop-color="#29424f"/>
    </linearGradient>
  </defs>
  <rect width="760" height="600" fill="url(#a)"/>
  <rect y="360" width="760" height="240" fill="#173039" opacity="0.72"/>
  <path d="M0 404 Q120 380 240 404 T480 404 T720 404 T960 404" fill="none" stroke="#dce9ec" stroke-width="3" opacity="0.5"/>
  <path d="M0 456 Q140 430 280 456 T560 456 T840 456" fill="none" stroke="#dce9ec" stroke-width="2" opacity="0.35"/>
  <circle cx="190" cy="128" r="62" fill="#f1d8b6" opacity="0.9"/>
  <rect x="520" y="92" width="160" height="160" fill="none" stroke="#dce9ec" stroke-width="2" opacity="0.45"/>
</svg>`);

export const demoImageGarden = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" width="760" height="600" viewBox="0 0 760 600">
  <rect width="760" height="600" fill="#2d3a2c"/>
  <g fill="none" stroke="#8ea87a" stroke-width="2" opacity="0.8">
    <path d="M-20 500 C140 380 200 300 250 140"/>
    <path d="M120 600 C240 470 320 400 380 240"/>
    <path d="M340 600 C420 480 520 400 590 180"/>
    <path d="M560 600 C640 470 700 420 790 300"/>
  </g>
  <g fill="#c3d3a4">
    <ellipse cx="250" cy="140" rx="90" ry="34" transform="rotate(-24 250 140)"/>
    <ellipse cx="380" cy="240" rx="76" ry="28" transform="rotate(18 380 240)"/>
    <ellipse cx="590" cy="180" rx="100" ry="32" transform="rotate(-12 590 180)"/>
  </g>
  <g fill="#7d9567" opacity="0.85">
    <ellipse cx="150" cy="400" rx="120" ry="34" transform="rotate(-34 150 400)"/>
    <ellipse cx="470" cy="470" rx="130" ry="36" transform="rotate(-24 470 470)"/>
  </g>
  <circle cx="660" cy="480" r="54" fill="#d8b46a" opacity="0.85"/>
</svg>`);

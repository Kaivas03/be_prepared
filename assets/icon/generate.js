// Generuje ikony aplikacji z jednego wektorowego glifu plecaka.
// Użycie: node assets/icon/generate.js <ścieżka do node_modules z @resvg/resvg-js>
// (renderer nie jest zależnością projektu – instaluj go tymczasowo poza repo).
const fs = require("fs");
const path = require("path");

const modulesDir = process.argv[2];
const { Resvg } = require(
  modulesDir ? path.join(modulesDir, "@resvg/resvg-js") : "@resvg/resvg-js",
);

const DARK = "#111111";
const LIGHT = "#FFFFFF";
const ASSETS = path.join(__dirname, "..");

// Glif na siatce 1024×1024. Białe = kształt, czarne = wycięcia (prawdziwa przezroczystość).
const glyphMask = `
  <g fill="#fff">
    <rect x="332" y="300" width="360" height="460" rx="96"/>
    <rect x="272" y="540" width="46" height="170" rx="23"/>
    <rect x="706" y="540" width="46" height="170" rx="23"/>
    <path d="M452 318 V282 A60 60 0 0 1 572 282 V318" fill="none" stroke="#fff" stroke-width="40" stroke-linecap="round"/>
  </g>
  <g fill="#000">
    <path d="M332 436 Q512 500 692 436" fill="none" stroke="#000" stroke-width="28"/>
    <rect x="402" y="560" width="220" height="150" rx="32" fill="none" stroke="#000" stroke-width="28"/>
    <rect x="498" y="592" width="28" height="86" rx="4"/>
    <rect x="469" y="621" width="86" height="28" rx="4"/>
  </g>`;

// Glif ma środek w (512, 481) – przesuwamy do środka płótna i skalujemy.
function svg({ fg, bg, scale = 1 }) {
  const t = `translate(512 512) scale(${scale}) translate(-512 -481)`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs><mask id="g" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
    <rect width="1024" height="1024" fill="#000"/>
    <g transform="${t}">${glyphMask}</g>
  </mask></defs>
  ${bg ? `<rect width="1024" height="1024" fill="${bg}"/>` : ""}
  <rect width="1024" height="1024" fill="${fg}" mask="url(#g)"/>
</svg>`;
}

function render(name, opts, size = 1024) {
  const source = svg(opts);
  const png = new Resvg(source, {
    fitTo: { mode: "width", value: size },
  })
    .render()
    .asPng();
  fs.writeFileSync(path.join(ASSETS, name), png);
  return source;
}

// iOS / ogólna ikona: pełne tło, bez zaokrągleń (maskę nakłada system)
const iconSvg = render("icon.png", { fg: LIGHT, bg: DARK, scale: 1.12 });
fs.writeFileSync(path.join(__dirname, "icon.svg"), iconSvg);
// Android adaptive (foreground + monochrome): sam glif, mniejszy – bezpieczna strefa 66%
render("adaptive-icon.png", { fg: LIGHT, scale: 0.8 });
// Splash: glif na przezroczystym tle, kolor tła ustawia app.json
render("splash-icon.png", { fg: DARK });
render("splash-icon-dark.png", { fg: LIGHT });
render("favicon.png", { fg: LIGHT, bg: DARK, scale: 1.25 }, 48);

console.log("OK");

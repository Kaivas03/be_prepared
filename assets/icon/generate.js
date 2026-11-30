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
    <path d="M336 690 V430 C336 322 414 258 512 258 C610 258 688 322 688 430 V690 Q688 770 608 770 H416 Q336 770 336 690 Z"/>
    <rect x="270" y="520" width="52" height="200" rx="26"/>
    <rect x="702" y="520" width="52" height="200" rx="26"/>
  </g>
  <g fill="none" stroke="#000" stroke-width="28" stroke-linecap="round">
    <path d="M322 452 C400 488 452 500 512 500 C572 500 624 488 702 452"/>
    <rect x="484" y="456" width="56" height="104" rx="16" fill="#fff" stroke-width="24"/>
    <rect x="400" y="600" width="224" height="124" rx="34"/>
    <path d="M400 648 H624"/>
    <g fill="#000" stroke="none">
      <rect x="492" y="296" width="40" height="108" rx="8"/>
      <rect x="458" y="330" width="108" height="40" rx="8"/>
    </g>
  </g>`;

// Glif ma środek w (512, 514) – przesuwamy do środka płótna i skalujemy.
function svg({ fg, bg, scale = 1 }) {
  const t = `translate(512 512) scale(${scale}) translate(-512 -514)`;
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
// Android: ikona powiadomień – biały glif na przezroczystym tle (system używa tylko kanału alfa)
render("notification-icon.png", { fg: LIGHT, scale: 1.65 }, 96);
render("favicon.png", { fg: LIGHT, bg: DARK, scale: 1.25 }, 48);

console.log("OK");

/**
 * Screenshots of every page at 1440px and 390px wide, for design reviews.
 *
 *   pnpm design:shots                    into docs/design/shots/latest
 *   pnpm design:shots docs/design/after  into another folder
 *   pnpm design:shots <folder> --gallery only rewrite index.html
 *
 * It starts its own server and temporary database, like the e2e tests, then
 * writes index.html into the folder: every page's first screen at both widths,
 * click for the full page.
 */
import { spawnSync } from "node:child_process";
import { readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const out = path.resolve(
  args.find((arg) => !arg.startsWith("--")) ?? "docs/design/shots/latest",
);
if (args.includes("--gallery")) {
  writeGallery(out);
  process.exit(0);
}
const result = spawnSync(
  "pnpm",
  ["exec", "playwright", "test", "--project", "design"],
  {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, DESIGN_SHOTS: out },
  },
);
if (result.status === 0) writeGallery(out);
console.log(`Screenshots: ${out}`);
process.exit(result.status ?? 1);

function writeGallery(folder) {
  const names = readdirSync(folder)
    .filter((file) => file.endsWith(".desktop.jpg"))
    .map((file) => file.replace(".desktop.jpg", ""))
    .sort((a, b) => (a === "home" ? -1 : b === "home" ? 1 : a.localeCompare(b)));
  const groups = [
    ["Public pages", names.filter((n) => !/^(login|dashboard)/.test(n))],
    ["Sign-in", names.filter((n) => n.startsWith("login"))],
    ["Dashboard (sample data)", names.filter((n) => n.startsWith("dashboard"))],
  ];
  const label = (name) =>
    name === "home" ? "/" : name === "nope" ? "404 page" : `/${name}`;
  const shot = (name, width) => `
      <a class="${width}" href="${name}.${width}.jpg" data-full>
        <img src="${name}.${width}.jpg" alt="${label(name)} at ${width} width" loading="lazy">
      </a>`;
  const sections = groups
    .filter(([, list]) => list.length)
    .map(
      ([title, list]) => `
  <section id="${title.split(" ")[0].toLowerCase()}">
    <h2>${title}</h2>${list
      .map(
        (name) => `
    <article>
      <h3>${label(name)}</h3>
      <div class="pair">${shot(name, "desktop")}${shot(name, "mobile")}
      </div>
    </article>`,
      )
      .join("")}
  </section>`,
    )
    .join("");
  const nav = groups
    .filter(([, list]) => list.length)
    .map(([title]) => `<a href="#${title.split(" ")[0].toLowerCase()}">${title}</a>`)
    .join("");

  writeFileSync(
    path.join(folder, "index.html"),
    `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Site screenshots, ${path.basename(folder)}</title>
<meta name="claude:search" content="A gallery of screenshots of every page of a developer portfolio site and its private dashboard, at desktop and phone width. Each page shows its first screen side by side; clicking opens the full-length page. A design review contact sheet.">
<style>
:root{color-scheme:light dark;--bg:light-dark(#f4f4f1,#101211);--ink:light-dark(#1b1d1c,#e6e8e6);--muted:light-dark(#5d625f,#9aa19d);--line:light-dark(#d8dad6,#2a2e2c)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,sans-serif;overflow-x:clip}
header,section{max-width:1240px;margin:0 auto;padding:0 20px}
header{padding-top:40px}
h1{font-size:clamp(32px,5vw,48px);line-height:1.05;margin:0 0 12px}
header p{color:var(--muted);max-width:68ch;margin:0 0 20px}
nav{display:flex;flex-wrap:wrap;gap:8px;padding-bottom:12px;border-bottom:1px solid var(--line)}
nav a{color:var(--ink);padding:10px 14px;border:1px solid var(--line);border-radius:6px;text-decoration:none}
nav a:hover,nav a:focus-visible{border-color:var(--ink)}
h2{font-size:28px;margin:48px 0 8px}
h3{font-size:17px;margin:28px 0 10px;font-weight:600}
.pair{display:grid;grid-template-columns:minmax(0,3.2fr) minmax(0,1fr);gap:16px;align-items:start}
.pair a{display:block;border:1px solid var(--line);border-radius:6px;overflow:hidden;background:#000}
.pair a:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.pair img{display:block;width:100%;object-fit:cover;object-position:top}
.desktop img{aspect-ratio:1440/900}.mobile img{aspect-ratio:390/844}
@media(max-width:600px){.pair{grid-template-columns:minmax(0,1fr) minmax(0,.45fr);gap:10px}}
dialog{width:min(1240px,96vw);max-height:94vh;padding:0;border:1px solid var(--line);background:var(--bg);color:var(--ink)}
dialog::backdrop{background:rgb(0 0 0/.75)}
dialog img{display:block;width:100%}
dialog.mobile{width:min(430px,96vw)}
dialog button{position:sticky;top:0;float:right;margin:8px;min-height:44px;padding:0 16px;font:inherit;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink);cursor:pointer}
footer{max-width:1240px;margin:56px auto 40px;padding:0 20px;color:var(--muted);font-size:14px}
</style>
</head>
<body>
<header>
  <h1>neural_shell, as it looks now</h1>
  <p>Every page at 1440px (left) and 390px (right). The tiles show the first screen; click one to see the whole page. Dashboard rows are made-up sample data from the test database.</p>
  <nav>${nav}</nav>
</header>${sections}
<footer>Captured by <code>pnpm design:shots</code> on ${new Date().toLocaleDateString("en-CA")}.</footer>
<dialog id="full"><button type="button" id="close">Close</button><img id="fullimg" alt=""></dialog>
<script>
{
  const d = document.getElementById("full"), img = document.getElementById("fullimg");
  for (const a of document.querySelectorAll("[data-full]")) {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      img.src = a.getAttribute("href");
      img.alt = a.querySelector("img").alt + ", full page";
      d.className = a.className;
      d.showModal();
      d.scrollTop = 0;
    });
  }
  document.getElementById("close").addEventListener("click", () => d.close());
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
}
</script>
</body>
</html>
`,
  );
}

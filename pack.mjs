// Produce portable invitations with either language selected on first open.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const read = file => readFileSync(file, "utf8");
const licenses = ["dm-sans", "caprasimo"].map(name => read(`assets/fonts/${name}-LICENSE.txt`));
const scripts = ["dinner.js", "invitation.js", "characters.js"].map(file => read(file).replaceAll(/<\/script/gi, "<\\/script"));
const types = {woff2:"font/woff2", webp:"image/webp", png:"image/png"};
const html = read("index.html")
  .replace(/^  <meta property="og:.*\n/gm, "")
  .replace('  <link rel="stylesheet" href="styles.css">', () => `  <style>\n${read("styles.css")}</style>`)
  .replace(/^  <script defer.*\n/gm, "")
  .replaceAll(/assets\/(?:art|fonts)\/[\w-]+\.(webp|png|woff2)/g, (file, ext) =>
    "data:" + types[ext] + ";base64," + readFileSync(file, "base64"))
  .replace("</body>", () => `<script>\n${scripts.join("\n")}</script>\n<!--\n${licenses.join("\n")}\n-->\n</body>`);

mkdirSync("share", {recursive:true});
writeFileSync("share/Christmas-Dinner.html", html);
writeFileSync("share/Christmas-Dinner-EN.html",
  html.replace('<html lang="id">', '<html lang="en" data-default-lang="en">'));

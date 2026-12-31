import { cpSync, mkdirSync, rmSync } from "node:fs";
rmSync("www", { recursive: true, force: true });
mkdirSync("www/assets", { recursive: true });
for (const file of ["index.html", "styles.css", "app.js", "patcher.js", "favicon.ico", "favicon.svg", "manifest.webmanifest"]) {
  cpSync(file, `www/${file}`);
}
cpSync("assets", "www/assets", { recursive: true });
console.log("www synced for Capacitor Android");

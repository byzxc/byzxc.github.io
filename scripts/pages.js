// Copies the built index.html into a folder for each page, so that
// byzxc.github.io/psa/ and the other page addresses load the site directly
// on GitHub Pages. 404.html sends any other address to the home page.
const fs = require("fs");
const path = require("path");

const build = path.join(__dirname, "..", "build");
const html = fs.readFileSync(path.join(build, "index.html"), "utf8");
for (const page of ["toppan", "psa", "digipen", "notes"]) {
  fs.mkdirSync(path.join(build, page), { recursive: true });
  fs.writeFileSync(path.join(build, page, "index.html"), html);
}
fs.writeFileSync(path.join(build, "404.html"), html);
console.log("pages: copied index.html for toppan, psa, digipen, notes and 404");

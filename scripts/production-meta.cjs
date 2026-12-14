const fs = require('node:fs');
const path = require('node:path');
function visit(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) visit(file);
    else if (file.endsWith('.html')) {
      const html = fs.readFileSync(file, 'utf8').replace('<meta name="robots" content="noindex,nofollow">', '');
      fs.writeFileSync(file, html);
    }
  }
}
visit('dist');

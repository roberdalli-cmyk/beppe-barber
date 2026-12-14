set -eu
node scripts/check-booking-config.cjs
rm -rf dist
mkdir -p dist
cp index.html favicon.ico booking-config.json dist/
cp -R de en prodotti privacy-policy cookie-policy fonts images assets prenota dist/


# Preview is a separate build output; never point its routes at beppebarber.com.
if [ "${BEPPE_PREVIEW:-false}" != "true" ]; then
  node -e 'const fs=require("node:fs");const p="dist/booking-config.json";const c=JSON.parse(fs.readFileSync(p));c.preview=false;fs.writeFileSync(p,JSON.stringify(c))'
  node scripts/production-meta.cjs
fi

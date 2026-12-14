set -eu
node scripts/check-booking-config.cjs
rm -rf dist
mkdir -p dist
cp index.html favicon.ico booking-config.json dist/
cp -R de en prodotti privacy-policy cookie-policy fonts images assets prenota dist/

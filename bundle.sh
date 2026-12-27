#!/bin/sh
set -eu
node_modules/.bin/esbuild pascal-src.js --bundle --platform=browser --format=esm --minify --external:./web/model.js --metafile=/tmp/design-meta.json --outfile=web/pascal.js
sed -i 's|\./web/model.js|./model.js|g' web/pascal.js

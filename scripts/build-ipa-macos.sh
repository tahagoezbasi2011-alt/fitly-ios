#!/usr/bin/env bash
# Build unsigned Fitly.ipa on macOS (Xcode required). Sideloadly re-signs on Windows.
set -euo pipefail
cd "$(dirname "$0")/.."
npm install
npx cap sync ios
mkdir -p dist/DerivedData dist/out
cd ios/App
xcodebuild -resolvePackageDependencies -project App.xcodeproj -scheme App
xcodebuild \
  -project App.xcodeproj \
  -scheme App \
  -configuration Release \
  -sdk iphoneos \
  -destination 'generic/platform=iOS' \
  -derivedDataPath ../../dist/DerivedData \
  CODE_SIGN_IDENTITY="-" \
  CODE_SIGNING_REQUIRED=NO \
  CODE_SIGNING_ALLOWED=NO \
  DEVELOPMENT_TEAM="" \
  build
cd ../..
APP=$(find dist/DerivedData/Build/Products -name '*.app' -type d | head -n 1)
echo "APP=$APP"
test -n "$APP"
rm -rf dist/PayloadStage
mkdir -p dist/PayloadStage/Payload
cp -R "$APP" dist/PayloadStage/Payload/
(cd dist/PayloadStage && zip -r -y ../out/Fitly-sideload.ipa Payload)
ls -lh dist/out/Fitly-sideload.ipa
echo "Done → dist/out/Fitly-sideload.ipa  (install with Sideloadly)"

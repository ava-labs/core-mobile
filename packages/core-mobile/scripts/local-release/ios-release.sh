#!/usr/bin/env bash
# Local stand-in for the Bitrise `ios` / `ios-internal` workflows while Bitrise is offline.
# Archives with automatic (development) signing, then exports with the local Apple Distribution cert and
# hand-made "Local AppStore ..." profiles (found by bundle ID), because the account lacks cloud-managed distribution access.
#
# Usage (from packages/core-mobile, on a clean checkout of the release tag):
#   scripts/local-release/ios-release.sh <internal|external> <version> <build-number> [--upload] [--skip-install]
set -euo pipefail

usage() {
  echo "usage: $0 <internal|external> <version> <build-number> [--upload] [--skip-install]" >&2
  exit 1
}
die() { echo "error: $*" >&2; exit 1; }

[[ $# -ge 3 ]] || usage
FLAVOR=$1 VERSION=$2 BUILD_NUMBER=$3
shift 3
UPLOAD=false SKIP_INSTALL=false
for arg in "$@"; do
  case $arg in
    --upload) UPLOAD=true ;;
    --skip-install) SKIP_INSTALL=true ;;
    *) usage ;;
  esac
done

TEAM_ID=U57DXD258P
case $FLAVOR in
  internal)
    SCHEME=AvaxWalletInternal ENV_FILE=.env.internal GOOGLE_SERVICES=GoogleService-Info.plist.internal
    APP_ID=org.avalabs.avaxwallet.internal NSE_ID=org.avalabs.avaxwallet.internal.NotificationServiceExtensionInternal
    ;;
  external)
    SCHEME=AvaxWallet ENV_FILE=.env.production GOOGLE_SERVICES=GoogleService-Info.plist.external
    APP_ID=org.avalabs.corewallet NSE_ID=org.avalabs.corewallet.NotificationServiceExtension
    ;;
  *) usage ;;
esac

cd "$(dirname "$0")/../.."

[[ $VERSION =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "version must be X.Y.Z, got '$VERSION'"
[[ $BUILD_NUMBER =~ ^[0-9]+$ ]] || die "build number must be an integer, got '$BUILD_NUMBER'"
[[ -z $(git status --porcelain --untracked-files=no) ]] || die "tracked files are modified; build from a clean checkout of the release tag"
[[ -f $ENV_FILE && -f $GOOGLE_SERVICES ]] || die "$ENV_FILE or $GOOGLE_SERVICES missing; run 'yarn envs'"
security find-identity -v -p codesigning | grep -q "Apple Distribution: Ava Labs" ||
  echo "warning: no 'Apple Distribution: Ava Labs' identity in the keychain; export will fail unless Xcode can create or cloud-sign one" >&2
[[ $(node -v) == v20.* ]] || echo "warning: node $(node -v); Bitrise built with 20.19" >&2

echo "==> $SCHEME $VERSION ($BUILD_NUMBER) from $(git describe --tags --always)"

cp "$ENV_FILE" .env
cp "$GOOGLE_SERVICES" ios/GoogleService-Info.plist

if [[ $SKIP_INSTALL == false ]]; then
  # Pinned yarn release, not `yarn`: the Socket Firewall shim on PATH does not run in every shell.
  (cd ../.. && node .yarn/releases/yarn-3.6.4.cjs install --immutable && node .yarn/releases/yarn-3.6.4.cjs setup)
  bundle install
  (cd ios && bundle exec pod install)
fi

# Mirrors scripts/bitrise/setiOSVersion.sh; the version bump is reverted on exit so the checkout stays clean.
(cd ios && xcrun agvtool new-version -all "$BUILD_NUMBER" >/dev/null && xcrun agvtool new-marketing-version "$VERSION" >/dev/null)
VERSIONED_FILES=$(git diff --name-only --relative -- ios)
trap 'git checkout -- $VERSIONED_FILES' EXIT

OUT=build/local-release/$SCHEME-$VERSION-$BUILD_NUMBER
ARCHIVE=$OUT/$SCHEME.xcarchive
mkdir -p "$OUT"

# The Release configs pin manual "Bitrise iOS app-store" profiles, which died with the revoked certs.
# Override to automatic signing via -xcconfig instead of editing project.pbxproj; xcodebuild's
# command-line settings cannot express the [sdk=iphoneos*] conditions the project uses.
SIGNING_XCCONFIG=$OUT/signing.xcconfig
cat >"$SIGNING_XCCONFIG" <<EOF
CODE_SIGN_STYLE = Automatic
DEVELOPMENT_TEAM = $TEAM_ID
PROVISIONING_PROFILE_SPECIFIER =
PROVISIONING_PROFILE_SPECIFIER[sdk=iphoneos*] =
CODE_SIGN_IDENTITY = Apple Development
CODE_SIGN_IDENTITY[sdk=iphoneos*] = Apple Development
EOF

echo "==> archiving (log: $OUT/archive.log)"
xcodebuild archive \
  -workspace ios/AvaxWallet.xcworkspace \
  -scheme "$SCHEME" \
  -configuration Release \
  -destination 'generic/platform=iOS' \
  -archivePath "$ARCHIVE" \
  -allowProvisioningUpdates \
  -xcconfig "$SIGNING_XCCONFIG" >"$OUT/archive.log" 2>&1 ||
  { tail -40 "$OUT/archive.log"; die "archive failed, see $OUT/archive.log"; }

find_profile() {
  local f plist
  for f in ~/Library/Developer/Xcode/UserData/Provisioning\ Profiles/*.mobileprovision; do
    plist=$(security cms -D -i "$f" 2>/dev/null) || continue
    [[ $(plutil -extract Entitlements.application-identifier raw -o - - <<<"$plist" 2>/dev/null) == "$TEAM_ID.$1" ]] || continue
    plutil -extract Name raw -o - - <<<"$plist" | grep -i '^Local AppStore' && return
  done
  die "no installed 'Local AppStore' profile for $1; create it on developer.apple.com and run Xcode > Apple Accounts > Download Manual Profiles"
}
APP_PROFILE=$(find_profile "$APP_ID")
NSE_PROFILE=$(find_profile "$NSE_ID")

export_options() {
  cat >"$OUT/ExportOptions-$1.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>$1</string>
  <key>teamID</key><string>$TEAM_ID</string>
  <key>signingStyle</key><string>manual</string>
  <key>signingCertificate</key><string>Apple Distribution</string>
  <key>provisioningProfiles</key>
  <dict>
    <key>$APP_ID</key><string>$APP_PROFILE</string>
    <key>$NSE_ID</key><string>$NSE_PROFILE</string>
  </dict>
  <key>uploadSymbols</key><true/>
  <key>manageAppVersionAndBuildNumber</key><false/>
</dict>
</plist>
EOF
  echo "$OUT/ExportOptions-$1.plist"
}

echo "==> exporting ipa (log: $OUT/export.log)"
xcodebuild -exportArchive \
  -archivePath "$ARCHIVE" \
  -exportPath "$OUT" \
  -exportOptionsPlist "$(export_options export)" \
  -allowProvisioningUpdates >"$OUT/export.log" 2>&1 ||
  { tail -40 "$OUT/export.log"; die "export failed, see $OUT/export.log"; }
echo "==> ipa: $(ls "$OUT"/*.ipa)"

if [[ $UPLOAD == true ]]; then
  read -r -p "Upload $SCHEME $VERSION ($BUILD_NUMBER) to App Store Connect? [y/N] " answer
  [[ $answer == y ]] || die "upload cancelled"
  echo "==> uploading (log: $OUT/upload.log)"
  xcodebuild -exportArchive \
    -archivePath "$ARCHIVE" \
    -exportPath "$OUT/upload" \
    -exportOptionsPlist "$(export_options upload)" \
    -allowProvisioningUpdates >"$OUT/upload.log" 2>&1 ||
    { tail -40 "$OUT/upload.log"; die "upload failed, see $OUT/upload.log"; }
  echo "==> uploaded; it shows in TestFlight once App Store Connect finishes processing"
fi

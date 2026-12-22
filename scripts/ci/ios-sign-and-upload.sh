#!/usr/bin/env bash
# Runs ONLY in the release VM, in the `sign-and-upload` job. No yarn, no Pods, no third-party code.
# Inputs (env): SCHEME, ARCHIVE_DIR (verified, extracted .xcarchive parent), KEYCHAIN_PASSWORD (environment secret),
#               ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8 (environment secrets)
# Image provides: ~/ci-signing.keychain-db (locked, identity imported non-extractable) and ~/ci-profiles/*.mobileprovision
set -euo pipefail
: "${SCHEME:?}" "${ARCHIVE_DIR:?}" "${KEYCHAIN_PASSWORD:?}" "${ASC_KEY_ID:?}" "${ASC_ISSUER_ID:?}" "${ASC_KEY_P8:?}"
TEAM_ID=U57DXD258P
case $SCHEME in
  AvaxWallet)         APP_ID=org.avalabs.corewallet ;;
  AvaxWalletInternal) APP_ID=org.avalabs.avaxwallet.internal ;;
  *) echo "unknown scheme" >&2; exit 2 ;;
esac
EXT_ID=$APP_ID.NotificationServiceExtension
KC=$HOME/ci-signing.keychain-db
W=$(mktemp -d); trap 'security lock-keychain "$KC" 2>/dev/null||true; rm -rf "$W"' EXIT
chmod 700 "$W"

security unlock-keychain -p "$KEYCHAIN_PASSWORD" "$KC"
security set-keychain-settings -lut 1800 "$KC"
security list-keychains -d user -s "$KC"
security find-identity -v -p codesigning "$KC" | grep -q "Apple Distribution" || { echo "no Apple Distribution identity" >&2; exit 1; }

PP="$HOME/Library/MobileDevice/Provisioning Profiles"; mkdir -p "$PP"
declare -A NAME
for f in "$HOME"/ci-profiles/*.mobileprovision; do
  p=$(security cms -D -i "$f")
  uuid=$(/usr/libexec/PlistBuddy -c 'Print :UUID' /dev/stdin <<<"$p")
  aid=$(/usr/libexec/PlistBuddy -c 'Print :Entitlements:application-identifier' /dev/stdin <<<"$p")
  exp=$(/usr/libexec/PlistBuddy -c 'Print :ExpirationDate' /dev/stdin <<<"$p")
  [[ $(date -j -f '%a %b %d %T %Z %Y' "$exp" +%s 2>/dev/null || echo 9999999999) -gt $(date +%s) ]] || { echo "expired profile $f" >&2; exit 1; }
  cp "$f" "$PP/$uuid.mobileprovision"
  NAME["${aid#$TEAM_ID.}"]=$(/usr/libexec/PlistBuddy -c 'Print :Name' /dev/stdin <<<"$p")
done
[[ -n ${NAME[$APP_ID]:-} && -n ${NAME[$EXT_ID]:-} ]] || { echo "missing profile for $APP_ID or $EXT_ID" >&2; exit 1; }

cat > "$W/ExportOptions.plist" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>method</key><string>app-store-connect</string><key>teamID</key><string>$TEAM_ID</string>
<key>signingStyle</key><string>manual</string><key>signingCertificate</key><string>Apple Distribution</string>
<key>uploadSymbols</key><false/>
<key>provisioningProfiles</key><dict><key>$APP_ID</key><string>${NAME[$APP_ID]}</string><key>$EXT_ID</key><string>${NAME[$EXT_ID]}</string></dict>
</dict></plist>
PL

ARCHIVE=$(ls -d "$ARCHIVE_DIR"/*.xcarchive)
xcodebuild -exportArchive -archivePath "$ARCHIVE" -exportPath "$W/ipa" -exportOptionsPlist "$W/ExportOptions.plist" OTHER_CODE_SIGN_FLAGS="--keychain $KC"
IPA=$(ls "$W"/ipa/*.ipa)

mkdir "$W/x"; unzip -q "$IPA" -d "$W/x"; APP=$(ls -d "$W"/x/Payload/*.app)
codesign --verify --deep --strict "$APP"
for b in "$APP" "$APP"/PlugIns/*.appex; do codesign -dvv "$b" 2>&1 | grep -q "Authority=Apple Distribution" || { echo "not distribution-signed: $b" >&2; exit 1; }; done
shasum -a 256 "$IPA"

mkdir -p "$W/private_keys"; umask 077; printf '%s' "$ASC_KEY_P8" > "$W/private_keys/AuthKey_$ASC_KEY_ID.p8"
API_PRIVATE_KEYS_DIR="$W/private_keys" xcrun altool --upload-app -f "$IPA" -t ios --apiKey "$ASC_KEY_ID" --apiIssuer "$ASC_ISSUER_ID"
echo "uploaded $SCHEME build ${BUILD_NUMBER:-?}"

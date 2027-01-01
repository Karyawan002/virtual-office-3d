#!/usr/bin/env bash
# Build APK debug "Virtual Office 3D" tanpa Gradle/AGP, memakai toolchain
# Android resmi langsung: aapt2 + javac + d8 + zipalign + apksigner
# (pola sama dengan proyek Lho, Kata Apa?; Gradle/Maven terblokir proxy VM).
set -euo pipefail
PROJ="$(cd "$(dirname "$0")" && pwd)"
TOOLCHAIN="$HOME/workspace/toolchain-android"
export JAVA_HOME="$TOOLCHAIN/jdk17"
export PATH="$JAVA_HOME/bin:$PATH"
SDK="$TOOLCHAIN/android-sdk"
BT="$SDK/build-tools/34.0.0"
BUILD="$PROJ/build-manual"
rm -rf "$PROJ/app/src/main/assets" && mkdir -p "$PROJ/app/src/main/assets" && cp -r "$PROJ/../client/dist/." "$PROJ/app/src/main/assets/"
rm -rf "$BUILD/compiled" "$BUILD/gen" "$BUILD/classes"
mkdir -p "$BUILD/compiled" "$BUILD/gen" "$BUILD/classes"
"$BT/aapt2" compile --dir "$PROJ/app/src/main/res" -o "$BUILD/compiled/res.zip"
sed 's/<manifest /<manifest package="com.karyaremaja.virtualoffice" /' \
  "$PROJ/app/src/main/AndroidManifest.xml" > "$BUILD/AndroidManifest.xml"
"$BT/aapt2" link -o "$BUILD/app-unsigned.apk" \
  -I "$SDK/platforms/android-34/android.jar" \
  --manifest "$BUILD/AndroidManifest.xml" \
  -A "$PROJ/app/src/main/assets" \
  --java "$BUILD/gen" \
  --min-sdk-version 21 --target-sdk-version 34 \
  --version-code 1 --version-name 1.0 \
  "$BUILD/compiled/res.zip"
javac --release 8 -cp "$SDK/platforms/android-34/android.jar" \
  -d "$BUILD/classes" \
  "$BUILD/gen/com/karyaremaja/virtualoffice/R.java" \
  "$PROJ/app/src/main/java/com/karyaremaja/virtualoffice/MainActivity.java"
"$BT/d8" --lib "$SDK/platforms/android-34/android.jar" --min-api 21 \
  --output "$BUILD" $(find "$BUILD/classes" -name "*.class")
(cd "$BUILD" && zip -q app-unsigned.apk classes.dex)
"$BT/zipalign" -f -p 4 "$BUILD/app-unsigned.apk" "$BUILD/app-aligned.apk"
if [ ! -f "$BUILD/debug.keystore" ]; then
  keytool -genkeypair -keystore "$BUILD/debug.keystore" -storepass android \
    -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 \
    -validity 10000 -dname "CN=Android Debug,O=Android,C=US" >/dev/null 2>&1
fi
"$BT/apksigner" sign --ks "$BUILD/debug.keystore" --ks-pass pass:android \
  --key-pass pass:android --out "$BUILD/app-debug.apk" "$BUILD/app-aligned.apk"
"$BT/apksigner" verify "$BUILD/app-debug.apk"
cp "$BUILD/app-debug.apk" "$PROJ/../VirtualOffice3D-debug.apk"
echo "APK jadi: $PROJ/../VirtualOffice3D-debug.apk"
ls -l "$PROJ/../VirtualOffice3D-debug.apk"
sha256sum "$PROJ/../VirtualOffice3D-debug.apk"

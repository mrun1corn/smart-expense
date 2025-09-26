#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ANDROID_DIR="$ROOT_DIR/android"
ENV_FILE="$ROOT_DIR/.env"
LOCAL_SDK_DIR="$ROOT_DIR/.android-sdk"

cyan() { printf '\033[36m%s\033[0m\n' "$*"; }
green() { printf '\033[32m%s\033[0m\n' "$*"; }
yellow() { printf '\033[33m%s\033[0m\n' "$*"; }
red()   { printf '\033[31m%s\033[0m\n' "$*"; }

separator() { printf '\n%s\n' "========================================"; }

separator
cyan "ExpenseTracker — Android APK Builder"
separator

# -----------------------------------------------------------------------------
# 1. prerequisites
# -----------------------------------------------------------------------------
if ! command -v node >/dev/null 2>&1; then
  red "Node.js (>=18) is required."; exit 1
fi
if ! command -v java >/dev/null 2>&1; then
  red "Java (JDK 17) is required."; exit 1
fi
JAVA_VER="$(java -version 2>&1 | head -n1 | sed -E 's/.*"([0-9]+)\..*/\1/')"
if [ "${JAVA_VER:-0}" -lt 17 ]; then
  yellow "Detected Java ${JAVA_VER}. JDK 17+ is recommended."
fi

# -----------------------------------------------------------------------------
# 2. ensure .env has Expo public vars
# -----------------------------------------------------------------------------
DEFAULT_API_BASE=${EXPO_PUBLIC_API_BASE:-"http://10.0.2.2:4000/api"}
DEFAULT_APP_NAME=${EXPO_PUBLIC_APP_NAME:-"ExpenseTracker"}
if [ ! -f "$ENV_FILE" ]; then
  cat <<ENV >"$ENV_FILE"
EXPO_PUBLIC_API_BASE=$DEFAULT_API_BASE
EXPO_PUBLIC_APP_NAME=$DEFAULT_APP_NAME
ENV
  green ".env created with defaults"
else
  TMP_ENV="$(mktemp)"
  awk '!/^EXPO_PUBLIC_API_BASE=/ && !/^EXPO_PUBLIC_APP_NAME=/' "$ENV_FILE" >"$TMP_ENV"
  echo "EXPO_PUBLIC_API_BASE=${DEFAULT_API_BASE}" >>"$TMP_ENV"
  echo "EXPO_PUBLIC_APP_NAME=${DEFAULT_APP_NAME}" >>"$TMP_ENV"
  cat "$TMP_ENV" >"$ENV_FILE"
  rm -f "$TMP_ENV"
fi

# -----------------------------------------------------------------------------
# 3. install npm deps if missing
# -----------------------------------------------------------------------------
if [ ! -d "$ROOT_DIR/node_modules" ]; then
  cyan "Installing npm dependencies"
  (cd "$ROOT_DIR" && npm install)
fi

# -----------------------------------------------------------------------------
# 4. ensure native android directory exists
# -----------------------------------------------------------------------------
if [ ! -d "$ANDROID_DIR" ]; then
  cyan "Running expo prebuild for Android"
  (cd "$ROOT_DIR" && CI=1 npx expo prebuild --platform android)
fi

# -----------------------------------------------------------------------------
# 5. resolve Android SDK (download if necessary)
# -----------------------------------------------------------------------------
resolve_sdk() {
  if [ -n "${ANDROID_HOME:-}" ]; then
    echo "$ANDROID_HOME"; return 0
  fi
  if [ -n "${ANDROID_SDK_ROOT:-}" ]; then
    echo "$ANDROID_SDK_ROOT"; return 0
  fi
  if [ -d "$LOCAL_SDK_DIR" ]; then
    echo "$LOCAL_SDK_DIR"; return 0
  fi
  return 1
}

install_sdk_packages() {
  local sdk_path="$1"
  export ANDROID_HOME="$sdk_path"
  export ANDROID_SDK_ROOT="$sdk_path"
  export PATH="$sdk_path/platform-tools:$sdk_path/emulator:$sdk_path/cmdline-tools/latest/bin:$sdk_path/cmdline-tools/bin:$sdk_path/cmake/3.22.1/bin:$PATH"

  if ! command -v sdkmanager >/dev/null 2>&1; then
    red "sdkmanager not found in $sdk_path"; exit 1
  fi

  yes | sdkmanager --licenses >/dev/null 2>&1 || true
  sdkmanager \
    "platform-tools" \
    "build-tools;36.0.0" \
    "platforms;android-36" \
    "cmake;3.22.1" \
    "ndk;27.1.12297006" >/dev/null

  if [ -d "$sdk_path/cmake/3.22.1/bin" ]; then
    export PATH="$sdk_path/cmake/3.22.1/bin:$PATH"
  fi
}

SDK_PATH="$(resolve_sdk || true)"
if [ -n "$SDK_PATH" ] && [ ! -d "$SDK_PATH" ]; then
  yellow "Configured Android SDK path ($SDK_PATH) does not exist. Falling back to local installation."
  SDK_PATH=""
fi

if [ -z "$SDK_PATH" ]; then
  cyan "Downloading Android command-line tools into $LOCAL_SDK_DIR"
  rm -rf "$LOCAL_SDK_DIR/cmdline-tools"
  mkdir -p "$LOCAL_SDK_DIR/cmdline-tools"
  TMP_ZIP="$(mktemp)"
  curl -fsSL -o "$TMP_ZIP" https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip
  unzip -qo "$TMP_ZIP" -d "$LOCAL_SDK_DIR/cmdline-tools"
  rm -f "$TMP_ZIP"
  mv "$LOCAL_SDK_DIR/cmdline-tools/cmdline-tools" "$LOCAL_SDK_DIR/cmdline-tools/latest"
  SDK_PATH="$LOCAL_SDK_DIR"
fi

install_sdk_packages "$SDK_PATH"

if ! command -v ninja >/dev/null 2>&1; then
  if [ -x "$(command -v apt-get || true)" ]; then
    sudo apt-get update -y && sudo apt-get install -y ninja-build
  fi
fi

if ! command -v ninja >/dev/null 2>&1 && [ -f "$SDK_PATH/cmake/3.22.1/bin/ninja" ]; then
  export PATH="$SDK_PATH/cmake/3.22.1/bin:$PATH"
fi

if ! command -v ninja >/dev/null 2>&1; then
  yellow "Ninja not found on PATH; CMake may install its own copy but ensure one is available."
fi

mkdir -p "$ANDROID_DIR"
echo "sdk.dir=$SDK_PATH" >"$ANDROID_DIR/local.properties"

yellow "Using Android SDK at: $SDK_PATH"

# -----------------------------------------------------------------------------
# 6. choose build type
# -----------------------------------------------------------------------------
BUILD_TYPE=${1:-}
if [[ "$BUILD_TYPE" != "debug" && "$BUILD_TYPE" != "release" ]]; then
  read -rp "Build type [debug/release] (default release): " INPUT || true
  BUILD_TYPE=${INPUT:-release}
fi
BUILD_TYPE=${BUILD_TYPE,,}
if [[ "$BUILD_TYPE" != "debug" && "$BUILD_TYPE" != "release" ]]; then
  BUILD_TYPE="release"
fi

# ensure NODE_ENV for expo gradle tasks
export NODE_ENV=${NODE_ENV:-production}

# -----------------------------------------------------------------------------
# 7. assemble APK
# -----------------------------------------------------------------------------
if [ "$BUILD_TYPE" = "debug" ]; then
  cyan "Assembling debug APK"
  (cd "$ANDROID_DIR" && ./gradlew assembleDebug -x lint -x test)
  APK_PATH="$ANDROID_DIR/app/build/outputs/apk/debug/app-debug.apk"
else
  cyan "Assembling release APK"
  (cd "$ANDROID_DIR" && ./gradlew assembleRelease -x lint -x test)
  APK_PATH="$ANDROID_DIR/app/build/outputs/apk/release/app-release.apk"
fi

separator
if [ -f "$APK_PATH" ]; then
  green "Build complete: $APK_PATH"
  yellow "Install with: adb install -r \"$APK_PATH\""
else
  red "Expected APK not found at $APK_PATH"
  exit 1
fi

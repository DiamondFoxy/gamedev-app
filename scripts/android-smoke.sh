#!/usr/bin/env bash
set -euo pipefail
mkdir -p proof
apk="$(find android-bundles -name 'app_*.apk' ! -name '*-debug.apk' ! -name '*_*_*.apk' -print -quit)"
if [ -z "$apk" ]; then apk="$(find android-bundles -name '*-debug.apk' -print -quit)"; fi
test -n "$apk"
aapt="$(find "$ANDROID_HOME/build-tools" -type f -name aapt | sort -V | tail -1)"
test -x "$aapt"
metadata="$("$aapt" dump badging "$apk")"
package="$(sed -n "s/^package: name='\([^']*\)'.*/\1/p" <<<"$metadata")"
activity="$(sed -n "s/^launchable-activity: name='\([^']*\)'.*/\1/p" <<<"$metadata")"
test -n "$package"
test -n "$activity"
adb install "$apk"
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell am start -W -n "$package/$activity"
for attempt in {1..50}; do
  if adb shell dumpsys activity activities | grep -E '(mResumedActivity|topResumedActivity)' | grep -F "$package/"; then
    if adb shell uiautomator dump /sdcard/gamedev-window.xml >/dev/null &&
       adb shell cat /sdcard/gamedev-window.xml | grep -Eq '(Welcome|Tutorials|Try it now|Search the app|Continue as guest|Create the first admin account)'; then
      adb exec-out screencap -p > proof/android-api34.png
      test -s proof/android-api34.png
      exit 0
    fi
  fi
  sleep 1
done
adb exec-out screencap -p > proof/android-not-ready.png || true
adb shell cat /sdcard/gamedev-window.xml > proof/window.xml || true
adb shell dumpsys activity activities > proof/activities.txt || true
pid="$(adb shell pidof -s "$package" | tr -d '\r')"
if [ -n "$pid" ]; then
  adb logcat -d --pid="$pid" > proof/app-logcat.txt || true
fi
adb logcat -d -t 120
exit 1

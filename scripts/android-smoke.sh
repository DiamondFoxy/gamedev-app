#!/usr/bin/env bash
set -euo pipefail
mkdir -p proof

dump() {
  adb shell uiautomator dump /sdcard/gamedev-window.xml >/dev/null 2>&1 || true
  adb shell cat /sdcard/gamedev-window.xml
}
# Taps the first on-screen element whose text or description matches.
tap() {
  local bounds
  bounds="$(dump | grep -oE "(text|content-desc)=\"$1\"[^>]*bounds=\"\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]\"" | head -1 | grep -oE '[0-9]+' | tail -4 | tr '\n' ' ')"
  [ -n "$bounds" ] || return 1
  read -r x1 y1 x2 y2 <<<"$bounds"
  # Android lists elements scrolled out of view too: only tap visible ones.
  local height
  height="$(adb shell wm size | grep -oE '[0-9]+$' | tail -1)"
  # On a page, the bottom navigation bar covers the last ~90 px, so page
  # buttons there are hidden; dialogs and the bar itself are not affected.
  local floor=$((height - 8))
  case "$1" in "Start chapter"*) floor=$((height - 90)) ;; esac
  if [ $(((y1 + y2) / 2)) -ge "$floor" ] || [ "$y2" -le 0 ]; then return 1; fi
  adb shell input tap $(((x1 + x2) / 2)) $(((y1 + y2) / 2))
}
wait_for() {
  for _ in {1..30}; do
    if dump | grep -Eq "$1"; then return 0; fi
    sleep 1
  done
  echo "Did not find: $1"
  return 1
}
# Opens Chapters from the app menu, then a chapter, and checks the new layout.
check_chapters() {
  # On any failure keep what the screen showed, for the proof artifact.
  trap 'adb exec-out screencap -p > proof/chapters-failed.png || true; dump > proof/chapters-failed.xml || true; echo "Chapters check failed at line $LINENO"' ERR
  set -o errtrace
  # A fresh install opens the first-account dialog; on a small screen its
  # "Continue as guest" link is below the fold, so scroll the dialog first.
  for _ in 1 2 3 4; do
    if tap "Continue as guest"; then break; fi
    adb shell input swipe 160 520 160 160 300
    sleep 1
  done
  sleep 2
  tap "Skip guide" || true
  sleep 1
  if ! tap "Chapters"; then echo "Chapters not on screen, opening More"; tap "More"; sleep 2; tap "Chapters"; fi
  wait_for 'Chapter 1'
  wait_for 'Your first 2D game'
  adb exec-out screencap -p > proof/android-chapters.png
  for _ in 1 2 3 4 5; do
    if tap "Start chapter[^\"]*"; then break; fi
    adb shell input swipe 160 500 160 200 300
    sleep 1
  done
  wait_for 'Game idea and loop'
  wait_for 'Unity 6 LTS'
  wait_for 'WHAT TO DO'
  adb exec-out screencap -p > proof/android-chapter-section.png
  echo "Chapters, sections and the engine menu open on Android"
}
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
# The web files (pictures included) are compiled into the native library,
# so they are checked by opening Chapters below, not by listing the APK.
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
      check_chapters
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

# Verify report, 2026-12-30 night EST

## Passed locally

- Node tests 5 of 5: CRC32 vector cbf43926, BPS round trip, BPS mismatch
  blocked, IPS normal plus RLE, self-test pass.
- Real patch proof in JavaScript: exact Emerald CRC32 1f1c08fb,
  16,777,216 bytes, Demoted BPS applied, output CRC32 b33a4816,
  33,554,432 bytes.
- Favicon present: favicon.ico, favicon.svg, assets/favicon-16x16.png,
  assets/favicon-32x32.png, assets/apple-touch-icon.png,
  assets/icon-512.png, wired into index.html, Electron, and Android
  launcher icon step in Actions.

## Repository and release

Filled in after live deploy read-backs. APK and desktop assets come from
the Build APK and Desktop GitHub Actions workflow on the v0.1.0 tag.
A release is not claimed until its assets are listed live.

## Release v0.1.2 live proof, Dec 30 2026 night EST
- Build APK and Desktop run 52887577081: test, desktop-linux, android-apk, desktop-windows, release all success.
- Release https://github.com/MuseAiBot/MuseAi-GBA-Patcher/releases/tag/v0.1.2
- MuseAi-GBA-Patcher.apk 4,118,043 bytes
- MuseAi.GBA.Patcher-0.1.2.AppImage 112,632,011 bytes
- MuseAi.GBA.Patcher.Setup.0.1.2.exe 85,787,920 bytes
- Pages https://museaibot.github.io/MuseAi-GBA-Patcher/ HTTP 200, favicon.ico HTTP 200, 16,771 bytes.
- Install proof on a real Android device and Windows machine still pending.

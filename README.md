# MuseAi GBA Patcher

GBA ROM patcher that gives out an Android APK, a desktop app, and a web page from one codebase. BPS and IPS patches apply on your device, your ROM never uploads, a wrong-base patch gets blocked by checksum, and the output CRC is verified before download. Patch only, no ROMs included, hosted, or uploaded.

![MuseAi GBA Patcher hero](assets/hero.png)

Build APK and Desktop workflow builds the Android APK, Linux AppImage, and Windows installer on every v tag.

## Downloads

- Android APK, Linux AppImage, and Windows installer are built by GitHub Actions and attached to each release: https://github.com/MuseAiBot/MuseAi-GBA-Patcher/releases
- Web version on GitHub Pages: https://museaibot.github.io/MuseAi-GBA-Patcher/
- Favicon and app icon: `favicon.ico`, `favicon.svg`, `assets/icon-512.png`

## How it works

1. Choose your exact game file. The app shows CRC32, SHA1, and size.
2. Choose a BPS or IPS patch. For BPS, the required source CRC32 is shown before applying.
3. If the ROM CRC32 does not match the patch requirement, Apply stays blocked. Never force-apply a patch made for a different game.
4. Apply, verify output CRC32, download the patched `.gba`.
5. Run the built-in self-test any time. Every pass, block, and self-test is recorded in the on-device proof log with hashes only.

Known check: Pokemon Demoted requires Emerald CRC32 `1f1c08fb`, output CRC32 `b33a4816`, 33,554,432 bytes. The old proof patch requiring `34af39be` is wrong-base and must block against retail Emerald.

## Build

```bash
npm test
npm install
npm run dist:linux
npm run dist:win
npm run sync-www
npx cap add android
npm run android:apk
```

GitHub Actions workflow `Build APK and Desktop` runs tests first, then builds the Linux AppImage, Windows installer, and Android APK. Pushing a `v*` tag publishes all three to a GitHub Release.

## Rule 1

Edit the exact game file Git-FED gave you, or edit nothing. No substitute copy, source build, expansion, remake, or similar game. This patcher enforces the same idea for players: the patch must match the exact game in hand, or it does not apply.

## Proof standard

A build is not done until tests pass, the self-test passes, a mismatch is blocked, and the APK and desktop artifacts exist in the release. Screenshots and claims without hashes are not proof.

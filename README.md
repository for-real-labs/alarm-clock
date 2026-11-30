# Coffee Rollcall

Free iPhone alarm clock built with Expo SDK 57, React Native, AlarmKit and Apple Vision. Requires iOS 26 or newer. One-time and daily alarms use a chime or a downloaded ElevenLabs voice. The coffee check uses the live camera and processes photos on the phone.

Use Node 22.13+ LTS. Run `npm ci`, `npm run typecheck` and `npm test`. A native build with Xcode 26.4+ is required. Build with `npm run build:ios` and submit with `npm run submit:ios`. EAS Update uses a fingerprint runtime and the production channel. Native changes require a new binary.

The Railway service in `server/` keeps the ElevenLabs key server-side. Set `ELEVENLABS_API_KEY` in Railway. Generation accepts the listed standard voices and up to 120 characters. Pre-generated sounds work offline. Spotify alarm playback requires written approval from Spotify. Celebrity voices from the Iconic Marketplace require separate licenses.

[Expo project](https://expo.dev/accounts/jjohnson5253/projects/alarm-clock) · [App Store Connect](https://appstoreconnect.apple.com/apps/6840880774/distribution) · [Support and privacy](https://for-real-labs.github.io/alarm-clock/)

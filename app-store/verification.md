# Build 3 verification

Apple validated the signed 1.0.0 archive for `com.forreallabs.coffeerollcall`. Its minimum OS is iOS 26.0. The archive contains the bundled chime, the CoffeeCheckIntent metadata, an embedded JavaScript bundle, and the production EAS Update channel configuration. The archive digest and Expo runtime fingerprint are in release-status.json.

The release configuration ran on an iPhone 17 Pro Max simulator. Native UI checks covered alarm authorization, saving an alarm, persistence after terminating and relaunching, selecting a standard voice and validation of an empty message. Three 1320 × 2868 native screenshots were delivered to Apple. [Passing native run](https://github.com/for-real-labs/alarm-clock/actions/runs/46376716058)

The live speech service returned a 22,050 Hz mono PCM WAV. Apple Vision on the Mac classified the standard scikit-image coffee photo as coffee and cup. It rejected the astronaut control. A physical iPhone lock-screen, speaker and live-camera dismissal sequence still needs a device test.

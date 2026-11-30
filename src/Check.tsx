import React, { useRef, useState } from "react";
import { Alert, Linking, Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { clock } from "./clock";
import { Button, message, s } from "./ui";
export function Check({ id, done }: { id: string; done: () => void }) {
  const [permission, request] = useCameraPermissions(),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(
    "Point the camera at your cup with the coffee visible."
  );
  const camera = useRef<CameraView>(null);
  async function check() {
    if (busy || !ready) return;
    setBusy(true);
    try {
      const photo = await camera.current?.takePictureAsync({
        quality: 0.65,
        shutterSound: false,
      });
      if (!photo) throw new Error("Couldn’t take a photo. Try again.");
      if (await clock.check(id, photo.uri)) {
        done();
        return;
      }
      setFeedback(
        "Coffee didn’t come into view. Try a closer photo from above."
      );
    } catch (e) {
      Alert.alert("Photo check", message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={[s.body, { flex: 1, paddingTop: 20 }]}>
      <Text style={s.title}>Coffee check</Text>
      <Text accessibilityLiveRegion="polite" style={s.small}>
        {feedback}
      </Text>
      {permission?.granted ? (
        <>
          <View
            style={{
              flex: 1,
              borderRadius: 16,
              overflow: "hidden",
              backgroundColor: "#222",
            }}
          >
            <CameraView
              ref={camera}
              facing="back"
              mode="picture"
              onCameraReady={() => setReady(true)}
              onMountError={() =>
                setFeedback(
                  "Camera unavailable. Check camera access and reopen the app."
                )
              }
              style={{ flex: 1 }}
            />
          </View>
          <Button
            onPress={() => void check()}
            busy={busy}
            disabled={!ready}
            title="Photograph coffee"
          />
        </>
      ) : (
        <Button
          title="Allow camera"
          onPress={() => {
            if (permission?.canAskAgain === false) void Linking.openSettings();
            else void request();
          }}
        />
      )}
    </View>
  );
}

import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useCameraPermissions } from "expo-camera";
import { clock } from "./clock";
import { blue, Button, Choice, ink, message, s } from "./ui";
import voices from "../server/voices.json";
export function Editor({
  back,
  saved,
}: {
  back: () => void;
  saved: () => void;
}) {
  const [time, setTime] = useState(() => {
    const d = new Date();
    d.setHours(7, 0, 0, 0);
    return d;
  });
  const [repeat, setRepeat] = useState("Once"),
    [sound, setSound] = useState("Chime");
  const [text, setText] = useState(""),
    [voice, setVoice] = useState(voices[0]),
    [busy, setBusy] = useState("");
  const [permission, request] = useCameraPermissions();
  const [clip, setClip] = useState<{ key: string; name: string } | null>(null);
  async function save() {
    if (busy) return;
    setBusy("Saving");
    try {
      const p = permission?.granted ? permission : await request();
      if (!p.granted) {
        Alert.alert(
          "Camera access needed",
          "Allow the camera to check your coffee when the alarm rings.",
          [
            { text: "Cancel" },
            { text: "Settings", onPress: () => void Linking.openSettings() },
          ]
        );
        return;
      }
      let name = "chime.wav";
      if (sound === "Voice") {
        const key = voice.id + "|" + text.trim();
        setBusy("Creating voice");
        name =
          clip?.key === key
            ? clip.name
            : await clock.generate(voice.id, text.trim());
        setClip({ key, name });
      }
      setBusy("Saving");
      await clock.add(
        time.getHours(),
        time.getMinutes(),
        repeat === "Daily",
        name,
        sound === "Voice" ? voice.name : "Chime"
      );
      saved();
    } catch (e) {
      Alert.alert("Couldn’t save alarm", message(e), [
        { text: "OK" },
        { text: "Settings", onPress: () => void Linking.openSettings() },
      ]);
    } finally {
      setBusy("");
    }
  }
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.body}
      >
        <Pressable
          onPress={back}
          disabled={!!busy}
          accessibilityRole="button"
          style={{ alignSelf: "flex-start", paddingVertical: 10 }}
        >
          <Text style={[s.label, { color: blue }]}>‹ Alarms</Text>
        </Pressable>
        <Text style={s.title}>New alarm</Text>
        <DateTimePicker
          value={time}
          mode="time"
          display="spinner"
          themeVariant="light"
          textColor={ink}
          onChange={(_, d) => {
            if (d) setTime(d);
          }}
          style={{ alignSelf: "center", height: 156 }}
        />
        <Text style={s.label}>Repeat</Text>
        <Choice items={["Once", "Daily"]} value={repeat} onChange={setRepeat} />
        <Text style={s.label}>Alarm sound</Text>
        <Choice items={["Chime", "Voice"]} value={sound} onChange={setSound} />
        {sound === "Voice" && (
          <>
            <Text style={s.sub}>Choose a voice</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {voices.map((v) => (
                <Pressable
                  key={v.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: v.id === voice.id }}
                  onPress={() => setVoice(v)}
                  style={{
                    borderWidth: 1,
                    borderColor: v.id === voice.id ? blue : "#C6C6BE",
                    padding: 10,
                    borderRadius: 9,
                    width: "48%",
                    backgroundColor:
                      v.id === voice.id ? "#E9ECFA" : "transparent",
                  }}
                >
                  <Text style={s.label}>{v.name}</Text>
                  <Text style={s.small}>{v.style}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={s.label}>Wake-up message</Text>
            <TextInput
              accessibilityLabel="Wake-up message"
              multiline
              maxLength={120}
              value={text}
              onChangeText={setText}
              style={s.input}
              placeholder="Morning. Your coffee is calling."
              placeholderTextColor="#77796E"
            />
            <Text style={s.small}>
              Saving sends this text to ElevenLabs to create your alarm sound.
            </Text>
          </>
        )}
        <Button
          title={
            busy ||
            (sound === "Voice" ? "Generate voice and save" : "Save alarm")
          }
          onPress={() => void save()}
          busy={!!busy}
          disabled={sound === "Voice" && !text.trim()}
        />
        {!!busy && (
          <Text accessibilityLiveRegion="polite" style={s.small}>
            {busy}…
          </Text>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

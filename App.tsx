import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  AppState,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  useFonts,
  DMSans_400Regular,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";
import { DMSerifText_400Regular } from "@expo-google-fonts/dm-serif-text";
import { Alarm, clock, formatTime, nextRing } from "./src/clock";
import { blue, Button, ink, message, paper, s, typography } from "./src/ui";
import { Editor } from "./src/Editor";
import { Check } from "./src/Check";
function Main() {
  const [alarms, setAlarms] = useState<Alarm[]>([]),
    [editor, setEditor] = useState(false),
    [active, setActive] = useState<string | null>(null);
  const [done, setDone] = useState(false),
    [ready, setReady] = useState(false),
    [err, setErr] = useState("");
  const polling = useRef(false);
  const refresh = useCallback(async () => {
    if (polling.current) return;
    polling.current = true;
    try {
      setAlarms(await clock.list());
      setActive(await clock.active());
      setReady(true);
      setErr("");
    } catch (e) {
      setErr(message(e));
    } finally {
      polling.current = false;
    }
  }, []);
  useEffect(() => {
    void refresh();
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void refresh();
    }, 1500);
    const sub = AppState.addEventListener("change", (v) => {
      if (v === "active") void refresh();
    });
    function link(url: string | null) {
      if (url === "coffeerollcall://new") {
        setEditor(true);
        setDone(false);
      }
    }
    void Linking.getInitialURL().then(link);
    const links = Linking.addEventListener("url", ({ url }) => link(url));
    return () => {
      clearInterval(timer);
      sub.remove();
      links.remove();
    };
  }, [refresh]);
  async function change(item: Alarm, action: "enable" | "disable" | "delete") {
    try {
      await clock.change(item.id, action);
      await refresh();
    } catch (e) {
      Alert.alert("Alarm", message(e));
    }
  }
  const upcoming = alarms
    .filter((a) => a.enabled)
    .sort((a, b) => nextRing(a) - nextRing(b))[0];
  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="dark-content" />
      {active ? (
        <Check
          key={active}
          id={active}
          done={() => {
            setActive(null);
            setDone(true);
            setEditor(false);
            void refresh();
          }}
        />
      ) : editor ? (
        <Editor
          back={() => setEditor(false)}
          saved={() => {
            setEditor(false);
            setDone(false);
            void refresh();
          }}
        />
      ) : (
        <ScrollView contentContainerStyle={[s.body, { paddingTop: 12 }]}>
          <Text accessibilityRole="header" style={s.title}>
            Coffee Rollcall
          </Text>
          <View
            style={{
              borderRadius: 16,
              overflow: "hidden",
              backgroundColor: "#142A4A",
            }}
          >
            <Image
              source={require("./assets/coffee.jpg")}
              accessibilityLabel="A sunlit cup of coffee"
              resizeMode="cover"
              style={{ width: "100%", height: 190 }}
            />
            <View
              style={{
                backgroundColor: blue,
                paddingHorizontal: 19,
                paddingVertical: 15,
                gap: 4,
              }}
            >
              <Text
                style={{
                  color: "#E0E4FF",
                  fontFamily: typography.bold,
                  fontSize: 14,
                }}
              >
                {done
                  ? "Coffee checked"
                  : upcoming
                  ? "Next alarm"
                  : "Your wake-up call"}
              </Text>
              <Text
                style={{
                  fontFamily: typography.serif,
                  fontSize: upcoming ? 43 : 32,
                  lineHeight: upcoming ? 50 : 40,
                  color: paper,
                }}
              >
                {done
                  ? "Good morning."
                  : upcoming
                  ? formatTime(upcoming.hour, upcoming.minute)
                  : "Coffee first."}
              </Text>
            </View>
          </View>
          <View style={s.row}>
            <Text style={s.sub}>Alarms</Text>
            <Text style={s.small}>
              {alarms.filter((a) => a.enabled).length} on
            </Text>
          </View>
          {err ? (
            <Text accessibilityLiveRegion="polite" style={s.small}>
              {err}
            </Text>
          ) : ready && alarms.length === 0 ? (
            <Text style={s.small}>
              Set an alarm, then photograph your coffee when it rings.
            </Text>
          ) : null}
          {alarms.map((a) => (
            <View style={[s.row, s.line]} key={a.id}>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontFamily: typography.serif,
                    fontSize: 35,
                    color: a.enabled ? ink : "#656971",
                  }}
                >
                  {formatTime(a.hour, a.minute)}
                </Text>
                <Text style={s.small}>
                  {a.daily ? "Daily" : "Once"} · {a.voice}
                </Text>
              </View>
              <Pressable
                accessibilityLabel={
                  "Delete " + formatTime(a.hour, a.minute) + " alarm"
                }
                accessibilityRole="button"
                hitSlop={5}
                onPress={() =>
                  Alert.alert("Delete alarm?", formatTime(a.hour, a.minute), [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Delete",
                      style: "destructive",
                      onPress: () => void change(a, "delete"),
                    },
                  ])
                }
                style={{ padding: 9 }}
              >
                <Text style={s.small}>Delete</Text>
              </Pressable>
              <Switch
                accessibilityLabel={
                  "Enable " + formatTime(a.hour, a.minute) + " alarm"
                }
                value={a.enabled}
                trackColor={{ true: blue }}
                onValueChange={(v) => void change(a, v ? "enable" : "disable")}
              />
            </View>
          ))}
          <Button
            title="＋  New alarm"
            onPress={() => {
              setDone(false);
              setEditor(true);
            }}
          />
          <Pressable
            accessibilityRole="link"
            onPress={() =>
              void Linking.openURL(
                "https://for-real-labs.github.io/alarm-clock/#privacy"
              )
            }
            style={{ alignSelf: "center", padding: 8 }}
          >
            <Text style={s.small}>Privacy &amp; support</Text>
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
export default function App() {
  const [loaded, error] = useFonts({
    DMSans_400Regular,
    DMSans_700Bold,
    DMSerifText_400Regular,
  });
  return (
    <SafeAreaProvider>
      {loaded || error ? <Main /> : <View style={s.root} />}
    </SafeAreaProvider>
  );
}

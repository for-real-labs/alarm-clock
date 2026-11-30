import React from "react";
import {
  Pressable,
  Text,
  StyleSheet,
  View,
  ActivityIndicator,
} from "react-native";
export const blue = "#293FAC",
  paper = "#F8F5EA",
  ink = "#172144",
  muted = "#555A67";
export const typography = {
  serif: "DMSerifText_400Regular",
  sans: "DMSans_400Regular",
  bold: "DMSans_700Bold",
};
export const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: paper },
  body: { paddingHorizontal: 22, paddingBottom: 26, gap: 18 },
  title: {
    fontFamily: typography.serif,
    fontSize: 41,
    lineHeight: 49,
    letterSpacing: -1.4,
    color: ink,
  },
  sub: {
    fontFamily: typography.serif,
    fontSize: 29,
    letterSpacing: -0.6,
    color: ink,
  },
  small: {
    fontFamily: typography.sans,
    color: muted,
    fontSize: 15,
    lineHeight: 21,
  },
  label: { fontFamily: typography.bold, color: ink, fontSize: 16 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  line: { borderTopWidth: 1, borderColor: "#CACABF", paddingVertical: 14 },
  input: {
    borderWidth: 1,
    borderColor: "#A8ABAB",
    borderRadius: 9,
    padding: 12,
    fontFamily: typography.sans,
    color: ink,
    fontSize: 17,
    minHeight: 74,
    backgroundColor: "#FFFDF5",
  },
});
export function Button({
  title,
  onPress,
  secondary = false,
  busy = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  busy?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 52,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 17,
        borderRadius: 10,
        backgroundColor: secondary ? "#EBE9DA" : blue,
        opacity: disabled ? 0.55 : pressed ? 0.8 : 1,
      })}
    >
      {busy ? (
        <ActivityIndicator color={secondary ? blue : "white"} />
      ) : (
        <Text
          style={{
            fontFamily: typography.bold,
            fontSize: 17,
            color: secondary ? ink : "white",
          }}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}
export function Choice({
  items,
  value,
  onChange,
}: {
  items: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        padding: 4,
        borderRadius: 11,
        backgroundColor: "#E8E6DA",
        gap: 4,
      }}
    >
      {items.map((item) => (
        <Pressable
          key={item}
          accessibilityRole="button"
          accessibilityState={{ selected: item === value }}
          onPress={() => onChange(item)}
          style={{
            backgroundColor: item === value ? paper : "transparent",
            padding: 11,
            alignItems: "center",
            borderRadius: 8,
            flex: 1,
          }}
        >
          <Text style={[s.label, { color: item === value ? blue : muted }]}>
            {item}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export function message(e: unknown) {
  return e instanceof Error ? e.message : "Please try again.";
}

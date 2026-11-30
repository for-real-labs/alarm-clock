import { readFileSync } from "node:fs";
export const voices = JSON.parse(
  readFileSync(new URL("./voices.json", import.meta.url))
);
export function validate(input) {
  const text = typeof input?.text === "string" ? input.text.trim() : "";
  return text.length >= 1 &&
    text.length <= 120 &&
    voices.some((v) => v.id === input.voice)
    ? { text, voice: input.voice }
    : null;
}
export function wave(pcm) {
  if (!pcm.length || pcm.length % 2 || pcm.length > 22050 * 2 * 29) {
    throw new Error("Voice clip outside the supported duration");
  }
  const header = Buffer.alloc(44);
  header.write("RIFF");
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(22050, 24);
  header.writeUInt32LE(44100, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

import test from "node:test";
import assert from "node:assert/strict";
import { validate, wave, voices } from "./voice.mjs";
test("only catalogued voices and bounded, nonempty scripts are accepted", () => {
  const voice = voices[0].id;
  assert.deepEqual(validate({ voice, text: " Wake up! " }), {
    voice,
    text: "Wake up!",
  });
  for (const text of ["", "  ", "a".repeat(121), null])
    assert.equal(validate({ voice, text }), null);
  assert.equal(validate({ voice: "unknown", text: "hello" }), null);
});
test("alarm audio is signed 16-bit mono PCM in a bounded WAV container", () => {
  const pcm = Buffer.alloc(44100),
    audio = wave(pcm);
  assert.equal(audio.readUInt32LE(24), 22050);
  assert.equal(audio.readUInt32LE(40), pcm.length);
  assert.deepEqual(audio.subarray(44), pcm);
  for (const bad of [
    Buffer.alloc(0),
    Buffer.alloc(3),
    Buffer.alloc(44100 * 30),
  ])
    assert.throws(() => wave(bad));
});

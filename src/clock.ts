import { requireNativeModule } from "expo";
export type Alarm = {
  id: string;
  hour: number;
  minute: number;
  daily: boolean;
  sound: string;
  voice: string;
  enabled: boolean;
  time: number;
};
export const clock = requireNativeModule<{
  list(): Promise<Alarm[]>;
  add(
    hour: number,
    minute: number,
    daily: boolean,
    sound: string,
    voice: string
  ): Promise<void>;
  change(id: string, action: "enable" | "disable" | "delete"): Promise<void>;
  active(): Promise<string | null>;
  generate(voice: string, text: string): Promise<string>;
  check(id: string, uri: string): Promise<boolean>;
}>("Morning");
export function formatTime(hour: number, minute: number) {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}
export function nextRing(item: Alarm) {
  if (!item.daily) return item.time;
  const date = new Date();
  date.setHours(item.hour, item.minute, 0, 0);
  if (date.getTime() <= Date.now()) date.setDate(date.getDate() + 1);
  return date.getTime();
}

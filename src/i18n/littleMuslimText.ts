import React from "react";
import i18next from "i18next";
import keys from "./littleMuslimTextKeys.json";

/** Translate interface and teaching labels while retaining Arabic recitation texts. */
export function littleMuslimText(
  text: string,
  values: Record<string, unknown> = {}
): string {
  const key = (keys as Record<string, string>)[text];
  if (!key || !i18next.isInitialized) {
    return text.replace(/\{\{(\w+)\}\}/g, (_, name) =>
      String(values[name] ?? "")
    );
  }
  return String(i18next.t(key, { defaultValue: text, ...values }));
}

const RECITATION_FIELDS = new Set([
  "text",
  "phrase",
  "dhikrText",
  "evidence",
  "ayah",
  "verses",
  "storyDua",
  "salawatPrompt",
  "word",
  "proof",
]);

export function localizeLittleMuslimData<T>(value: T, field = ""): T {
  if (RECITATION_FIELDS.has(field) || React.isValidElement(value)) return value;
  if (typeof value === "string") return littleMuslimText(value) as T;
  if (Array.isArray(value))
    return value.map((item) => localizeLittleMuslimData(item, field)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        localizeLittleMuslimData(item, key),
      ])
    ) as T;
  }
  return value;
}

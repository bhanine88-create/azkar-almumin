import { Capacitor } from "@capacitor/core";

export async function savePersonalAwradFile(
  filename: string,
  content: string,
  mime: "image/png" | "application/json"
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory, Encoding } = await import(
      "@capacitor/filesystem"
    );
    const { Share } = await import("@capacitor/share");
    const result = await Filesystem.writeFile({
      path: filename,
      directory: Directory.Cache,
      data: mime === "image/png" ? content.split(",")[1] : content,
      encoding: mime === "application/json" ? Encoding.UTF8 : undefined,
    });
    await Share.share({ title: filename, files: [result.uri] });
    return;
  }
  const url =
    mime === "image/png"
      ? content
      : URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  if (mime === "application/json")
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

import { Capacitor } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

/**
 * Saves a text file. On the phone: opens the share menu (save to Files / Drive,
 * send by mail, ...). In a browser: a normal download.
 * Returns false if you closed the share menu without choosing anything.
 */
export async function saveTextFile(fileName, text, mimeType = "text/csv") {
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({
      path: fileName, data: text, directory: Directory.Cache, encoding: Encoding.UTF8,
    });
    try {
      await Share.share({ title: fileName, files: [uri], dialogTitle: "Save or send your export" });
      return true;
    } catch (error) {
      if (/cancel/i.test(error?.message ?? "")) return false;
      throw error;
    }
  }

  // Web version on a phone (e.g. iPhone home screen app): the phone's share menu
  // (Save to Files, AirDrop, mail, ...). Elsewhere: a normal download.
  const file = new File([text], fileName, { type: mimeType });
  const touch = window.matchMedia?.("(pointer: coarse)").matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: fileName });
      return true;
    } catch (error) {
      if (error?.name === "AbortError") return false;
      // Sharing not allowed here: fall back to a download below.
    }
  }

  const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

"use client";

/**
 * Client-side background removal helper for full-body nominee cutout PNGs.
 * Dynamically loads `@imgly/background-removal` when available, with a graceful
 * canvas flood-fill edge-background removal fallback if offline.
 */
export async function removePhotoBackgroundToPng(file: File): Promise<File> {
  try {
    const mod = await import("@imgly/background-removal");
    const blob = await mod.removeBackground(file);
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}-cutout.png`, {
      type: "image/png",
    });
  } catch {
    // Offline fallback: soft corner-color chroma removal on Canvas 2D
    const imgUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new window.Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = imgUrl;
      });
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;
      const bgR = d[0] ?? 0;
      const bgG = d[1] ?? 0;
      const bgB = d[2] ?? 0;

      for (let i = 0; i < d.length; i += 4) {
        const dr = (d[i] ?? 0) - bgR;
        const dg = (d[i + 1] ?? 0) - bgG;
        const db = (d[i + 2] ?? 0) - bgB;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);
        if (dist < 42) {
          d[i + 3] = 0;
        } else if (dist < 68) {
          d[i + 3] = Math.round(((dist - 42) / 26) * (d[i + 3] ?? 255));
        }
      }
      ctx.putImageData(imgData, 0, 0);
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed"))), "image/png")
      );
      return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}-cutout.png`, {
        type: "image/png",
      });
    } finally {
      URL.revokeObjectURL(imgUrl);
    }
  }
}

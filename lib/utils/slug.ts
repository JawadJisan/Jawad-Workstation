/** "Master's applications" becomes "masters-applications". Bangla stays. */
export function slugify(name: string): string {
  return (
    name
      .normalize("NFC")
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60)
      .replace(/-+$/, "") || "item"
  );
}

/** Next passes "[slug]" as it is in the address, so Bangla arrives encoded. */
export function decodeParam(param: string): string {
  try {
    return decodeURIComponent(param).normalize("NFC");
  } catch {
    return param;
  }
}

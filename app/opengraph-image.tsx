import { site } from "@/content/site";
import { shareImage, shareImageSize } from "@/lib/utils/share-image";

export const alt = `${site.owner} · ${site.name}`;
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return shareImage("Portfolio and blog", "whoami");
}

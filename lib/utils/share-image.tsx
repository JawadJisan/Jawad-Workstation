import { readFileSync } from "node:fs";
import path from "node:path";

import { ImageResponse } from "next/og";

import { site } from "@/content/site";

import { themeColors } from "./theme-colors";

export const shareImageSize = { width: 1200, height: 630 };

/** The signature as a picture, because the generator can't draw our component. */
function signatureSource() {
  const file = path.join(process.cwd(), "public/brand/signature-green.svg");
  return `data:image/svg+xml;base64,${readFileSync(file).toString("base64")}`;
}

/** The picture that chat apps and social sites show next to a link. */
export function shareImage(title: string, command: string) {
  const color = themeColors();
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        backgroundColor: color("base"),
        border: `4px solid ${color("signal")}`,
      }}
    >
      <div style={{ display: "flex", fontSize: 32, color: color("neuron") }}>
        {`${site.prompt}:~$ ${command}`}
      </div>
      <div
        style={{
          display: "block",
          fontSize: 72,
          lineHeight: 1.15,
          color: color("signal"),
          lineClamp: 4,
        }}
      >
        {title}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          fontSize: 32,
          color: color("muted"),
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- not a page */}
        <img src={signatureSource()} alt="" width={430} height={130} />
        {site.name}
      </div>
    </div>,
    shareImageSize,
  );
}

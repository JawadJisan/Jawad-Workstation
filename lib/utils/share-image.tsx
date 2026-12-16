import { readFileSync } from "node:fs";
import path from "node:path";

import { ImageResponse } from "next/og";

import { site } from "@/content/site";

export const shareImageSize = { width: 1200, height: 630 };

/** The image generator can't read CSS variables, so look the colors up. */
function themeColors() {
  // Read synchronously, so the images are made once during the build.
  const css = readFileSync(path.join(process.cwd(), "app/globals.css"), "utf8");
  return (name: string) => {
    const value = css.match(new RegExp(`--color-${name}:\\s*([^;]+);`))?.[1];
    if (!value) throw new Error(`No --color-${name} in app/globals.css`);
    return value;
  };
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
      <div style={{ display: "flex", fontSize: 32, color: color("muted") }}>
        {`${site.owner} · ${site.name}`}
      </div>
    </div>,
    shareImageSize,
  );
}

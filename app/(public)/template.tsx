import { type ReactNode, ViewTransition } from "react";

/**
 * Made anew for every page, unlike a layout, so pages can leave and arrive. The
 * frame around them stays where it is. The motion is in globals.css.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      enter={{ fly: "page-fly", default: "page" }}
      exit="page"
      default="none"
    >
      <div className="flex flex-1 flex-col">{children}</div>
    </ViewTransition>
  );
}

import type { Metadata } from "next";

import { NotFoundContent } from "@/components/shell/not-found-content";

export const metadata: Metadata = { title: "404" };

/** For unknown projects, posts and tags. The public layout already adds the shell. */
export default function NotFound() {
  return <NotFoundContent />;
}

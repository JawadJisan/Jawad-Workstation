import Link from "next/link";

import { commandLinks, site } from "@/content/site";
import { listPublicProjects } from "@/server/services/public-projects";

import { ConsoleLog } from "./console-log";
import { ConsoleMotion } from "./console-motion";
import { NetworkButton } from "./network-button";

const networkLines = [
  { command: "fire", note: "send a signal" },
  { command: "grow", note: "add a cell" },
  { command: "calm", note: "silence" },
] as const;

/** What each command opens, in the words of the visitor. */
const notes: Record<string, string> = {
  whoami: "about me",
  "ls projects": "all projects",
  train: "training log",
  "ls blog": "all posts",
  cv: "one page",
  "ssh jawad": "write to me",
};

const line =
  "flex w-full cursor-pointer items-baseline justify-between gap-3 rounded-xs px-2 py-1 text-left text-text transition-colors hover:bg-surface hover:text-signal";

/**
 * The console on the right of wide screens. A native <details>, so it opens and
 * closes without JavaScript. Every command in it is a real link or button.
 */
export async function ConsoleRail() {
  const [project] = await listPublicProjects();
  const commands = commandLinks.flatMap(({ command, href }) => {
    const link = { command: command as string, href: href as string };
    if (href !== "/projects" || !project) return [link];
    const { slug } = project;
    return [link, { command: `cat ${slug}`, href: `/projects/${slug}` }];
  });

  return (
    <aside aria-label="Console" data-solid className="hidden xl:block">
      <details
        id="console"
        open
        className="group fixed inset-y-0 right-0 z-30 w-9 border-l border-line/50 bg-surface-lowest font-mono text-label-md open:w-76"
      >
        <summary className="flex h-9 cursor-pointer list-none items-center justify-center border-b border-line/50 text-label-sm text-signal group-open:justify-between group-open:px-4 hover:bg-surface [&::-webkit-details-marker]:hidden">
          <span className="hidden group-open:inline">console</span>
          <span aria-hidden="true" className="text-faint">
            <span className="group-open:hidden">&lsaquo;</span>
            <span className="hidden group-open:inline">&rsaquo;</span>
          </span>
          <span className="sr-only group-open:hidden">Open the console</span>
        </summary>
        <div className="flex h-[calc(100dvh-2.25rem)] flex-col gap-6 p-4">
          <p className="px-2 text-muted">
            <span className="text-signal">{site.prompt}:~$</span> help
          </p>
          <ul aria-label="Commands" className="flex flex-col">
            {commands.map(({ command, href }) => (
              <li key={href}>
                <Link href={href} className={line}>
                  <span>{command}</span>
                  <span className="text-faint">
                    {notes[command] ?? "a project"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <ul
            aria-label="Background"
            className="flex flex-col border-t border-line/50 pt-4"
          >
            {networkLines.map(({ command, note }) => (
              <li key={command}>
                <NetworkButton command={command} className={line}>
                  <span>{command}</span>
                  <span className="text-faint">{note}</span>
                </NetworkButton>
              </li>
            ))}
          </ul>
          <ConsoleLog />
        </div>
      </details>
      <ConsoleMotion />
    </aside>
  );
}

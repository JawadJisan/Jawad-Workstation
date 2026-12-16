import Link from "next/link";

import { Window } from "@/components/ui/window";
import { commandLinks, site } from "@/content/site";

import { Cursor } from "./cursor";

const chipTones = ["text-signal", "text-neuron"];

/**
 * The terminal's look plus clickable commands. Typed input arrives with
 * Jawad's parser, trie and ring buffer in lib/terminal/.
 */
export function HeroTerminal() {
  return (
    <Window
      dots
      title={`${site.prompt} — zsh`}
      status={
        <span className="hidden text-signal sm:inline">click a command</span>
      }
      className="animate-reveal"
    >
      <div className="flex flex-col gap-4 p-4 md:p-6">
        <div className="flex flex-col gap-2 font-mono text-label-md text-muted md:min-h-56">
          <p>
            <span className="text-signal">{site.prompt}:~$</span>{" "}
            <span className="text-text">./boot.sh</span>
          </p>
          <p className="text-neuron">
            [ok] mounted projects, blog, training-log, cv
          </p>
          <p>[ok] neural background loaded</p>
          <p className="text-signal">
            [ready] public v1 launches {site.launchDate}. pick a command below:
          </p>
        </div>
        <ul aria-label="Commands" className="flex flex-wrap gap-1">
          {commandLinks.map(({ command, href }, index) => (
            <li key={href} className="flex">
              <Link
                href={href}
                className={`rounded-xs border border-line bg-surface px-2 py-1 font-mono text-label-sm transition-colors hover:border-signal hover:text-signal ${
                  chipTones[index] ?? "text-muted"
                }`}
              >
                {command}
              </Link>
            </li>
          ))}
        </ul>
        <p
          aria-hidden="true"
          className="flex items-center gap-2 border-t border-line pt-2 font-mono text-label-md text-signal"
        >
          jawad@shell:~$ <Cursor className="h-3.5 w-2" />
        </p>
      </div>
    </Window>
  );
}

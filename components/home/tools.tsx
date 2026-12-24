import { partnersOf, toolGroups } from "@/content/tools";

import { ToolNetwork } from "./tool-network";

/** All tools. Touching one shows which others it is used with. */
export function Tools() {
  return (
    <ToolNetwork>
      {toolGroups.map((group) => (
        <div
          key={group.title}
          className="grid grid-cols-1 gap-3 border-t border-line/50 py-6 lg:grid-cols-6"
        >
          <h3 className="text-body-lg text-muted lg:pt-4">{group.title}</h3>
          <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-4">
            {group.tools.map(({ name, logo }) => {
              const partners = partnersOf(name);
              return (
                <li key={name}>
                  <button
                    type="button"
                    aria-pressed="false"
                    data-tool={name}
                    data-partners={partners.join("|")}
                    className="group/tool tool relative flex size-full min-h-36 cursor-pointer flex-col justify-between gap-6 rounded-lg p-4 text-left"
                  >
                    <span className="flex w-full items-start justify-between">
                      {logo ? (
                        <svg
                          aria-hidden="true"
                          className="size-8 fill-current text-faint transition-colors duration-200 group-data-lit/tool:text-signal"
                        >
                          <use href={`/tools.svg#${logo}`} />
                        </svg>
                      ) : (
                        <span className="size-8" />
                      )}
                      {/* The fibres start and end here. */}
                      <span
                        data-port
                        aria-hidden="true"
                        className="size-2.5 rounded-full bg-line transition-colors duration-200 group-data-lit/tool:bg-signal"
                      />
                    </span>
                    <span className="flex flex-col gap-1">
                      <span className="font-display text-title-lg font-normal text-text transition-colors duration-200 group-data-lit/tool:text-signal">
                        {name}
                      </span>
                      <span className="text-label-lg font-normal tracking-normal text-faint">
                        with {partners.join(", ")}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </ToolNetwork>
  );
}

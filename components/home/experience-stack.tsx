import { SceneCanvas } from "@/components/network/scene-canvas";
import { milestones } from "@/content/profile";
import { known } from "@/content/site";

/** Each role has its own dye, as cells do under a microscope. */
const looks = {
  learn: { scene: "layers", stain: "var(--color-stain-violet)" },
  teach: { scene: "broadcast", stain: "var(--color-stain-amber)" },
  build: { scene: "exchange", stain: "var(--color-neuron)" },
} as const;

/**
 * Cards that lie down on each other while scrolling. The bar with the title
 * stays visible, so at the end all roles are there as one list.
 */
export function ExperienceStack() {
  return (
    <ol
      className="flex stack-rest flex-col gap-4"
      style={{ "--cards": milestones.length } as React.CSSProperties}
    >
      {milestones.map((item, index) => {
        const { scene, stain } = looks[item.role];
        const place = known(item.org);
        const period = known(item.period);
        const body = known(item.body);
        return (
          <li
            key={item.title}
            data-solid
            data-travels
            data-scene
            className="stacked flex flex-col overflow-hidden rounded-lg bg-stain"
            style={
              { "--stain": stain, "--index": index } as React.CSSProperties
            }
          >
            <div className="flex h-18 shrink-0 items-center justify-between gap-4 px-5 bg-stain-bar md:px-8">
              <h3 className="font-display text-headline-lg-mobile font-light tracking-tight text-stain md:text-headline-lg md:font-light">
                {item.title}
              </h3>
              {item.current ? (
                <span className="rounded-full border border-stain px-3 py-0.5 text-body-md text-stain">
                  Now
                </span>
              ) : null}
            </div>
            <div className="relative isolate flex min-h-100 flex-1 flex-col justify-between gap-6 p-5 md:min-h-0 md:p-8">
              <SceneCanvas
                name={scene}
                className="absolute inset-0 -z-10 opacity-40 lg:opacity-100"
              />
              <p className="max-w-[13ch] font-display text-display text-text [@media(height<48rem)]:md:max-w-[17ch] [@media(height<48rem)]:md:text-headline-lg [@media(height<48rem)]:md:font-light">
                {item.line}
              </p>
              <div className="flex max-w-[46ch] flex-col gap-1 text-body-lg text-muted">
                {place || period ? (
                  <p className="text-text">
                    {[place, period].filter(Boolean).join(", ")}
                  </p>
                ) : null}
                {body ? <p className="text-pretty">{body}</p> : null}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

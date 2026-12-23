import Link from "next/link";

import { ContactForm } from "@/components/shell/contact-form";
import { NetworkButton } from "@/components/shell/network-button";
import { buttonStyles } from "@/components/ui/button";
import { SplitCard } from "@/components/ui/split-card";
import { posts } from "@/content/posts";
import { milestones, skillGroups } from "@/content/profile";
import { projects } from "@/content/projects";
import { contactDetails, known, site } from "@/content/site";

const section =
  "border-t border-line/50 bg-base/85 px-4 py-16 md:px-6 md:py-28";
const split = "grid grid-cols-1 gap-x-10 gap-y-10 lg:grid-cols-12";
const heading = "wake font-display text-display text-balance";

export default function HomePage() {
  const details = contactDetails.filter(({ value }) => known(value));

  return (
    <>
      <section
        data-first-viewport
        className="flex min-h-[calc(100svh-2.25rem)] flex-col justify-between gap-16 px-4 pt-8 pb-28 md:px-6 md:pt-10"
      >
        <h1
          data-keep-clear
          className="w-fit max-w-[15ch] font-display text-hero text-signal lg:max-w-[17ch]"
        >
          {site.owner} builds{" "}
          <span className="whitespace-nowrap">full-stack</span> web apps{" "}
          <span className="text-signal-dim">
            and learns AI{" "}
            <span className="whitespace-nowrap">in the open.</span>
          </span>
        </h1>
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <Link href="/cv" className={buttonStyles()}>
              Read the CV
            </Link>
            <Link href="/projects" className={buttonStyles("secondary")}>
              See the work
            </Link>
          </div>
          <p
            data-keep-clear
            className="needs-js w-fit max-w-[34ch] text-body-md text-text"
          >
            These nerve cells are a live simulation. Click the space around them
            to fire one.
          </p>
        </div>
      </section>

      <section id="work" className={section}>
        <div className={split}>
          <div className="flex flex-col items-start gap-5 lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
            <h2 className={heading}>Work</h2>
            <p className="max-w-[36ch] text-body-lg text-pretty text-muted">
              Each project gets a case study: the problem, the stack, my part in
              it, and what I learned.
            </p>
            <Link href="/projects" className={buttonStyles("outline", "md")}>
              All projects
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-5 lg:col-span-8">
            {projects.map((project) => (
              <SplitCard
                key={project.slug}
                title={project.name}
                href={`/projects/${project.slug}`}
                note={known(project.updated) ?? project.status}
                action={
                  <span className="text-signal">Open the case study</span>
                }
                className="md:col-span-3 md:min-h-80"
              >
                <CardText>{known(project.summary) ?? "Case study"}</CardText>
              </SplitCard>
            ))}
            <SplitCard
              title="This site"
              note="TypeScript, canvas"
              action={
                <NetworkButton
                  command="play"
                  className={buttonStyles("outline", "xs")}
                >
                  Play
                </NetworkButton>
              }
              className="md:col-span-2 md:min-h-80"
            >
              <CardText>
                A simulated neural network behind every page, and a private
                dashboard that opens with a passkey.
              </CardText>
            </SplitCard>
          </div>
        </div>
      </section>

      {posts.length ? (
        <section id="writing" className={section}>
          <div className={split}>
            <div className="flex flex-col items-start gap-5 lg:col-span-4">
              <h2 className={heading}>Writing</h2>
              <p className="max-w-[36ch] text-body-lg text-pretty text-muted">
                Notes for students and developers on React, debugging and
                machine learning.
              </p>
              <Link href="/blog" className={buttonStyles("outline", "md")}>
                All posts
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:col-span-8">
              {posts.slice(0, 4).map((post) => (
                <SplitCard
                  key={post.slug}
                  title={post.title}
                  href={`/blog/${post.slug}`}
                  note={<time dateTime={post.date}>{post.date}</time>}
                  action={
                    <span className="text-signal">
                      {post.readingMinutes} min read
                    </span>
                  }
                >
                  <CardText>{post.summary}</CardText>
                </SplitCard>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section id="journey" className={section}>
        <h2 className={heading}>What I do</h2>
        <ol className="mt-10 md:mt-16">
          {milestones.map((item) => (
            <li
              key={item.title}
              className="grid grid-cols-1 gap-x-10 gap-y-2 border-t border-line/50 py-6 md:py-8 lg:grid-cols-12"
            >
              <h3 className="font-display text-headline-lg-mobile font-light tracking-tight text-text md:text-headline-lg md:font-light lg:col-span-7">
                {item.title}
              </h3>
              <div className="flex flex-col gap-1 text-body-lg text-muted lg:col-span-5">
                <p>
                  {[known(item.org), known(item.period)]
                    .filter(Boolean)
                    .join(", ")}
                  {item.current ? (
                    <span className="text-signal"> now</span>
                  ) : null}
                </p>
                {known(item.body) ? <p>{item.body}</p> : null}
              </div>
            </li>
          ))}
        </ol>
        <dl className="mt-4 grid grid-cols-1 gap-x-10 gap-y-6 border-t border-line/50 pt-8 md:grid-cols-3">
          {skillGroups.map((group) => (
            <div key={group.title} className="flex flex-col gap-1">
              <dt className="text-body-md text-faint">{group.title}</dt>
              <dd className="text-body-lg">{group.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="contact" className={section}>
        <div className={split}>
          <div className="flex flex-col gap-5 lg:col-span-5">
            <h2 className={heading}>Write to me</h2>
            <p className="max-w-[36ch] text-body-lg text-pretty text-muted">
              About work, research, teaching, or something I wrote. I reply by
              email.
            </p>
            {details.length ? (
              <dl className="flex flex-col gap-2">
                {details.map(({ label, value }) => (
                  <div key={label} className="flex gap-4">
                    <dt className="text-faint">{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
          <div className="min-w-0 lg:col-span-7">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}

function CardText({ children }: { children: React.ReactNode }) {
  return (
    <p className="max-w-[44ch] text-body-lg text-pretty text-muted">
      {children}
    </p>
  );
}

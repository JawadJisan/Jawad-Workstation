"use client";

import { type ReactNode, useActionState, useEffect, useRef } from "react";

import { type ContactFormState, sendMessage } from "@/actions/contact";
import { buttonStyles } from "@/components/ui/button";
import { ChoiceChips } from "@/components/ui/choice-chips";
import type { ContactField } from "@/lib/schemas/contact";
import { contactScopes } from "@/lib/schemas/contact-scopes";

const label = "text-body-md text-muted";
const field =
  "w-full rounded-md border border-line bg-surface px-4 py-3 text-body-lg text-text placeholder:text-faint focus:border-signal aria-invalid:border-error";

function Field({
  name,
  title,
  error,
  children,
}: {
  name: ContactField;
  title: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={`contact-${name}`} className={label}>
        {title}
      </label>
      {children}
      {error ? (
        <p id={`contact-${name}-error`} className="text-body-md text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const initialState: ContactFormState = { status: "idle" };

/** Works without JavaScript too: the browser then posts the form itself. */
export function ContactForm({ accent }: { accent?: boolean }) {
  const [state, formAction, pending] = useActionState(
    sendMessage,
    initialState,
  );
  const form = useRef<HTMLFormElement>(null);

  const failed = state.status === "failed" ? state : null;
  const errors = failed?.error.fields;

  useEffect(() => {
    if (state.status !== "failed") return;
    form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state]);

  /** The attributes every text field shares. */
  const control = (name: "name" | "email" | "message") => ({
    id: `contact-${name}`,
    name,
    required: true,
    defaultValue: failed?.values[name],
    "aria-invalid": errors?.[name] ? true : undefined,
    "aria-describedby": errors?.[name] ? `contact-${name}-error` : undefined,
  });

  return (
    <div
      data-solid
      className={`rounded-lg bg-surface-low p-5 md:p-8 ${accent ? "border border-signal/40" : ""}`}
    >
      <form ref={form} action={formAction}>
        <fieldset className="flex min-w-0 flex-col gap-5">
          <legend className="sr-only">Send a message</legend>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field name="name" title="Name" error={errors?.name}>
              <input
                {...control("name")}
                autoComplete="name"
                maxLength={80}
                className={field}
              />
            </Field>
            <Field name="email" title="Email" error={errors?.email}>
              <input
                {...control("email")}
                type="email"
                autoComplete="email"
                maxLength={254}
                placeholder="you@example.com"
                className={field}
              />
            </Field>
          </div>
          <div className="flex flex-col gap-1">
            <span id="contact-scope" className={label}>
              About
            </span>
            <ChoiceChips
              name="scope"
              labelledBy="contact-scope"
              options={contactScopes}
              size="md"
              defaultValue={failed?.values.scope}
            />
          </div>
          <Field name="message" title="Message" error={errors?.message}>
            <textarea
              {...control("message")}
              rows={5}
              minLength={10}
              maxLength={2000}
              placeholder="What would you like to talk about?"
              className={field}
            />
          </Field>
          {/* A trap for bots. People never see or reach this field. */}
          <div aria-hidden="true" className="sr-only">
            <label htmlFor="contact-website">Leave this empty</label>
            <input
              id="contact-website"
              name="website"
              tabIndex={-1}
              autoComplete="off"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <p role="status" className="min-w-0 flex-1 text-body-md">
              {state.status === "sent" && !pending ? (
                <span className="text-signal">
                  Message received. I will reply by email.
                </span>
              ) : null}
              {failed && !pending ? (
                <span className="text-error">{failed.error.message}</span>
              ) : null}
            </p>
            <button
              type="submit"
              disabled={pending}
              className={`${buttonStyles()} disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-high disabled:text-muted`}
            >
              {pending ? "Sending" : "Send message"}
            </button>
          </div>
        </fieldset>
      </form>
    </div>
  );
}

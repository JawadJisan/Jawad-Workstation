import Link from "next/link";

import { formatTime } from "@/lib/utils/format";

type NoteLink = {
  id: string;
  title: string;
  updatedAt: Date;
  workstream: { name: string } | null;
  project: { name: string } | null;
};

export function NoteLinks({ notes }: { notes: NoteLink[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {notes.map(({ id, title, updatedAt, workstream, project }) => (
        <li key={id} className="border-line/40 pb-2 not-last:border-b">
          <Link
            href={`/dashboard/notes/${id}`}
            className="text-body-md break-words hover:text-signal"
          >
            {title}
          </Link>
          <p className="font-mono text-label-sm text-muted">
            {[workstream?.name, project?.name, formatTime(updatedAt)]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </li>
      ))}
    </ul>
  );
}

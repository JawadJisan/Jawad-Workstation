import Link from "next/link";

type ListedProject = {
  id: string;
  name: string;
  status: string;
  visibility: string;
  openTasks: number;
  touchedAt: Date;
  stale: boolean;
};

export function ProjectList({ projects }: { projects: ListedProject[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {projects.map((project) => (
        <li key={project.id} className="border-line/40 pb-2 not-last:border-b">
          <Link
            href={`/dashboard/projects/${project.id}`}
            className="text-body-md break-words hover:text-signal"
          >
            {project.name}
          </Link>
          <p className="flex flex-wrap gap-x-4 font-mono text-label-sm text-muted">
            <span>{project.status}</span>
            <span
              className={project.visibility === "PUBLIC" ? "text-signal" : ""}
            >
              {project.visibility}
            </span>
            <span>{project.openTasks} open</span>
            <span className={project.stale ? "text-error" : ""}>
              {project.stale ? "STALE since " : "last change "}
              {project.touchedAt.toISOString().slice(0, 10)}
            </span>
          </p>
        </li>
      ))}
    </ul>
  );
}

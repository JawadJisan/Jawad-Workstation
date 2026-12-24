/** Tools Jawad has really used. Confirmed on 2026-12-23. */
export type Tool = {
  name: string;
  /** Its symbol in public/tools.svg. Tools without a free logo show their name only. */
  logo?: string;
  /** Tools it is used together with. Written once, valid in both directions. */
  worksWith: readonly string[];
};

export const toolGroups: readonly { title: string; tools: readonly Tool[] }[] =
  [
    {
      title: "Web",
      tools: [
        {
          name: "Next.js",
          logo: "nextdotjs",
          worksWith: ["React", "TypeScript", "Vercel"],
        },
        { name: "React", logo: "react", worksWith: ["TypeScript"] },
        {
          name: "TypeScript",
          logo: "typescript",
          worksWith: ["JavaScript", "Prisma"],
        },
        {
          name: "JavaScript",
          logo: "javascript",
          worksWith: ["HTML", "Node.js"],
        },
        { name: "HTML", logo: "html5", worksWith: ["CSS"] },
        { name: "CSS", logo: "css", worksWith: ["Tailwind CSS"] },
        { name: "Tailwind CSS", logo: "tailwindcss", worksWith: ["React"] },
      ],
    },
    {
      title: "Backend",
      tools: [
        {
          name: "Node.js",
          logo: "nodedotjs",
          worksWith: ["Express", "TypeScript"],
        },
        { name: "Express", logo: "express", worksWith: ["MongoDB"] },
        { name: "MongoDB", logo: "mongodb", worksWith: ["Node.js"] },
        { name: "Prisma", logo: "prisma", worksWith: ["PostgreSQL"] },
        { name: "PostgreSQL", logo: "postgresql", worksWith: ["Next.js"] },
      ],
    },
    {
      title: "Data and AI",
      tools: [
        { name: "Python", logo: "python", worksWith: ["NumPy", "pandas"] },
        { name: "NumPy", logo: "numpy", worksWith: ["pandas"] },
        { name: "pandas", logo: "pandas", worksWith: ["scikit-learn"] },
        {
          name: "scikit-learn",
          logo: "scikitlearn",
          worksWith: ["Python", "NumPy"],
        },
      ],
    },
    {
      title: "Workflow",
      tools: [
        { name: "Git", logo: "git", worksWith: ["GitHub"] },
        { name: "GitHub", logo: "github", worksWith: ["Vercel"] },
        { name: "Vercel", logo: "vercel", worksWith: [] },
        {
          name: "Playwright",
          worksWith: ["TypeScript", "GitHub"],
        },
      ],
    },
  ];

const tools = toolGroups.flatMap((group) => group.tools);

/** Every tool a tool is used with, in the order of the list above. */
export function partnersOf(name: string): string[] {
  const own = tools.find((tool) => tool.name === name)?.worksWith ?? [];
  return tools
    .filter((tool) => own.includes(tool.name) || tool.worksWith.includes(name))
    .map((tool) => tool.name);
}

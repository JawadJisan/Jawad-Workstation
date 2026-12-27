/** What a task or note can belong to. */
export type Area = { id: string; name: string };
export type Areas = { workstreams: Area[]; projects: Area[] };

/**
 * Options for a <select>. The current area stays selectable when it is archived
 * and therefore missing from the list, so saving doesn't move anything.
 */
export function areaOptions(areas: Area[], current?: Area | null) {
  const all =
    current && !areas.some(({ id }) => id === current.id)
      ? [...areas, current]
      : areas;
  return [
    { value: "", label: "none" },
    ...all.map(({ id, name }) => ({ value: id, label: name })),
  ];
}

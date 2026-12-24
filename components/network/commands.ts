/** What a button or a terminal command can ask the background to do. */
export const networkCommands = [
  "fire",
  "grow",
  "calm",
  "reset",
  "play",
] as const;
export type NetworkCommand = (typeof networkCommands)[number];

const NAME = "neural-shell:network";

const COUNTS = "neural-shell:network-counts";
export type NetworkCounts = {
  cells: number;
  connections: number;
  fired: number;
};

/** Tells the console what the network is doing. */
export function reportCounts(counts: NetworkCounts): void {
  window.dispatchEvent(new CustomEvent(COUNTS, { detail: counts }));
}

export function onNetworkCounts(
  listen: (counts: NetworkCounts) => void,
): () => void {
  const handle = (event: Event) =>
    listen((event as CustomEvent<NetworkCounts>).detail);
  window.addEventListener(COUNTS, handle);
  return () => window.removeEventListener(COUNTS, handle);
}

/** The dock, the terminal and the canvas don't know each other. This connects them. */
export function sendToNetwork(command: NetworkCommand): void {
  window.dispatchEvent(new CustomEvent(NAME, { detail: command }));
}

/** Returns the function that stops listening. */
export function onNetworkCommand(
  listen: (command: NetworkCommand) => void,
): () => void {
  const handle = (event: Event) =>
    listen((event as CustomEvent<NetworkCommand>).detail);
  window.addEventListener(NAME, handle);
  return () => window.removeEventListener(NAME, handle);
}

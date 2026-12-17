/**
 * Opens a page with a full load. Used when someone signs in or out, so nothing
 * the router kept from before is shown.
 */
export function openFresh(path: string) {
  window.location.assign(path);
}

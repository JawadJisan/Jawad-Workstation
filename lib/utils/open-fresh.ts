/**
 * Opens a page with a full load, so nothing the router kept from before is
 * shown. Used after signing in or out, and after a form that may run only once.
 */
export function openFresh(path: string) {
  window.location.assign(path);
}

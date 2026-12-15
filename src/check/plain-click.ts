/**
 * True for a plain primary-button click with no modifier key. Any other click (ctrl/cmd for a new tab, shift for a new
 * window, alt to download, middle button) is left to the browser, so a link that handles its own navigation does not
 * break "open in a new tab".
 */
export function isPlainClick(e: {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

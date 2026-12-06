/**
 * Window widths, for iPad: layouts follow the window's width, never the device, so Split View,
 * Slide Over, Stage Manager and rotation all reshape the page as it is resized.
 */

/** The widest a page's content column gets, as Apple's readable content guide keeps lines short. */
export const READABLE_WIDTH = 720;

/** From this window width on (an iPad in full screen, either way up), a page has room for more columns. */
export const WIDE_WINDOW = 700;

/** True when the window is wide enough for more columns. A phone, or an iPad in a narrow split, is not. */
export function isWide(windowWidth: number): boolean {
  return windowWidth >= WIDE_WINDOW;
}

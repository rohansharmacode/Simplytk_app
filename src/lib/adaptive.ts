/**
 * Window widths, for iPad and foldables: layouts follow the window's width, never the device,
 * so Split View, Slide Over, Stage Manager, rotation and folding or unfolding a phone all
 * reshape the page as it is resized. Android keeps the app running through a fold (Expo's
 * activity handles screenSize and smallestScreenSize changes itself), so nothing restarts.
 */

/** The widest a page's content column gets, as Apple's readable content guide keeps lines short. */
export const READABLE_WIDTH = 720;

/**
 * From this window width on, a page has room for more columns: an iPad in full screen either
 * way up, and an open foldable (Galaxy Z Fold about 690 dp, Pixel Fold about 840 dp, a book-style
 * iPhone Fold open). Folded, those are phones again.
 */
export const WIDE_WINDOW = 640;

/** True when the window is wide enough for more columns. A phone, or an iPad in a narrow split, is not. */
export function isWide(windowWidth: number): boolean {
  return windowWidth >= WIDE_WINDOW;
}

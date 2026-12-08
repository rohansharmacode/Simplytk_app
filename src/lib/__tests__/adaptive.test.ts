import { isWide, WIDE_WINDOW } from '../adaptive';

describe('window widths', () => {
  it('is wide on an iPad in full screen, either way up', () => {
    expect(isWide(744)).toBe(true); // iPad mini, portrait
    expect(isWide(834)).toBe(true); // iPad Pro 11 inch, portrait
    expect(isWide(1366)).toBe(true); // iPad Pro 13 inch, landscape
  });

  it('is wide on an open foldable and narrow once it is folded', () => {
    expect(isWide(690)).toBe(true); // Galaxy Z Fold, open
    expect(isWide(841)).toBe(true); // Pixel Fold, open
    expect(isWide(384)).toBe(false); // Galaxy Z Fold, folded
    expect(isWide(412)).toBe(false); // Pixel Fold, folded
  });

  it('is narrow on a phone and in a narrow Split View or Slide Over', () => {
    expect(isWide(393)).toBe(false); // iPhone 15
    expect(isWide(440)).toBe(false); // iPhone Pro Max
    expect(isWide(320)).toBe(false); // Slide Over
    expect(isWide(507)).toBe(false); // half of an 11 inch iPad
    expect(isWide(WIDE_WINDOW - 1)).toBe(false);
  });

});

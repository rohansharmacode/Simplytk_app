import { UNI_LOGO_FILES, universityLogoUrl, universityMonogram } from '@/lib/universities/logos';

describe('universityLogoUrl', () => {
  it('points at the same file on simplytk.com as the website’s badge', () => {
    expect(universityLogoUrl('Imperial College London')).toBe('https://simplytk.com/uni-logos/imperial-college-london.png');
    expect(universityLogoUrl('UCL')).toBe('https://simplytk.com/uni-logos/ucl.webp');
    expect(universityLogoUrl('Cambridge')).toBe('https://simplytk.com/uni-logos/cambridge.ico');
  });

  it('keeps names with apostrophes and commas on their slugged files', () => {
    expect(universityLogoUrl('King’s College London')).toBeNull();
    expect(universityLogoUrl("King's College London")).toBe('https://simplytk.com/uni-logos/kings-college-london.png');
    expect(universityLogoUrl('City, University of London')).toBe('https://simplytk.com/uni-logos/city-university-of-london.png');
  });

  it('has nothing for an SVG, which the app’s Image cannot draw', () => {
    expect(UNI_LOGO_FILES.Sheffield).toBe('sheffield.svg');
    expect(universityLogoUrl('Sheffield')).toBeNull();
    expect(universityLogoUrl('Lincoln')).toBeNull();
  });

  it('has nothing for an unknown, empty or inherited name', () => {
    expect(universityLogoUrl('Other')).toBeNull();
    expect(universityLogoUrl('')).toBeNull();
    expect(universityLogoUrl(null)).toBeNull();
    expect(universityLogoUrl(undefined)).toBeNull();
    expect(universityLogoUrl('toString')).toBeNull();
    expect(universityLogoUrl('__proto__')).toBeNull();
  });

  it('lists only plain file names, so no address can leave the folder', () => {
    for (const file of Object.values(UNI_LOGO_FILES)) {
      expect(file).toMatch(/^[a-z0-9-]+\.(png|ico|webp|svg)$/);
    }
  });
});

describe('universityMonogram', () => {
  it('matches the website’s initials', () => {
    expect(universityMonogram('LSE')).toBe('LSE');
    expect(universityMonogram('UWE Bristol')).toBe('UWE');
    expect(universityMonogram('Bristol')).toBe('BRI');
    expect(universityMonogram("King's College London")).toBe('KCL');
    expect(universityMonogram('Queen Mary University of London')).toBe('QMUL');
    expect(universityMonogram('City, University of London')).toBe('CUL');
    expect(universityMonogram('  ')).toBe('?');
    expect(universityMonogram('of the')).toBe('OF ');
  });
});

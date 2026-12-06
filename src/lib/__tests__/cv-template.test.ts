import { CV_TEMPLATE_FILE_NAME, CV_TEMPLATE_PATH, CV_TEMPLATE_SECTIONS, CV_TEMPLATE_TIPS, cvTemplateUrl } from '@/lib/cv-template';

describe('CV template', () => {
  it('downloads the Word file the site serves', () => {
    expect(cvTemplateUrl()).toBe('https://simplytk.com/cv-template/simplytk-cv-template.docx');
    expect(CV_TEMPLATE_PATH.endsWith(`/${CV_TEMPLATE_FILE_NAME}`)).toBe(true);
  });

  it('has the site’s six sections and four tips, each with something to say', () => {
    expect(CV_TEMPLATE_SECTIONS.map((section) => section.title)).toEqual([
      'Name and contact details',
      'Education',
      'Experience',
      'Positions of responsibility',
      'Skills and interests',
      'Programming languages and tools',
    ]);
    for (const section of CV_TEMPLATE_SECTIONS) {
      expect(section.points.length).toBeGreaterThan(0);
      // A weak line always comes with its strong version.
      expect(!!section.weak).toBe(!!section.strong);
    }
    expect(CV_TEMPLATE_TIPS).toHaveLength(4);
  });

  it('uses no em dashes', () => {
    const copy = JSON.stringify([CV_TEMPLATE_SECTIONS, CV_TEMPLATE_TIPS]);
    expect(copy).not.toMatch(/\u2014/);
  });
});

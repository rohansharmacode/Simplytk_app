import {
  appResources,
  boardsOf,
  fileSizeLabel,
  fileTypeLabel,
  filterResources,
  openingLink,
  openingLinkProblem,
  resourceMeta,
  subjectsOf,
  toggleTag,
  type Resource,
} from '@/lib/resources';

jest.mock('@/lib/site-api', () => ({ call: jest.fn() }));

const base = {
  title: 'Notes',
  description: 'Some notes',
  subject: null,
  examBoard: null,
  tags: [],
  fileType: 'pdf',
  fileSizeBytes: 2048,
};

const row = (overrides: Record<string, unknown>) => ({ id: 'r1', category: 'alevel', access: 'free', ...base, ...overrides });

describe('appResources', () => {
  it('drops paid resources and anything the app does not know', () => {
    const list = appResources([
      row({ id: 'free' }),
      row({ id: 'email', access: 'email' }),
      row({ id: 'paid', access: 'paid', stripe_payment_url: 'https://buy.stripe.com/x' }),
      row({ id: 'odd', access: 'members' }),
      row({ id: 'nocat', category: 'cooking' }),
      row({ id: '', title: 'No id' }),
      row({ id: 'notitle', title: '   ' }),
      null,
      'junk',
    ]);
    expect(list.map((r) => r.id)).toEqual(['free', 'email']);
  });

  it('never carries a payment link through', () => {
    const [resource] = appResources([row({ access: 'free', stripe_payment_url: 'https://buy.stripe.com/x' })]);
    expect(Object.keys(resource)).not.toContain('stripe_payment_url');
  });

  it('reads the site’s snake case too, and tidies the fields', () => {
    const [resource] = appResources([
      {
        id: 'a',
        title: ' Biology ',
        description: null,
        category: 'alevel',
        access_level: 'email',
        subject: 'Biology',
        exam_board: 'AQA',
        tags: ['cells', 3, ''],
        file_type: 'apkg',
        file_size_bytes: 0,
      },
    ]);
    expect(resource).toEqual({
      id: 'a',
      title: 'Biology',
      description: '',
      category: 'alevel',
      subject: 'Biology',
      examBoard: 'AQA',
      tags: ['cells'],
      fileType: 'apkg',
      fileSizeBytes: null,
      access: 'email',
    });
  });

  it('is empty for a reply that is not a list', () => {
    expect(appResources(undefined)).toEqual([]);
    expect(appResources({ resources: [] })).toEqual([]);
  });
});

describe('labels', () => {
  it('sizes files like the site', () => {
    expect(fileSizeLabel(null)).toBeNull();
    expect(fileSizeLabel(0)).toBeNull();
    expect(fileSizeLabel(512)).toBe('512 B');
    expect(fileSizeLabel(640 * 1024)).toBe('640 KB');
    expect(fileSizeLabel(2.4 * 1024 * 1024)).toBe('2.4 MB');
  });

  it('names file types', () => {
    expect(fileTypeLabel(null)).toBe('File');
    expect(fileTypeLabel('apkg')).toBe('Anki deck');
    expect(fileTypeLabel('pdf')).toBe('PDF');
    expect(fileTypeLabel('DOCX')).toBe('DOCX');
  });

  it('joins the meta line', () => {
    const [resource] = appResources([row({ subject: 'Maths', examBoard: 'Edexcel', tags: ['pure'], fileSizeBytes: 1024 * 1024 * 3 })]);
    expect(resourceMeta(resource)).toBe('Maths · Edexcel · PDF · 3.0 MB · pure');
  });
});

describe('filters', () => {
  const resources: Resource[] = appResources([
    row({ id: 'bio-aqa', subject: 'Biology', examBoard: 'AQA' }),
    row({ id: 'bio-ocr', subject: 'Biology', examBoard: 'OCR' }),
    row({ id: 'chem-aqa', subject: 'Chemistry', examBoard: 'AQA' }),
    row({ id: 'gym', category: 'fitness', tags: ['training'] }),
    row({ id: 'food', category: 'fitness', tags: ['nutrition', 'habits'] }),
    row({ id: 'cv', category: 'careers' }),
  ]);

  it('lists subjects and boards once each, sorted', () => {
    const notes = filterResources(resources, { category: 'alevel' });
    expect(subjectsOf(notes)).toEqual(['Biology', 'Chemistry']);
    expect(boardsOf(notes)).toEqual(['AQA', 'OCR']);
  });

  it('keeps one tab and its filters', () => {
    expect(filterResources(resources, { category: 'careers' }).map((r) => r.id)).toEqual(['cv']);
    expect(filterResources(resources, { category: 'alevel', subject: 'Biology' }).map((r) => r.id)).toEqual(['bio-aqa', 'bio-ocr']);
    expect(filterResources(resources, { category: 'alevel', board: 'AQA' }).map((r) => r.id)).toEqual(['bio-aqa', 'chem-aqa']);
    expect(filterResources(resources, { category: 'alevel', subject: 'Biology', board: 'OCR' }).map((r) => r.id)).toEqual(['bio-ocr']);
    expect(filterResources(resources, { category: 'fitness', tags: ['habits'] }).map((r) => r.id)).toEqual(['food']);
    expect(filterResources(resources, { category: 'fitness', tags: [] }).map((r) => r.id)).toEqual(['gym', 'food']);
  });

  it("ignores another tab's filters", () => {
    const set = { subject: 'Biology', board: 'AQA', tags: ['habits'] };
    expect(filterResources(resources, { category: 'careers', ...set }).map((r) => r.id)).toEqual(['cv']);
    expect(filterResources(resources, { category: 'fitness', ...set }).map((r) => r.id)).toEqual(['food']);
    expect(filterResources(resources, { category: 'alevel', ...set }).map((r) => r.id)).toEqual(['bio-aqa']);
  });

  it('goes back to All when every tag is ticked', () => {
    expect(toggleTag([], 'training')).toEqual(['training']);
    expect(toggleTag(['training'], 'training')).toEqual([]);
    expect(toggleTag(['training', 'nutrition'], 'habits')).toEqual([]);
  });
});

describe('submit an opening', () => {
  it('adds https to a pasted address without one', () => {
    expect(openingLink('  careers.example.com/job/1 ')).toBe('https://careers.example.com/job/1');
    expect(openingLink('http://example.com')).toBe('http://example.com');
    expect(openingLink('   ')).toBe('');
  });

  it('accepts web links and says what is wrong with the rest', () => {
    expect(openingLinkProblem('https://careers.example.com/job/1234')).toBeNull();
    expect(openingLinkProblem('jobs.example.co.uk/spring')).toBeNull();
    expect(openingLinkProblem('')).toMatch(/paste the link/i);
    expect(openingLinkProblem('ftp://example.com/file')).toMatch(/web link/i);
    expect(openingLinkProblem('mailto:hr@example.com')).toMatch(/web link/i);
    expect(openingLinkProblem('not a link')).toMatch(/doesn’t look like a link/);
    expect(openingLinkProblem('https://localhost/job')).toMatch(/doesn’t look like a link/);
    expect(openingLinkProblem(`https://example.com/${'a'.repeat(2000)}`)).toMatch(/too long/);
  });
});

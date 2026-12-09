import { SITE_ORIGIN } from '@/lib/site';

/**
 * University badges on the boards, as the website's UniBadge (src/components/uni-badge.tsx,
 * src/lib/uni-badge.ts and src/lib/uni-logos.generated.ts there): the university's own site
 * icon, served by simplytk.com from /uni-logos/, or its monogram where there is none or the
 * file fails to load. The same files as the site, so a board looks the same in both places.
 */

/**
 * The website's map of a university, as the boards name it, to its file under
 * simplytk.com/uni-logos/. Copied from the site's generated list; a university the site adds
 * later shows its monogram here until this list is updated.
 */
export const UNI_LOGO_FILES: Record<string, string> = {
  Aberdeen: 'aberdeen.png',
  Aberystwyth: 'aberystwyth.png',
  'Anglia Ruskin': 'anglia-ruskin.webp',
  Aston: 'aston.png',
  Bangor: 'bangor.png',
  Bath: 'bath.png',
  Birkbeck: 'birkbeck.png',
  Birmingham: 'birmingham.png',
  Bournemouth: 'bournemouth.png',
  Bradford: 'bradford.png',
  Brighton: 'brighton.png',
  Bristol: 'bristol.png',
  Brunel: 'brunel.ico',
  Cambridge: 'cambridge.ico',
  Cardiff: 'cardiff.ico',
  Chester: 'chester.png',
  'City, University of London': 'city-university-of-london.png',
  Coventry: 'coventry.png',
  Cranfield: 'cranfield.png',
  'De Montfort': 'de-montfort.ico',
  Derby: 'derby.png',
  Dundee: 'dundee.png',
  Durham: 'durham.png',
  Edinburgh: 'edinburgh.ico',
  'Edinburgh Napier': 'edinburgh-napier.png',
  Essex: 'essex.png',
  Exeter: 'exeter.ico',
  Glasgow: 'glasgow.png',
  'Glasgow Caledonian': 'glasgow-caledonian.png',
  Goldsmiths: 'goldsmiths.png',
  Greenwich: 'greenwich.png',
  'Heriot-Watt': 'heriot-watt.png',
  Hertfordshire: 'hertfordshire.png',
  Hull: 'hull.png',
  'Imperial College London': 'imperial-college-london.png',
  Keele: 'keele.png',
  Kent: 'kent.png',
  "King's College London": 'kings-college-london.png',
  Kingston: 'kingston.webp',
  Lancaster: 'lancaster.png',
  Leeds: 'leeds.png',
  Leicester: 'leicester.png',
  Lincoln: 'lincoln.svg',
  Liverpool: 'liverpool.png',
  'Liverpool John Moores': 'liverpool-john-moores.png',
  'London South Bank': 'london-south-bank.png',
  Loughborough: 'loughborough.png',
  LSE: 'lse.png',
  Manchester: 'manchester.ico',
  'Manchester Metropolitan': 'manchester-metropolitan.ico',
  Newcastle: 'newcastle.png',
  Northumbria: 'northumbria.png',
  Nottingham: 'nottingham.ico',
  'Nottingham Trent': 'nottingham-trent.png',
  Oxford: 'oxford.webp',
  'Oxford Brookes': 'oxford-brookes.png',
  Plymouth: 'plymouth.png',
  Portsmouth: 'portsmouth.png',
  'Queen Mary University of London': 'queen-mary-university-of-london.ico',
  "Queen's University Belfast": 'queens-university-belfast.png',
  Reading: 'reading.png',
  'Robert Gordon': 'robert-gordon.ico',
  Roehampton: 'roehampton.ico',
  'Royal Holloway': 'royal-holloway.png',
  Salford: 'salford.png',
  Sheffield: 'sheffield.svg',
  'Sheffield Hallam': 'sheffield-hallam.png',
  SOAS: 'soas.png',
  Southampton: 'southampton.ico',
  'St Andrews': 'st-andrews.png',
  Stirling: 'stirling.png',
  Strathclyde: 'strathclyde.webp',
  Sunderland: 'sunderland.png',
  Surrey: 'surrey.png',
  Sussex: 'sussex.png',
  Swansea: 'swansea.webp',
  Teesside: 'teesside.png',
  'The Open University': 'the-open-university.png',
  UCL: 'ucl.webp',
  UEA: 'uea.png',
  Ulster: 'ulster.png',
  'University of East London': 'university-of-east-london.png',
  'University of the Arts London': 'university-of-the-arts-london.ico',
  'UWE Bristol': 'uwe-bristol.png',
  Warwick: 'warwick.png',
  Westminster: 'westminster.ico',
  Winchester: 'winchester.ico',
  York: 'york.png',
};

/**
 * The logo's address on simplytk.com, or null when there is none the app can draw. React
 * Native's Image cannot draw SVG, so those few show the monogram, as a failed load does.
 */
export function universityLogoUrl(university: string | null | undefined): string | null {
  if (!university) return null;
  const file = Object.prototype.hasOwnProperty.call(UNI_LOGO_FILES, university) ? UNI_LOGO_FILES[university] : undefined;
  if (!file || /\.svg$/i.test(file)) return null;
  return `${SITE_ORIGIN}/uni-logos/${encodeURIComponent(file)}`;
}

/** Words that carry no identity, so they never earn a letter. */
const SKIP_WORDS = new Set(['of', 'the', 'and', 'at', 'for', 'in']);

/**
 * Up to four letters standing for a university, as the site's universityMonogram: an
 * acronym stays (LSE, UCL), one word gives its first three letters, more give the initials of
 * the words that matter (KCL, QMUL).
 */
export function universityMonogram(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '?';
  const words = trimmed.split(/[\s,]+/).filter((word) => word.length > 0);
  if (/^[A-Z]{2,4}$/.test(words[0])) return words[0];
  const meaningful = words.filter((word) => !SKIP_WORDS.has(word.toLowerCase()));
  if (meaningful.length === 0) return trimmed.slice(0, 3).toUpperCase();
  if (meaningful.length === 1) return meaningful[0].slice(0, 3).toUpperCase();
  return meaningful
    .slice(0, 4)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

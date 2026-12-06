/**
 * The parser behind simplytk.com's MathText (src/components/math-text.tsx on the site),
 * kept pure so it can be tested: an equation written as plain text ("v = s / t",
 * "E = ½ m v²") becomes a tree of nodes. Single-letter quantities are italic, numbers,
 * words and operators upright, a / becomes a stacked fraction, √(...) gets its bar, and
 * the Unicode sub and superscripts become real ones. No maths library: the equations are
 * short and regular, and the plain text stays the source of truth for search and
 * screen readers. src/components/science/math-text.tsx draws the tree.
 */

type Token =
  | { t: 'space' }
  | { t: 'open' }
  | { t: 'close' }
  | { t: 'caret' }
  | { t: 'under' }
  | { t: 'op'; v: string }
  | { t: 'sqrt' }
  | { t: 'num'; v: string }
  | { t: 'letters'; v: string }
  | { t: 'sub'; v: string }
  | { t: 'sup'; v: string }
  | { t: 'half' }
  | { t: 'third' }
  | { t: 'ellipsis' };

export type MathNode =
  | { k: 'id'; v: string; upright: boolean }
  | { k: 'word'; v: string }
  | { k: 'num'; v: string }
  | { k: 'op'; v: string }
  | { k: 'space' }
  | { k: 'text'; v: string }
  | { k: 'group'; body: MathNode[] }
  | { k: 'sqrt'; body: MathNode[] }
  | { k: 'frac'; num: MathNode[]; den: MathNode[]; inlineText?: string }
  | { k: 'script'; base: MathNode; sub?: string; subItalic?: boolean; sup?: MathNode[] };

const SUBSCRIPTS: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
  ₐ: 'a',
  ₑ: 'e',
  ₖ: 'k',
  ₘ: 'm',
  ₙ: 'n',
  ₚ: 'p',
  ₛ: 's',
  ₜ: 't',
  ₓ: 'x',
  ᵣ: 'r',
};

const SUPERSCRIPTS: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁻': '−',
  '⁺': '+',
  ⁿ: 'n',
};

const OPERATORS = new Set(['=', '+', '−', '-', '×', '/', '±', '≈', ',', '·']);
const LETTER = /[A-Za-zͰ-Ͽ]/;
/** Upright by convention: Δ is an operator and π a number. */
const UPRIGHT_LETTERS = new Set(['Δ', 'π']);
function tokenize(text: string): Token[] {
  const chars = Array.from(text);
  const tokens: Token[] = [];
  let i = 0;
  while (i < chars.length) {
    const c = chars[i];
    if (/\s/.test(c)) {
      while (i < chars.length && /\s/.test(chars[i])) i++;
      tokens.push({ t: 'space' });
      continue;
    }
    if (c === '.' && chars[i + 1] === '.' && chars[i + 2] === '.') {
      tokens.push({ t: 'ellipsis' });
      i += 3;
      continue;
    }
    if (c === '…') tokens.push({ t: 'ellipsis' });
    else if (c === '(') tokens.push({ t: 'open' });
    else if (c === ')') tokens.push({ t: 'close' });
    else if (c === '^') tokens.push({ t: 'caret' });
    else if (c === '_') tokens.push({ t: 'under' });
    else if (c === '√') tokens.push({ t: 'sqrt' });
    else if (c === '½') tokens.push({ t: 'half' });
    else if (c === '⅓') tokens.push({ t: 'third' });
    else if (OPERATORS.has(c)) tokens.push({ t: 'op', v: c === '-' ? '−' : c });
    else if (c in SUBSCRIPTS) {
      let v = '';
      while (i < chars.length && chars[i] in SUBSCRIPTS) v += SUBSCRIPTS[chars[i++]];
      tokens.push({ t: 'sub', v });
      continue;
    } else if (c in SUPERSCRIPTS) {
      let v = '';
      while (i < chars.length && chars[i] in SUPERSCRIPTS) v += SUPERSCRIPTS[chars[i++]];
      tokens.push({ t: 'sup', v });
      continue;
    } else if (/[0-9]/.test(c)) {
      let v = '';
      while (i < chars.length && /[0-9]/.test(chars[i])) v += chars[i++];
      if (chars[i] === '.' && /[0-9]/.test(chars[i + 1] ?? '')) {
        v += chars[i++];
        while (i < chars.length && /[0-9]/.test(chars[i])) v += chars[i++];
      }
      tokens.push({ t: 'num', v });
      continue;
    } else if (LETTER.test(c)) {
      let v = '';
      while (i < chars.length && LETTER.test(chars[i])) v += chars[i++];
      tokens.push({ t: 'letters', v });
      continue;
    } else tokens.push({ t: 'op', v: c });
    i++;
  }
  return tokens;
}

export function parse(text: string): MathNode[] {
  const tokens = tokenize(text);
  let pos = 0;
  // After "× 10⁻³" the letters are units (m K), which stay upright.
  let units = false;

  function attachScripts(base: MathNode): MathNode {
    let sub: string | undefined;
    let subItalic = false;
    let sup: MathNode[] | undefined;
    for (;;) {
      const token = tokens[pos];
      if (!token) break;
      if (token.t === 'sub') {
        sub = (sub ?? '') + token.v;
        pos++;
      } else if (token.t === 'sup') {
        sup = [{ k: 'num', v: token.v }];
        pos++;
      } else if (token.t === 'under') {
        pos++;
        const next = tokens[pos];
        if (next && (next.t === 'letters' || next.t === 'num')) {
          sub = (sub ?? '') + next.v;
          // A component (F_x) is a variable; a label (V_out, I_rms) is not.
          subItalic = next.v === 'x' || next.v === 'y';
          pos++;
        }
      } else if (token.t === 'caret') {
        pos++;
        const next = tokens[pos];
        if (next?.t === 'open') {
          pos++;
          sup = parseSeq(true);
        } else if (next && (next.t === 'letters' || next.t === 'num')) {
          sup = [next.t === 'num' ? { k: 'num', v: next.v } : letterNode(next.v)];
          pos++;
        }
      } else break;
    }
    if (sub === undefined && sup === undefined) return base;
    return { k: 'script', base, sub, subItalic, sup };
  }

  function letterNode(v: string): MathNode {
    if (v.length > 1) return { k: 'word', v };
    return { k: 'id', v, upright: units || UPRIGHT_LETTERS.has(v) };
  }

  function parseSeq(insideGroup: boolean): MathNode[] {
    const out: MathNode[] = [];
    while (pos < tokens.length) {
      const token = tokens[pos];
      if (token.t === 'close') {
        pos++;
        if (insideGroup) return out;
        out.push({ k: 'text', v: ')' });
        continue;
      }
      if (token.t === 'space') {
        pos++;
        if (out.length > 0 && out[out.length - 1].k !== 'space') out.push({ k: 'space' });
        continue;
      }
      if (token.t === 'op') {
        pos++;
        out.push({ k: 'op', v: token.v });
        continue;
      }
      if (token.t === 'open') {
        pos++;
        out.push(attachScripts({ k: 'group', body: parseSeq(true) }));
        continue;
      }
      if (token.t === 'sqrt') {
        pos++;
        const next = tokens[pos];
        let body: MathNode[] = [];
        if (next?.t === 'open') {
          pos++;
          body = parseSeq(true);
        } else if (next?.t === 'num') {
          body = [{ k: 'num', v: next.v }];
          pos++;
        } else if (next?.t === 'letters') {
          body = [letterNode(next.v)];
          pos++;
        }
        out.push(attachScripts({ k: 'sqrt', body }));
        continue;
      }
      if (token.t === 'num') {
        pos++;
        const next = tokens[pos];
        if (token.v === '10' && next?.t === 'sup') units = true;
        out.push(attachScripts({ k: 'num', v: token.v }));
        continue;
      }
      if (token.t === 'letters') {
        pos++;
        const v = token.v;
        // sin, cos, ln, max, rms and written-out words are upright words;
        // a run of capitals or a Δ (RC, ΔV) is a product of single letters.
        if (/^[a-z]{2,}$/.test(v)) {
          out.push(attachScripts({ k: 'word', v }));
        } else {
          const letters = Array.from(v);
          letters.forEach((letter, index) => {
            const node = letterNode(letter);
            out.push(index === letters.length - 1 ? attachScripts(node) : node);
          });
        }
        continue;
      }
      if (token.t === 'half' || token.t === 'third') {
        pos++;
        const last = out[out.length - 1];
        // T½, the half-life: a subscript, not a factor.
        if (token.t === 'half' && last && (last.k === 'id' || last.k === 'script')) {
          out[out.length - 1] =
            last.k === 'script'
              ? { ...last, sub: (last.sub ?? '') + '½' }
              : { k: 'script', base: last, sub: '½' };
          continue;
        }
        const den = token.t === 'half' ? '2' : '3';
        out.push(
          attachScripts({
            k: 'frac',
            num: [{ k: 'num', v: '1' }],
            den: [{ k: 'num', v: den }],
            inlineText: token.t === 'half' ? '½' : '1/3',
          }),
        );
        continue;
      }
      if (token.t === 'ellipsis') {
        pos++;
        out.push({ k: 'text', v: '…' });
        continue;
      }
      // A stray script marker: skip it.
      pos++;
    }
    return out;
  }

  return parseSeq(false);
}

export function trimSpaces(nodes: MathNode[]): MathNode[] {
  let start = 0;
  let end = nodes.length;
  while (start < end && nodes[start].k === 'space') start++;
  while (end > start && nodes[end - 1].k === 'space') end--;
  return nodes.slice(start, end);
}

/** A group that is only there to hold a fraction or a denominator loses its brackets. */
function unwrap(nodes: MathNode[]): MathNode[] {
  const trimmed = trimSpaces(nodes);
  if (trimmed.length === 1 && trimmed[0].k === 'group') return trimSpaces(trimmed[0].body);
  return trimmed;
}

/** Turns a / b into a stacked fraction, all the way down (but not in superscripts). */
export function stack(nodes: MathNode[]): MathNode[] {
  const out: MathNode[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const node = stackChildren(nodes[i]);
    if (node.k !== 'op' || node.v !== '/') {
      out.push(node);
      continue;
    }
    while (out.length > 0 && out[out.length - 1].k === 'space') out.pop();
    const num: MathNode[] = [];
    while (out.length > 0 && out[out.length - 1].k !== 'op') num.unshift(out.pop() as MathNode);
    const den: MathNode[] = [];
    i++;
    while (i < nodes.length && nodes[i].k === 'space') i++;
    while (i < nodes.length && nodes[i].k !== 'op') den.push(stackChildren(nodes[i++]));
    i--;
    const trimmedDen = trimSpaces(den);
    const trailingSpace = den.length > trimmedDen.length;
    if (num.length === 0 || trimmedDen.length === 0) {
      out.push(...num, node, ...den);
      continue;
    }
    out.push({ k: 'frac', num: unwrap(num), den: unwrap(trimmedDen) });
    if (trailingSpace) out.push({ k: 'space' });
  }
  // (1 / 2L): brackets around nothing but a fraction are not needed once it stacks.
  return out.map((node) => {
    if (node.k !== 'group') return node;
    const body = trimSpaces(node.body);
    return body.length === 1 && body[0].k === 'frac' ? body[0] : node;
  });
}

function stackChildren(node: MathNode): MathNode {
  if (node.k === 'group') return { ...node, body: stack(node.body) };
  if (node.k === 'sqrt') return { ...node, body: stack(node.body) };
  if (node.k === 'script') return { ...node, base: stackChildren(node.base) };
  return node;
}


/** Relations get a wider gap either side than + or ×. */
export const RELATIONS = new Set(['=', '≈']);

/** The equation as a tree, with fractions stacked unless it is set on one line. */
export function layoutMath(text: string, inline = false): MathNode[] {
  const nodes = parse(text);
  return inline ? nodes : stack(nodes);
}

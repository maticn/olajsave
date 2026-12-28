/**
 * Splits JavaScript into code and string contents so that the privacy checks are not confused by
 * comments and texts. In `code` every string is replaced by "<index into strings>", a template by
 * T"<index>"(expression)…, a regular expression by /R/, and comments are gone.
 * Throws on anything it cannot follow, so that unusual code fails the test instead of slipping by.
 */
export function lex(source) {
  const strings = [];
  const keep = (text) => `"${strings.push(text) - 1}"`;
  let i = 0;

  function plainString(quote) {
    const from = ++i;
    while (source[i] !== quote) {
      if (i >= source.length || source[i] === '\n') throw new Error(`unterminated string at ${from}`);
      i += source[i] === '\\' ? 2 : 1;
    }
    return keep(source.slice(from, i++));
  }

  function template() {
    let text = '';
    let parts = '';
    i++;
    while (source[i] !== '`') {
      if (i >= source.length) throw new Error('unterminated template');
      if (source[i] === '$' && source[i + 1] === '{') {
        i += 2;
        parts += `(${block('}')})`;
        text += '\u0000'; // marks where a value is inserted
      } else {
        const step = source[i] === '\\' ? 2 : 1;
        text += source.slice(i, i + step);
        i += step;
      }
    }
    i++;
    return `T${keep(text)}${parts}`;
  }

  function regex() {
    let inClass = false;
    for (i++; inClass || source[i] !== '/'; i++) {
      if (i >= source.length || source[i] === '\n') throw new Error('unterminated regular expression');
      if (source[i] === '\\') i++;
      else if (source[i] === '[') inClass = true;
      else if (source[i] === ']') inClass = false;
    }
    i++;
    return '/R/';
  }

  /** Reads up to the closing `end` at this nesting level, or to the end of the file. */
  function block(end) {
    let code = '';
    let depth = 0;
    while (i < source.length) {
      const c = source[i];
      if (c === '/' && source[i + 1] === '/') {
        while (i < source.length && source[i] !== '\n') i++;
      } else if (c === '/' && source[i + 1] === '*') {
        const close = source.indexOf('*/', i + 2);
        if (close < 0) throw new Error('unterminated comment');
        i = close + 2;
        code += ' ';
      } else if (c === '"' || c === "'") code += plainString(c);
      else if (c === '`') code += template();
      else if (c === '/' && /(^|[(,=:[!&|?{};+\-*%<>~^]|\b(return|typeof|case|in|of|do|else|void))\s*$/.test(code)) code += regex();
      else {
        if (end && c === end && depth === 0) { i++; return code; }
        if (c === '{') depth++;
        if (c === '}') depth--;
        code += c;
        i++;
      }
    }
    if (end) throw new Error(`missing ${end}`);
    return code;
  }

  return { code: block(null), strings };
}

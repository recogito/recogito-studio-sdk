import postcss, { type ChildNode } from 'postcss';

export interface SanitizeCustomCSSResult {

  css: string;

  error?: string;

  warnings: string[];

}

const SCOPE = '.tei-container';

// allowed @rules that apply their contents as top-level rules
const GROUPING_AT_RULES = new Set(['media', 'supports', 'container', 'layer']);

// other allowed @rules
const OTHER_AT_RULES = new Set(['font-face', 'keyframes', 'counter-style']);

// resolves CSS escapes, so that e.g. `u\72 l(` resolves to `url(`
const unescapeCSS = (value: string) =>
  value.replace(/\\([0-9a-f]{1,6}\s?|[\s\S])/gi, (_, escape: string) => {
    if (!/^[0-9a-f]+\s?$/i.test(escape)) return escape;
    const codePoint = parseInt(escape, 16);
    return codePoint > 0 && codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : '\ufffd';
  });

// url() or image-set(), which make external requests
const LOADS_URL = /url\(|image-set\(/i;

// only allow data: urls
const NOT_DATA_URL = /url\((?!\s*['"]?\s*data:)|image-set\(/i;

/**
 * Sanitizes project-level CSS used on TEI documents for security.
 */
export const sanitizeCustomCSS = (input: string): SanitizeCustomCSSResult => {
  let root;

  try {
    root = postcss.parse(input);
  } catch (error) {
    const { reason, line } = error as { reason?: string, line?: number };
    return { css: '', error: line ? `Line ${line}: ${reason}` : String(error), warnings: [] };
  }

  const warnings: string[] = [];

  const remove = (node: ChildNode, reason: string) => {
    const summary = node.toString().split('\n')[0].trim().slice(0, 80);
    warnings.push(`Line ${node.source?.start?.line}: ${reason}: ${summary}`);
    node.remove();
  };

  root.walk(node => {
    if (node.type === 'atrule') {
      // remove disallowed @rules and their children
      const name = node.name.toLowerCase();
      if (!GROUPING_AT_RULES.has(name) && !OTHER_AT_RULES.has(name)) {
        remove(node, `Removed @${node.name}`);
        if (node.nodes) node.removeAll();
      }
    } else if (node.type === 'rule') {
      // re-scope any top-level rules to the TEI container
      const { parent } = node;
      const isTopLevel = parent?.type === 'root' ||
        (parent?.type === 'atrule' && GROUPING_AT_RULES.has(parent.name.toLowerCase()));

      if (isTopLevel)
        node.selectors = node.selectors.map(selector =>
          /^\.tei-container(?![\w-])/.test(selector) ? selector : `${SCOPE} ${selector}`);
    } else if (node.type === 'decl') {
      // PostCSS writes out a value's original text unless this is removed
      delete node.raws.value;

      // remove url() and image-set() unless they only load data: URLs
      if (LOADS_URL.test(unescapeCSS(node.value)) &&
        (node.value.includes('\\') || NOT_DATA_URL.test(node.value)))
        remove(node, 'Removed a URL');
    }
  });

  return { css: root.toString(), warnings };
};

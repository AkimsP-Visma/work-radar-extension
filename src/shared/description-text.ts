// Google stores a meeting description as HTML. It is reduced to text with its line breaks, and web addresses
// become link parts; nothing of the markup is ever handed to the page as markup.

export interface DescriptionPart {
  text: string;
  href: string | null;
}

const ANCHOR_PATTERN = /<a\b[^>]*?\bhref\s*=\s*(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a\s*>/gi;
const LINE_BREAK_PATTERN = /<br\s*\/?>|<\/(?:p|div|li|h[1-6]|tr|ul|ol)\s*>/gi;
const LIST_ITEM_PATTERN = /<li\b[^>]*>/gi;
const TAG_PATTERN = /<[^>]*>/g;
const ENTITY_PATTERN = /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi;
const EXTRA_BLANK_LINES = /\n{3,}/g;
const WEB_ADDRESS_PATTERN = /https?:\/\/[^\s<>"]+/g;
const TRAILING_PUNCTUATION = /[.,;:!?)\]]+$/;

const NAMED_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

const decodeEntity = (whole: string, name: string): string => {
  const lowerName = name.toLowerCase();
  if (lowerName.startsWith('#x')) return String.fromCodePoint(Number.parseInt(lowerName.slice(2), 16));
  if (lowerName.startsWith('#')) return String.fromCodePoint(Number.parseInt(lowerName.slice(1), 10));
  return NAMED_ENTITIES[lowerName] ?? whole;
};

const stripTags = (html: string): string => html.replace(TAG_PATTERN, '');

// A link whose text is not its address keeps both, so the address stays visible and can still be opened.
const anchorAsText = (_whole: string, _quote: string, href: string, inner: string): string => {
  const text = stripTags(inner).trim();
  return text === '' || text === href ? ` ${href} ` : `${text} (${href})`;
};

export const descriptionText = (html: string): string =>
  html
    .replace(/\r\n?/g, '\n')
    .replace(ANCHOR_PATTERN, anchorAsText)
    .replace(LIST_ITEM_PATTERN, '- ')
    .replace(LINE_BREAK_PATTERN, '\n')
    .replace(TAG_PATTERN, '')
    .replace(ENTITY_PATTERN, decodeEntity)
    .replace(EXTRA_BLANK_LINES, '\n\n')
    .trim();

const splitWebAddresses = (text: string): DescriptionPart[] => {
  const parts: DescriptionPart[] = [];
  let position = 0;
  for (const match of text.matchAll(WEB_ADDRESS_PATTERN)) {
    const address = match[0].replace(TRAILING_PUNCTUATION, '');
    if (match.index > position) parts.push({ text: text.slice(position, match.index), href: null });
    parts.push({ text: address, href: address });
    position = match.index + address.length;
  }
  if (position < text.length) parts.push({ text: text.slice(position), href: null });
  return parts;
};

export const descriptionParts = (html: string): DescriptionPart[] => splitWebAddresses(descriptionText(html));

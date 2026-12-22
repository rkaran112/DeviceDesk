// Builds a case-insensitive "contains" filter. Special regex characters are
// escaped so that user input is always treated as plain text.
export function containsText(text) {
  const escaped = String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return { $regex: escaped, $options: 'i' };
}

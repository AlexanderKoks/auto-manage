/**
 * Removes web and email addresses from text shown to buyers. Staff paste source links into fitment notes,
 * and eBay hides any listing that names another site, even when the link is not clickable.
 */
const LINK = /(?:https?:\/\/|www\.)[^\s<>()]+|[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}|\b(?:[a-z0-9-]+\.)+(?:com|net|org|shop|store)\b(?:\/[^\s<>()]*)?/gi

export const stripLinks = (text: string) =>
  text
    .replace(LINK, '')
    .replace(/\(\s*\)/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([.,;)])/g, '$1')
    .trim()

import { createHash } from 'node:crypto'

/**
 * A fingerprint of the CV's words, read from a page's HTML (the whole page, or only the app's markup). Class
 * names and markup don't count, so only a change to what the CV says makes the PDF out of date.
 */
export function cvTextSum(html) {
  const start = html.indexOf('<article')
  const end = html.lastIndexOf('</article>')
  if (start < 0 || end < 0) throw new Error('No CV article in this HTML')
  const text = html
    .slice(start, end)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return createHash('sha256').update(text).digest('hex').slice(0, 16)
}

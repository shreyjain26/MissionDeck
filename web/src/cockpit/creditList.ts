import sources from '../../../docs/DATA_SOURCES.md?raw'

export type Credit = { title: string; source: string; licence: string; credit: string }

/** Reads the sources from DATA_SOURCES.md, so there is only one list to keep up to date. */
export function parseCredits(markdown: string): Credit[] {
  return markdown
    .split(/^## /m)
    .slice(1)
    .map((section) => {
      const value = (name: string) =>
        section.match(new RegExp(`^- \\*\\*${name}:\\*\\* (.+)$`, 'm'))?.[1] ?? ''
      return {
        title: section.split('\n')[0],
        source: value('Source'),
        licence: value('Licence'),
        credit: value('Credit'),
      }
    })
    .filter(({ source }) => source)
}

export const CREDITS = parseCredits(sources)

/** Cuts a line into plain text and links, and drops the other Markdown signs. */
export function splitLinks(line: string): { text: string; url?: string }[] {
  return line
    .split(/(\[[^\]]+\]\([^)]+\))/)
    .filter(Boolean)
    .map((part) => {
      const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
      return link ? { text: link[1], url: link[2] } : { text: part.replace(/[*`]/g, '') }
    })
}

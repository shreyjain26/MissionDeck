import { GLOSSARY, splitTerms } from '../mission/glossary'

// A line from the transcript. Radio words are underlined, and explained when you point at them.
export default function Words({ text }: { text: string }) {
  return splitTerms(text).map((part, i) =>
    i % 2 === 1 ? (
      <abbr key={i} title={GLOSSARY[part]}>
        {part}
      </abbr>
    ) : (
      part
    ),
  )
}

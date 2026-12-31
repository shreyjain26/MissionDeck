const SHAPES = {
  navigation: 'M12 3l8 18-8-5-8 5z',
  comms: 'M12 12h.01M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M5.5 18.5a9 9 0 0 1 0-13M18.5 5.5a9 9 0 0 1 0 13',
  archive: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H4zM17 14h3v6h-3z',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L21 21',
  starMap: 'M5 18l5-6 4 1 5-7M5 18h.01M10 12h.01M14 13h.01M19 6h.01',
  orbit: 'M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM4 16c-3-3 1-8 8-10s11 0 9 4-9 8-14 8',
  range: 'M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM12 2v6M12 16v6M2 12h6M16 12h6',
} as const

export type IconName = keyof typeof SHAPES

export default function Icon({ name, solid = false }: { name: IconName; solid?: boolean }) {
  return (
    <svg
      width="1.6em"
      height="1.6em"
      viewBox="0 0 24 24"
      fill={solid ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={SHAPES[name]} />
    </svg>
  )
}

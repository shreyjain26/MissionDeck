import { create } from 'zustand'

export type PanelId = 'navigation' | 'comms'

type PanelState = {
  open: Record<PanelId, boolean>
  toggle: (panel: PanelId) => void
}

/** The same width as in Panel.module.css: here an open panel covers most of the view. */
export const isNarrow = () => window.innerWidth < 800

const all = (open: boolean) => ({ navigation: open, comms: open })

/** After choosing where to go on a small screen, the panel would be in the way. */
export function uncoverView(): void {
  if (isNarrow()) usePanelStore.setState({ open: all(false) })
}

// Which panels are switched on.
export const usePanelStore = create<PanelState>((set) => ({
  open: all(!isNarrow() && window.innerHeight >= 500), // a phone on its side is too low
  toggle: (panel) =>
    set(({ open }) => ({
      // A small screen has room for one panel at a time.
      open: { ...(isNarrow() ? all(false) : open), [panel]: !open[panel] },
    })),
}))

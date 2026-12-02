/** Page scroll (px) after which open accordions close by themselves. */
const CLOSE_AFTER_SCROLL = 120

function setOpen(root: HTMLElement, open: boolean) {
  const toggle = root.querySelector<HTMLButtonElement>('.accordion__toggle')
  const label = root.querySelector<HTMLElement>('.accordion__label')
  const panel = root.querySelector<HTMLElement>('.accordion__panel')
  if (!toggle || !label || !panel) return

  root.classList.toggle('is-collapsed', !open)
  toggle.setAttribute('aria-expanded', String(open))
  label.textContent = open
    ? (toggle.dataset.labelClose ?? '')
    : (toggle.dataset.labelOpen ?? '')
  // Collapsed content must not be reachable by keyboard or screen readers.
  panel.inert = !open
}

export interface AccordionOptions {
  /**
   * Whether an opened accordion closes again once the page scrolls on.
   * Needed where cards have a fixed height (the desktop card stack), so
   * expanded content never makes a card scroll inside. Checked on scroll.
   */
  closeOnScroll?: () => boolean
}

/**
 * Collapses every `[data-accordion]` and makes its button toggle it.
 * Returns a cleanup function.
 */
export function initAccordions(
  root: ParentNode = document,
  { closeOnScroll = () => true }: AccordionOptions = {},
): () => void {
  const accordions = [...root.querySelectorAll<HTMLElement>('[data-accordion]')]
  let openedAt: number | null = null

  const closeAll = () => {
    accordions.forEach((el) => setOpen(el, false))
    openedAt = null
  }

  const onClick = (event: Event) => {
    const el = (event.currentTarget as HTMLElement).closest<HTMLElement>(
      '[data-accordion]',
    )
    if (!el) return
    const open = el.classList.contains('is-collapsed')
    closeAll()
    if (open) {
      setOpen(el, true)
      openedAt = window.scrollY
    }
  }

  const onScroll = () => {
    if (
      openedAt !== null &&
      closeOnScroll() &&
      Math.abs(window.scrollY - openedAt) > CLOSE_AFTER_SCROLL
    ) {
      closeAll()
    }
  }

  const toggles = accordions
    .map((el) => el.querySelector<HTMLButtonElement>('.accordion__toggle'))
    .filter((el): el is HTMLButtonElement => el !== null)

  // Collapse instantly on start: an animated collapse keeps changing the
  // page height after scroll-driven effects have measured their positions.
  accordions.forEach((el) => el.classList.add('is-instant'))
  closeAll()
  void document.documentElement.offsetHeight
  accordions.forEach((el) => el.classList.remove('is-instant'))
  toggles.forEach((btn) => btn.addEventListener('click', onClick))
  window.addEventListener('scroll', onScroll, { passive: true })

  return () => {
    toggles.forEach((btn) => btn.removeEventListener('click', onClick))
    window.removeEventListener('scroll', onScroll)
  }
}

/** A finger that travels farther than this is a scroll, not a tap.
 *  12px is the 12pt slop: movement greater than this must not activate
 *  Quiz, Continue, a lesson row, or another control in a scrolling list. */
export const LIST_TAP_SLOP_PX = 12

export function listTapExceeded(dx: number, dy: number): boolean {
  return dx * dx + dy * dy > LIST_TAP_SLOP_PX * LIST_TAP_SLOP_PX
}

function trackListTap(root: HTMLElement, hit: (event: Event) => Element | null, action: (el: HTMLElement, event: Event) => void): void {
  let x = 0
  let y = 0
  let tracking = false
  let dragged = false

  const note = (clientX: number, clientY: number) => {
    if (!tracking) return
    if (listTapExceeded(clientX - x, clientY - y)) dragged = true
  }

  root.addEventListener('pointerdown', (event) => {
    if (!hit(event)) {
      tracking = false
      return
    }
    if (event.pointerType === 'mouse' && event.button !== 0) return
    tracking = true
    dragged = false
    x = event.clientX
    y = event.clientY
  })
  root.addEventListener('pointermove', (event) => note(event.clientX, event.clientY))
  root.addEventListener(
    'touchmove',
    (event) => {
      const touch = event.touches[0]
      if (touch) note(touch.clientX, touch.clientY)
    },
    { passive: true },
  )
  root.addEventListener('pointercancel', () => {
    if (tracking) dragged = true
  })
  root.addEventListener('click', (event) => {
    const el = hit(event)
    const wasDrag = dragged
    tracking = false
    dragged = false
    if (!el) return
    if (wasDrag) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    event.preventDefault()
    action(el as HTMLElement, event)
  })
}

/** Click runs only when the finger stays within LIST_TAP_SLOP_PX.
 *  pointerdown does not activate, so a scroll can start on the control. */
export function bindListTap(el: HTMLElement, action: (event: Event) => void): void {
  trackListTap(el, () => el, (_el, event) => action(event))
}

/** Same slop, for a scroller whose rows are created later. */
export function bindDelegatedListTap(
  root: HTMLElement,
  selector: string,
  action: (el: HTMLElement, event: Event) => void,
): void {
  trackListTap(root, (event) => {
    const target = event.target
    if (!(target instanceof Element)) return null
    const el = target.closest(selector)
    if (!el || !root.contains(el)) return null
    return el
  }, action)
}

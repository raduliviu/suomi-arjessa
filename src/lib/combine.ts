import type { guestStore } from './store/guest.ts'
import type { AppState } from './store/types.ts'

export type GuestProgress = Pick<AppState, 'cards' | 'steps'>
/** `retry`: it may work later. `refused`: it won't. */
export type Sent = 'ok' | 'retry' | 'refused'

/** Moves a guest's progress into the account. The browser's copy goes only once the server has it. */
export async function combineGuest(
  guest: Pick<ReturnType<typeof guestStore>, 'copy' | 'clearIf'>,
  send: (progress: GuestProgress) => Promise<Sent>,
): Promise<'nothing' | 'done' | 'retry' | 'refused'> {
  // More than once only if another tab adds something at the same moment.
  for (let k = 0; k < 5; k++) {
    const copy = guest.copy()
    if (!copy) return k === 0 ? 'nothing' : 'done'
    const sent = await send(copy.progress)
    if (sent !== 'ok') return sent
    if (guest.clearIf(copy.text)) return 'done'
  }
  return 'retry'
}

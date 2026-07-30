import { shallowRef } from 'vue'
import type { Ref } from 'vue'

/**
 * The child publishes its `useAsyncData` refs here so the parent can keep observing them AFTER the
 * child unmounts. This is the whole point of the reproduction: we watch whether the aborted fetch
 * ever settles the reactive state, once the owning component is gone.
 */
export const asyncState = shallowRef<{
  /** The `useAsyncData` status ref (`idle` | `pending` | `success` | `error`). */
  status: Ref<string>
  /** The `useAsyncData` data ref. */
  data: Ref<unknown>
  /** The `useAsyncData` error ref. */
  error: Ref<unknown>
} | null>(null)

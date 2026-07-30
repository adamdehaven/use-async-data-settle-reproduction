<script setup lang="ts">
import { asyncState } from '../shared'

/** Toggles the child component so we can unmount it while its fetch is still pending. */
const showChild = ref(true)

// Keep reading the child's `useAsyncData` refs even after it unmounts.
const observedStatus = computed(() => asyncState.value?.status.value ?? '(no child mounted yet)')
const observedData = computed(() => (asyncState.value ? (asyncState.value.data.value ? 'present' : 'null') : '-'))
const observedError = computed(() => (asyncState.value ? (asyncState.value.error.value ? 'present' : 'null') : '-'))

/**
 * The bug: after the child unmounts mid-fetch, status stays at `pending` (never `success`, `error`,
 * or `idle`) with both data and error empty - an unresolved tri-state a consumer can observe.
 */
const isLimbo = computed(() =>
  observedStatus.value !== 'success'
  && observedStatus.value !== 'error'
  && observedStatus.value !== 'idle'
  && observedData.value === 'null'
  && observedError.value === 'null',
)
</script>

<template>
  <div>
    <h2>Unmount variant</h2>

    <button data-testid="unmount" @click="showChild = false">
      Unmount child while its fetch is in-flight
    </button>

    <SharedDataChild v-if="showChild" />
    <p v-else data-testid="child-gone">child unmounted</p>

    <hr>
    <p>Observed <code>useAsyncData</code> state (still watched after the child unmounts):</p>
    <ul>
      <li data-testid="observed-status">status: {{ observedStatus }}</li>
      <li data-testid="observed-data">data: {{ observedData }}</li>
      <li data-testid="observed-error">error: {{ observedError }}</li>
    </ul>

    <p v-if="isLimbo" data-testid="limbo" style="color: crimson; font-weight: bold;">
      BUG: the aborted fetch never settled - status is stuck at "{{ observedStatus }}" with no data and no error.
    </p>
    <p v-else data-testid="settled" style="color: green;">
      OK: fetch settled (status = {{ observedStatus }}).
    </p>
  </div>
</template>

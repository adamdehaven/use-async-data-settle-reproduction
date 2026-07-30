<script setup lang="ts">
import { asyncState } from '../shared'

// Read the shared `useAsyncData` refs started by /loading. Because /loading was unmounted by the
// router mid-fetch, the shared key is left in limbo, and this page observes it.
const observedStatus = computed(() => asyncState.value?.status.value ?? '(shared data was never started)')
const observedData = computed(() => (asyncState.value ? (asyncState.value.data.value ? 'present' : 'null') : '-'))
const observedError = computed(() => (asyncState.value ? (asyncState.value.error.value ? 'present' : 'null') : '-'))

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
    <h2>Result page</h2>
    <p>State of the shared <code>useAsyncData</code> started by the previous page:</p>
    <ul>
      <li data-testid="observed-status">status: {{ observedStatus }}</li>
      <li data-testid="observed-data">data: {{ observedData }}</li>
      <li data-testid="observed-error">error: {{ observedError }}</li>
    </ul>

    <p v-if="isLimbo" data-testid="limbo" style="color: crimson; font-weight: bold;">
      BUG: the previous page's fetch was aborted when the router unmounted it, and never settled -
      status "{{ observedStatus }}", no data, no error.
    </p>
    <p v-else data-testid="settled" style="color: green;">
      status settled: {{ observedStatus }}.
    </p>
  </div>
</template>

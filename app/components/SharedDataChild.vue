<script setup lang="ts">
import { asyncState } from '../shared'

/**
 * A slow "API" call. The resource always exists, so a correct app must eventually reach `success` -
 * or, if the fetch is aborted because this component unmounts first, settle back to `idle`. It must
 * never sit forever in `pending`.
 */
const { data, error, status } = useAsyncData(
  'shared-resource',
  async () => {
    // 5s so there is a comfortable window to click/navigate before the fetch resolves.
    await new Promise(resolve => setTimeout(resolve, 5000))
    return { title: 'Resource loaded' }
  },
  {
    // Non-blocking client-only fetch, so we can deterministically unmount the component mid-flight.
    lazy: true,
    server: false,
    /**
     * Passing any `getCachedData` marks this call as using custom caching, which makes Nuxt SKIP the
     * teardown data-purge (`_off` only purges when NO custom getCachedData is set). Without that
     * purge the aborted state is left exactly as the bug produces it. This mirrors real apps that
     * pass `getCachedData` (e.g. to reuse the SSR payload). Returning undefined = always fetch.
     */
    getCachedData: () => undefined,
  },
)

// Publish the reactive refs so the parent keeps observing them after this component unmounts.
asyncState.value = { status, data, error }
</script>

<template>
  <p data-testid="child-status">
    child fetch status: <strong>{{ status }}</strong>
    <span v-if="status === 'pending'" style="color: #b8860b;">
      &nbsp;— window OPEN (~5s): unmount / navigate away NOW to trigger the bug
    </span>
    <span v-else style="color: green;">
      &nbsp;— fetch finished; reload this page to try again
    </span>
  </p>
</template>

<script setup lang="ts">
// Start page: `SharedDataChild` kicks off a shared-key fetch that is still in-flight when we
// navigate to /result. Navigating unmounts THIS page (router-driven teardown), which aborts the
// shared fetch - the next page then observes the un-settled state.
</script>

<template>
  <div>
    <h2>Navigation variant</h2>
    <p>This page starts loading shared data. Follow the link <strong>before it finishes</strong> -
      the router will unmount this page mid-fetch:</p>

    <SharedDataChild />

    <p>
      <NuxtLink data-testid="go-result" to="/result">
        Go to the result page (while still loading)
      </NuxtLink>
    </p>
  </div>
</template>

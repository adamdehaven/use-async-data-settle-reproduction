<script setup lang="ts">
// Root: enables `pages/`-based routing so we can demonstrate the router-driven teardown.
</script>

<template>
  <div style="font-family: sans-serif; padding: 1rem; line-height: 1.6;">
    <nav style="margin-bottom: 1rem;">
      <NuxtLink to="/">home</NuxtLink> |
      <NuxtLink to="/unmount">unmount variant</NuxtLink> |
      <NuxtLink to="/loading">navigation variant</NuxtLink>
    </nav>
    <NuxtPage />
  </div>
</template>

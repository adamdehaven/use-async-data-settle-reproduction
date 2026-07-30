<template>
  <div>
    <h1>useAsyncData teardown-abort limbo</h1>
    <p>Two variants of the same bug - a component's in-flight <code>useAsyncData</code> is aborted on
      teardown but the composable is never settled (<code>status</code> stays <code>pending</code>,
      no data, no error):</p>
    <ul>
      <li>
        <NuxtLink to="/unmount">unmount variant</NuxtLink> - a <code>v-if</code> unmounts a component
        while its fetch is in-flight.
      </li>
      <li>
        <NuxtLink to="/loading">navigation variant</NuxtLink> - <strong>the router</strong> unmounts a
        page while its fetch is in-flight, poisoning a shared key the next page reads.
      </li>
    </ul>
  </div>
</template>

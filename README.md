# `useAsyncData` is left in a stuck non-terminal state after a component unmounts mid-fetch

Minimal Nuxt 4 reproduction. Unmounting a component while its `useAsyncData` request is still
in-flight aborts the request but never settles the composable: `status` stays `'pending'` forever,
with `data` and `error` both empty. Consumers that read this state (e.g. "no data and no error =>
not found") then make wrong decisions.

## Summary

Since **Nuxt 4.5.0** ([#35328](https://github.com/nuxt/nuxt/pull/35328), _"detach in-flight promise
on `useAsyncData` teardown"_), `_off()` aborts the pending request and **deletes** its entry from
`nuxtApp._asyncDataPromises`. The rejection handler then hits its first guard and returns **before**
the branch that would settle `status`:

```js
// nuxt/dist/app/composables/asyncData.js
.catch((error) => {
  // _off() already ran `delete nuxtApp._asyncDataPromises[key]`, so this is `undefined !== promise`
  // => returns here, never setting status/data/error.
  if (nuxtApp._asyncDataPromises[key] !== promise) return nuxtApp._asyncDataPromises[key]
  if (asyncData._abortController?.signal.aborted) return nuxtApp._asyncDataPromises[key]
  // The AbortError branch that sets `status = 'idle'` is never reached on teardown:
  if (error instanceof DOMException && error.name === 'AbortError') { asyncData.status.value = 'idle'; ... }
  ...
})
```

Result: the composable's public state is left `{ status: 'pending', data: null, error: null }` - an
unresolved tri-state that a consumer can observe. In 4.4.8 `_off()` did not abort in-flight requests,
so this state did not occur.

> Note: `_off()` normally purges the entry on teardown, which would mask this - but that purge is
> **skipped when a custom `getCachedData` is provided** (`purgeCachedData && !hasCustomGetCachedData`).
> This reproduction passes `getCachedData` (as many real apps do, e.g. to reuse the SSR payload), so
> the aborted state is left exactly as the bug produces it.

## Reproduce

```bash
pnpm install
pnpm exec playwright install chromium
pnpm test
```

Three tests run, covering two variants of the same teardown bug plus a control:

- **navigation variant** (`/loading` -> `/result`) - **the router** unmounts a page whose shared
  `useAsyncData` is still loading. The next page reads that shared key and finds it stuck at
  `'pending'`. This is the realistic trigger: a user (or a redirect) navigating away mid-fetch.
- **unmount variant** (`/unmount`) - a `v-if` unmounts a component whose fetch is in-flight; the
  observed `status` is still `'pending'` with no data and no error. Same mechanism, isolated.
- **control** - the same fetch, without any teardown, settles to `'success'`. Proves the fetch works
  and the limbo is caused purely by the teardown, not a fetch that never ran.

Both variants go through the same `_off()` teardown path; the navigation variant simply shows that
ordinary routing is what performs the teardown. Reproduces deterministically (6/6 repeat runs).

### See it in a browser

```bash
pnpm build && pnpm preview   # http://localhost:3000
```

The fetch takes ~5s; act while the page shows `child fetch status: pending` (it shows a "window
OPEN" hint). If you wait until it says the fetch finished, you'll see the green "OK" state (no bug) -
reload and try again.

- **Navigation variant:** open `/loading`, then - while status is `pending` - click _"Go to the
  result page"_. On `/result` you should see `status: pending`, `data: null`, `error: null`, and a
  red **BUG** message.
- **Unmount variant:** open `/unmount`, then - while status is `pending` - click _"Unmount child…"_.
  The observed `status` stays `pending` with a red **BUG** message.

In both, a correct Nuxt would show `status: idle` (green) instead.

## Expected vs actual

- **Expected:** after an in-flight request is aborted on unmount, the composable settles
  deterministically - `status` back to `'idle'` (matching the existing user-abort branch).
- **Actual:** `status` stays `'pending'` indefinitely, with `data` and `error` both empty.

## Proposed fix

Settle the state in `_off()` right where it aborts and invalidates the request - the same spot the
regression was introduced:

```diff
  // packages/nuxt/src/app/composables/asyncData.ts  (inside `_off`)
  if (nuxtApp._asyncDataPromises[key]) {
    asyncData._abortController?.abort(new DOMException('AsyncData request cancelled by unmount', 'AbortError'))
    delete nuxtApp._asyncDataPromises[key]
+   // Settle the state we just invalidated so consumers can't observe a stuck non-terminal status.
+   asyncData.status.value = 'idle'
  }
```

Validated in this reproduction: patching the installed Nuxt with the line above flips the observed
`status` from `'pending'` to `'idle'` after teardown in **both** variants (the limbo disappears),
while the control (a normal, non-torn-down fetch) still settles to `'success'`.

## Environment

- Nuxt: **4.5.1** (regressed in 4.5.0; unaffected in 4.4.8)
- Node: v24, plain Node preset - no special hosting required.

---
'minnow': patch
---

Framework typings: `dist/types/elements.d.ts` no longer imports `File` and `FileList` from the
package (they are browser types, used by File Upload), so the React, Preact, Solid, Vue, and Svelte
typings compile again.

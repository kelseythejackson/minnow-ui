# Changesets

Minnow versions with [Changesets](https://github.com/changesets/changesets)
(`docs/decisions.md`, decision 5). Every PR that changes published behavior adds a changeset:

```sh
npx changeset
```

Pick the bump (patch, minor, major) and describe the change for the changelog. Breaking
changes to public API, parts, or tokens need a changeset (CLAUDE.md section 8).

`npx changeset status` shows the pending release. Versioning and publishing happen in a
separate release step; do not run `changeset publish` locally.

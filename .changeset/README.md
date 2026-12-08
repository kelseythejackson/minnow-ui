# Changesets

Minnow versions with [Changesets](https://github.com/changesets/changesets)
(`docs/decisions.md`, decision 5). Every PR that changes published behavior adds a changeset:

```sh
npx changeset
```

Pick the bump (patch, minor, major) and describe the change for the changelog. Breaking
changes to public API, parts, or tokens need a changeset (CLAUDE.md section 8).

Name each element the change affects as `<minnow-name>` (or `minnow-name` in code): the docs
site files the change under every component it names, in that component's History and with links
on the docs site's Changelog page (`site/scripts/changelog.mjs`). A change that names no element
appears only on the changelog page. When a release note covers several components, give each its
own bullet naming its element; a component's History shows the bullet that names it.

`npx changeset status` shows the pending release. Versioning and publishing happen in a
separate release step; do not run `changeset publish` locally.

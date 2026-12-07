/**
 * Package-internal contract between `<minnow-tag-group>` and `<minnow-tag>` (not public API;
 * tag.spec.md). Card's `feedArticle` is the model.
 *
 * `tag[tagItem]()` returns the tag's remove button when it can take focus (removable and enabled),
 * else `null`: the group uses it to choose where focus goes after a removal (decision E).
 * `tag[tagLabel]()` returns the tag's text, whitespace collapsed, for the group's "Apples removed"
 * status (decision F). The tag
 * sets its own `listitem` role from its parent (Stage 4 results). Kept in its own module so the
 * group needn't import the tag's class (the tag module imports the group to register both).
 */
export const tagItem = Symbol('minnow.tagItem');
export const tagLabel = Symbol('minnow.tagLabel');

/** A tag as the group sees it. */
export interface TagItem extends HTMLElement {
  [tagItem](): HTMLButtonElement | null;
  [tagLabel](): string;
}

/** Whether `node` is a `<minnow-tag>` that has upgraded (it has the hook). */
export function isTagItem(node: Node): node is TagItem {
  return node instanceof HTMLElement && typeof (node as Partial<TagItem>)[tagItem] === 'function';
}

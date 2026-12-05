# AGENTS.md

## Reviews and edits

- Treat questions and review requests as read-only. Inspect the relevant
  files, explain your findings, and show suggested changes when useful.
  Wait for an explicit request before editing files.
- When asked to edit, keep the change focused on the request.

## Code and style

- Follow the repository’s ESLint rules, Stylelint rules, and TypeScript
  configuration. Before editing code, read the lint rules and file-specific overrides that apply to the change. Before finishing, review the changed lines against those rules, even when lint execution was not requested.
- Before changing styles, locate the existing declarations in the SCSS files
  and check how they apply to the rendered markup.
- Put shared styles in the appropriate existing SCSS file.
- Preserve type safety. Do not suppress diagnostics, disable rules, or
  weaken configuration to make a change pass.

## Running checks

- Run lint and type checks only when I ask. Apply the configured rules
  while writing or suggesting code.
- Use `npm run lint:code` for ESLint, `npm run lint:style` for Stylelint,
  and `npm run lint:type` for TypeScript.
- When I request checks, report which commands ran and whether they passed.

## Previews and approval

- Treat “preview,” “show the diff,” and “just show” as requests to leave
  repository files untouched. Prepare the diff against the current working
  tree so it includes the user’s latest edits as context.
- Show every proposed change, either inline or in a linked full diff.
  Label excerpts as examples.
- When I say “apply,” apply the most recently agreed preview, including
  any correction in that message. If I name specific files, apply only
  that subset.
- When I ask for an undo option, save a reverse patch for just your changes
  and verify that it applies. Preserve my earlier edits.

## Book markup and styles

- Before carrying a change from one book to others, review the full
  relevant diff against HEAD, including shared components, SCSS, Markdown
  configuration, and each affected book’s existing outline.
- Treat heading levels, visual styles, and table-of-contents levels as
  separate decisions. Check which ones actually need to change for each
  book. Preserve the existing appearance unless I allow a visual change.
- Prefer simple global defaults with matching selector and mixin names.
# Issue tracker: Local Markdown

Issues and specs for this repo live as Markdown files in `.scratch/`.

## Conventions

- Keep one feature per directory: `.scratch/<feature-slug>/`.
- Store the feature spec at `.scratch/<feature-slug>/spec.md`.
- Store each implementation ticket at `.scratch/<feature-slug>/<ticket-slug>.md`.
- Record triage state in a `Status:` line near the top of each ticket file. See `triage-labels.md` for the allowed values.
- Append comments and conversation history under a `## Comments` heading at the bottom of the file.

## When a skill says "publish to the issue tracker"

Create a Markdown file under `.scratch/<feature-slug>/`, creating the feature directory when needed.

## When a skill says "fetch the relevant ticket"

Read the referenced file. The user will normally provide its path or ticket slug.

# Better Daily Notes

An Obsidian plugin that builds on the core Daily notes plugin.

## Commands

- **Open yesterday's daily note**
- **Open tomorrow's daily note**

"Yesterday" and "tomorrow" are relative to today's date, not to the note you have open. If the note doesn't exist, it is created with the folder, date format, and template from your core Daily notes settings, so that plugin must be turned on.

Obsidian fills in `{{date}}` and `{{time}}` in templates with the moment of creation, even for another day's note. Use `{{title}}` to get the note's own date.

## Development

- `npm install` installs dependencies.
- `npm run dev` rebuilds `main.js` on change.
- `npm test` type-checks, builds, and runs the tests.

To install it in a vault, copy `main.js` and `manifest.json` to `<vault>/.obsidian/plugins/better-daily-notes/`, then turn it on in Settings → Community plugins.

# Journalling Browser Extension

A simple, private browser extension for tracking daily activities and thoughts. Features editable entries, date selection, export/import, and wipe.

![Screenshot](screenshot.png)

## Features
- **Add Entries**: Multi-line text (Enter = new line, Shift+Enter = add).
- **Edit/Delete**: Per-entry buttons.
- **Export/Import**: TXT or CSV (for Excel/Sheets).
- **Wipe All**: Clear everything.
- **Offline & Private**: Local storage only.

## Installation
1. Create `journalling` folder.
2. Save `manifest.json`, `popup.html`, `popup.js`.
3. Chrome/Edge: `chrome://extensions/` → Developer mode → Load unpacked → Select folder.
4. Click icon to open.

## Usage
- Type → Add Entry (or Shift+Enter).
- Edit text/date → Save.
- Export/Import via buttons.

## Files
- `manifest.json`: Metadata.
- `popup.html`: UI.
- `popup.js`: Logic.

## Troubleshooting
- Reload extension if entries not showing.
- CSV format: "Date,Entry" (YYYY-MM-DD).

## License
MIT License. © 2023 [Your Name]. See LICENSE for details.

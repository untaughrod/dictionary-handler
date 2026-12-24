# Dictionary Handler

This plugin handles new dictionary entries directly from the plugin's settings tab, where the user can add new words or terms, and it updates the custom dictionary of that particular vault.

# Custom Dictionary Manager for Obsidian

This is a desktop-only Obsidian plugin that provides a clean, user-friendly interface to manage your custom spellcheck dictionary directly from the settings tab.

By default, Obsidian lets you right-click to "Add to dictionary," but it doesn't provide a way to view, edit, or remove those words without digging into hidden system folders. This plugin solves that by bringing your entire custom dictionary into an interactive, visually pleasing settings menu.

## Features

- **Visual Word Cloud Layout:** Dictionary entries are displayed as neat, tag-like chips that wrap naturally across the screen to maximize horizontal space.
- **Quick Add:** A dedicated input field allows you to quickly add multiple new terms—perfect for setting up a new vault with project-specific terminology, character names, or research jargon.
- **Double-Click to Edit:** Existing words are locked to prevent accidental changes. Simply double-click a word tag to unlock and edit it.
- **Auto-Save:** Click away from a word after editing, and your changes are saved instantly.
- **Easy Deletion:** To remove a word from your dictionary, double-click it, delete the text so the box is empty, and click away.
- **Global Sync:** Edits made here update the global Obsidian dictionary, meaning your changes apply across all your desktop vaults automatically.

## Important Limitations

1. **Desktop Only:** This plugin relies on standard file-system access to locate Obsidian's global dictionary file. Because mobile operating systems (iOS/Android) use native OS spellchecking and restrict file access, **this plugin does not work on mobile**. It will automatically disable itself on mobile devices.
2. **App Restart Required:** While this plugin updates the dictionary file instantly, Obsidian's underlying spelling engine only reads this file when the app launches. **You must completely close and restart Obsidian** for the red squiggly lines to disappear under newly added words (or reappear under deleted ones).

## Installation (Manual)

Since this plugin is not yet in the community directory, you can install it manually:

1. Download the `main.js` and `manifest.json` files.
2. Inside your Obsidian vault, navigate to the hidden `.obsidian/plugins/` folder.
3. Create a new folder named `custom-dictionary-manager` (or similar).
4. Place the downloaded files into this new folder.
5. Open Obsidian, go to **Settings > Community plugins**, disable "Safe mode" (if enabled), and toggle the switch to turn on the plugin.

## How to Use

1. Open Obsidian Settings and scroll down to **Custom Dictionary Manager** under your Community Plugins.
2. **To add a word:** Type it into the "Add new word" box and click the button.
3. **To edit a word:** Double-click any existing word chip, type your correction, and click anywhere else on the screen to save.
4. **To delete a word:** Double-click the word, delete all the text inside the chip, and click anywhere else.

## Support

Found a bug or have an idea? Open an issue on this repo's [Issues page](https://github.com/untaughrod/dictionary-handler/issues). For anything else, email [support@untaughrod.com](mailto:support@untaughrod.com).

---

_Note: This plugin edits the `Custom Dictionary.txt` file located in your system's app data folder (e.g., `%APPDATA%\obsidian\` on Windows or `~/Library/Application Support/obsidian/` on macOS)._

import {
	App,
	Plugin,
	PluginSettingTab,
	Setting,
	Notice,
	Platform,
} from 'obsidian';
// We use standard Node.js modules to access the local file system.
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

export default class CustomDictionaryPlugin extends Plugin {
	async onload() {
		// Add the settings tab to Obsidian's settings menu
		this.addSettingTab(new DictionarySettingTab(this.app, this));
		// this checks if the opened session is happeing in a mobile or desktop environment, and shows a warning.
		if (!Platform.isDesktopApp) {
			new Notice(
				'Custom Dictionary Manager is only supported on Desktop.',
			);
			return;
		}
	}
}

class DictionarySettingTab extends PluginSettingTab {
	plugin: CustomDictionaryPlugin;
	dictionaryPath: string;

	constructor(app: App, plugin: CustomDictionaryPlugin) {
		super(app, plugin);
		this.plugin = plugin;
		this.dictionaryPath = this.getDictionaryPath();
	}

	// Determines the global path to Obsidian's dictionary file based on the OS
	getDictionaryPath(): string {
		const platform = os.platform();
		const homeDir = os.homedir();
		let basePath = '';

		if (platform === 'win32') {
			basePath = path.join(homeDir, 'AppData', 'Roaming', 'obsidian');
		} else if (platform === 'darwin') {
			basePath = path.join(
				homeDir,
				'Library',
				'Application Support',
				'obsidian',
			);
		} else if (platform === 'linux') {
			basePath = path.join(homeDir, '.config', 'obsidian');
		}

		return path.join(basePath, 'Custom Dictionary.txt');
	}

	// Reads the file, filters out empty lines and the Obsidian checksum
	getWords(): string[] {
		if (!fs.existsSync(this.dictionaryPath)) {
			return [];
		}
		const content = fs.readFileSync(this.dictionaryPath, 'utf8');
		const lines = content.split('\n');

		return lines
			.map((line) => line.trim())
			.filter(
				(line) => line.length > 0 && !line.startsWith('checksum_v1'),
			);
	}

	// Saves the array of words back to the txt file
	saveWords(words: string[]) {
		// Ensure words are unique and sorted alphabetically for neatness
		const uniqueWords = Array.from(new Set(words)).sort();

		// Obsidian recreates the checksum automatically when you use the native UI.
		// We don't need to generate one ourselves—deleting it is completely safe.
		const content = uniqueWords.join('\n') + '\n';

		try {
			fs.writeFileSync(this.dictionaryPath, content, 'utf8');
			new Notice(
				'Dictionary updated! Restart Obsidian for changes to take effect.',
			);
		} catch (error) {
			new Notice('Failed to save dictionary. Check console for errors.');
			console.error(error);
		}
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl('h2', { text: 'Custom Dictionary Manager' });

		// --- 1. NEW: DISCLAIMER / INFO BOX ---
		const infoBox = containerEl.createDiv();
		// Styling it like an Obsidian callout
		infoBox.style.backgroundColor = 'var(--background-modifier-message)';
		infoBox.style.padding = '12px 16px';
		infoBox.style.borderRadius = '8px';
		infoBox.style.marginBottom = '20px';
		infoBox.style.borderLeft = '4px solid var(--interactive-accent)';

		infoBox.createEl('div', {
			text: 'Restart required for spellchecker to update',
			cls: 'setting-item-name',
			attr: { style: 'margin-bottom: 6px; font-weight: bold;' },
		});
		infoBox.createEl('div', {
			text: 'Your changes are saved to the dictionary file instantly. However, Obsidian’s spellchecker only reads this file when the app first launches. You must completely close and reopen Obsidian for it to stop putting red lines under your new words.',
			cls: 'setting-item-description',
		});

		if (!fs.existsSync(this.dictionaryPath)) {
			containerEl.createEl('p', {
				text: `Could not find dictionary file at: ${this.dictionaryPath}`,
			});
			return;
		}

		let words = this.getWords();

		// 2. INPUT FIELD FOR NEW WORDS
		let newWord = '';
		new Setting(containerEl)
			.setName('Add new word')
			.setDesc('Type a term you use often and hit Add.')
			.addText((text) =>
				text.setPlaceholder('e.g., Obsidian').onChange((value) => {
					newWord = value;
				}),
			)
			.addButton((btn) =>
				btn
					.setButtonText('Add Word')
					.setCta()
					.onClick(() => {
						if (newWord.trim()) {
							words.push(newWord.trim());
							this.saveWords(words);
							this.display(); // Re-render to show the new word
						}
					}),
			);

		containerEl.createEl('br');
		containerEl.createEl('h3', { text: 'Existing Dictionary Entries' });
		containerEl.createEl('p', {
			text: 'Double-click a word to unlock and edit it. To delete a word, clear the text box and click away.',
			cls: 'setting-item-description',
		});

		// 3. CUSTOM FLEX CONTAINER
		const wordsContainer = containerEl.createDiv();
		wordsContainer.style.display = 'flex';
		wordsContainer.style.flexWrap = 'wrap';
		// INCREASED: The space between the individual word blocks
		wordsContainer.style.gap = '12px';
		wordsContainer.style.marginTop = '15px';

		// 4. RENDER WORDS AS CHIPS
		words.forEach((word, index) => {
			const inputEl = wordsContainer.createEl('input', {
				type: 'text',
				value: word,
			});

			// INCREASED: +4 to the 'ch' calculation so text has room to breathe with the new padding
			inputEl.style.width = `${Math.max(word.length + 4, 6)}ch`;
			// INCREASED: Internal padding of the text box (top/bottom, left/right)
			inputEl.style.padding = '6px 14px';
			inputEl.style.borderRadius = '6px';
			inputEl.style.border =
				'1px solid var(--background-modifier-border)';
			inputEl.style.background = 'var(--background-primary-alt)';
			inputEl.style.color = 'var(--text-normal)';
			inputEl.style.textAlign = 'center';
			// Keeps the padding from expanding the box beyond our desired width
			inputEl.style.boxSizing = 'border-box';

			inputEl.readOnly = true;
			inputEl.style.opacity = '0.7';
			inputEl.style.cursor = 'pointer';

			// INCREASED: Update dynamic resizing calculation to match the new width logic
			inputEl.addEventListener('input', () => {
				inputEl.style.width = `${Math.max(inputEl.value.length + 4, 6)}ch`;
			});

			inputEl.addEventListener('dblclick', () => {
				inputEl.readOnly = false;
				inputEl.style.opacity = '1';
				inputEl.style.cursor = 'text';
				inputEl.style.border = '1px solid var(--interactive-accent)';
				inputEl.focus();
			});

			inputEl.addEventListener('blur', () => {
				const newValue = inputEl.value.trim();

				if (newValue === '') {
					words.splice(index, 1);
					this.saveWords(words);
					this.display();
				} else if (newValue !== word) {
					words[index] = newValue;
					this.saveWords(words);
					this.display();
				} else {
					inputEl.readOnly = true;
					inputEl.style.opacity = '0.7';
					inputEl.style.cursor = 'pointer';
					inputEl.style.border =
						'1px solid var(--background-modifier-border)';
				}
			});
		});
	}
}

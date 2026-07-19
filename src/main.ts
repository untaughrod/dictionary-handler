import { App, Plugin, PluginSettingTab, Setting, Notice } from 'obsidian';
// We use standard Node.js modules to access the local file system.
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

export default class CustomDictionaryPlugin extends Plugin {
	async onload() {
		// Add the settings tab to Obsidian's settings menu
		this.addSettingTab(new DictionarySettingTab(this.app, this));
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

		if (!fs.existsSync(this.dictionaryPath)) {
			containerEl.createEl('p', {
				text: `Could not find dictionary file at: ${this.dictionaryPath}`,
			});
			return;
		}

		let words = this.getWords();

		// 1. INPUT FIELD FOR NEW WORDS (Kept as a standard Setting row)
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

		// 2. CUSTOM FLEX CONTAINER FOR WORD-CLOUD LAYOUT
		const wordsContainer = containerEl.createDiv();
		// Standard flexbox rules to make items flow like words in a paragraph
		wordsContainer.style.display = 'flex';
		wordsContainer.style.flexWrap = 'wrap';
		wordsContainer.style.gap = '8px'; // Space between words
		wordsContainer.style.marginTop = '15px';

		// 3. RENDER WORDS AS INLINE "CHIPS"
		words.forEach((word, index) => {
			// Create a raw HTML input element instead of an Obsidian Setting wrapper
			const inputEl = wordsContainer.createEl('input', {
				type: 'text',
				value: word,
			});

			// --- Styling to make it look like a neat tag ---
			// The 'ch' unit makes the width perfectly match the character count + 2 for padding
			inputEl.style.width = `${Math.max(word.length + 2, 4)}ch`;
			inputEl.style.padding = '4px 8px';
			inputEl.style.borderRadius = '4px';
			inputEl.style.border =
				'1px solid var(--background-modifier-border)';
			inputEl.style.background = 'var(--background-primary-alt)';
			inputEl.style.color = 'var(--text-normal)';
			inputEl.style.textAlign = 'center';

			// --- Initial Locked State ---
			inputEl.readOnly = true;
			inputEl.style.opacity = '0.7';
			inputEl.style.cursor = 'pointer';

			// --- Dynamic Resizing ---
			// Expands or shrinks the field naturally as the user types a new word
			inputEl.addEventListener('input', () => {
				inputEl.style.width = `${Math.max(inputEl.value.length + 2, 4)}ch`;
			});

			// --- Interaction Events ---
			inputEl.addEventListener('dblclick', () => {
				inputEl.readOnly = false;
				inputEl.style.opacity = '1';
				inputEl.style.cursor = 'text';
				inputEl.style.border = '1px solid var(--interactive-accent)'; // Highlight border
				inputEl.focus();
			});

			inputEl.addEventListener('blur', () => {
				const newValue = inputEl.value.trim();

				if (newValue === '') {
					// Delete
					words.splice(index, 1);
					this.saveWords(words);
					this.display();
				} else if (newValue !== word) {
					// Update
					words[index] = newValue;
					this.saveWords(words);
					this.display();
				} else {
					// If they didn't change anything, just re-lock it visually without saving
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

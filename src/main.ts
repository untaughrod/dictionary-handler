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

		// 1. INPUT FIELD FOR NEW WORDS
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
					.setCta() // Makes the button visually prominent (Obsidian's primary accent color)
					.onClick(() => {
						if (newWord.trim()) {
							words.push(newWord.trim());
							this.saveWords(words);
							this.display(); // Re-render the settings page to show the new word
						}
					}),
			);

		containerEl.createEl('br');
		containerEl.createEl('h3', { text: 'Existing Dictionary Entries' });
		containerEl.createEl('p', {
			text: 'Double-click a word to unlock and edit it. To delete a word, clear the text box and click away.',
			cls: 'setting-item-description',
		});

		// 2. RENDER EXISTING WORDS AS LOCKED FIELDS
		words.forEach((word, index) => {
			const setting = new Setting(containerEl).addText((text) => {
				text.setValue(word);

				// Set initial "locked" state
				text.inputEl.readOnly = true;
				text.inputEl.style.opacity = '0.6';
				text.inputEl.style.cursor = 'pointer';

				// Unlock on double-click
				text.inputEl.addEventListener('dblclick', () => {
					text.inputEl.readOnly = false;
					text.inputEl.style.opacity = '1';
					text.inputEl.style.cursor = 'text';
					text.inputEl.focus();
				});

				// Save and re-lock when the user clicks away (i.e. loses focus)
				text.inputEl.addEventListener('blur', () => {
					const newValue = text.getValue().trim();

					// Re-lock visuals
					text.inputEl.readOnly = true;
					text.inputEl.style.opacity = '0.6';
					text.inputEl.style.cursor = 'pointer';

					if (newValue === '') {
						// If empty, delete the word from the array
						words.splice(index, 1);
						this.saveWords(words);
						this.display();
					} else if (newValue !== word) {
						// If changed, update the specific entry
						words[index] = newValue;
						this.saveWords(words);
						this.display();
					}
				});
			});
		});
	}
}

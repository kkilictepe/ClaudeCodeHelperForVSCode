# Claude Code Helper For VS Code

A VS Code extension that makes it easy to insert file paths and code selection references into Claude Code's chat input using the `@mention` format.

## Features

### 1. Add File Reference to Claude Code
Right-click a file in the Explorer or use the editor toolbar button to instantly insert a file reference into Claude Code's chat input.

- **Explorer Context Menu**: Right-click any file → "Add File Reference to Claude Code"
- **Editor Toolbar Button**: "Add File to Claude Code" button in the editor title bar
- Supports multi-file selection (Ctrl+Click multiple files)
- Folders are referenced with trailing slash (`@src/components/`)
- References use relative paths: `@src/utils/helper.ts`

### 2. Add Selection Reference to Claude Code
Select lines in the editor and insert them as a code reference into Claude Code's chat.

- **Editor Context Menu**: Select text → Right-click → "Add Selection Reference to Claude Code"
- **Editor Toolbar Button**: "Add Selection to Claude Code" button (appears when text is selected)
- References include line numbers: `@src/app.ts#5-10`
- Direct insertion into Claude Code (when installed) — no paste needed
- Fallback to clipboard if Claude Code extension is not available

## Installation

### Step 1: Build the Extension
```bash
cd ClaudeCodeExtensionExtension
npm install
npm run compile
npx @vscode/vsce package
```

This creates a `claude-code-helper-for-vscode-0.0.1.vsix` file.

### Step 2: Install in VS Code
1. Open VS Code
2. Go to **Extensions** (Ctrl+Shift+X)
3. Click the three dots menu (top-right)
4. Select **Install from VSIX...**
5. Navigate to and select the `.vsix` file from your project folder

The extension will now be installed and available every time you start VS Code.

### Requirements
- VS Code 1.85.0 or later
- Claude Code extension (optional, but recommended for seamless insertion)

## Usage

### Adding a File Reference
1. **Explorer**: Right-click a file → "Add File Reference to Claude Code"
   - Or: Click "Add File to Claude Code" button in the editor toolbar
2. Reference is copied to clipboard and Claude Code input is focused
3. Press `Ctrl+V` to paste the reference into your chat

### Adding a Selection Reference
1. **Editor**: Select lines of code
2. Right-click → "Add Selection Reference to Claude Code"
   - Or: Click "Add Selection to Claude Code" toolbar button
3. Reference is inserted directly into Claude Code's chat input if available, or copied to clipboard
4. If copied to clipboard (Claude Code not available):
   - Press `Ctrl+V` in Claude Code to paste

## Reference Format

The extension generates references in Claude Code's native `@mention` format:

| Reference | Example |
|-----------|---------|
| Whole file | `@src/utils/helper.ts` |
| Single line | `@src/app.ts#42` |
| Line range | `@src/app.ts#5-10` |
| Folder | `@src/components/` |

## Edge Cases Handled

- ✅ Files outside workspace (skipped with warning)
- ✅ Multi-root workspaces (each file resolved to its workspace root)
- ✅ Multiple file selection (joined with spaces)
- ✅ No workspace folder (error message)
- ✅ Windows path separators (automatically converted to forward slashes)
- ✅ Virtual filesystems (skipped gracefully)
- ✅ Readonly files (toolbar button hidden)
- ✅ Claude Code not installed (falls back to clipboard)

## Settings

Configure the extension via `settings.json`:

```json
"claudeCodeHelper.showStatusBarMessage": true
```

- `true` (default): Show status bar message after copying references
- `false`: Silent operation (no status bar feedback)

## Development

### Prerequisites
- Node.js 18+
- npm

### Setup
```bash
cd ClaudeCodeExtensionExtension
npm install
npm run compile
```

### Running in Development
Press `F5` to launch the Extension Development Host. This opens a new VS Code window with the extension loaded.

### Build & Package
```bash
npm run compile       # Compile TypeScript
npm run watch        # Watch for changes (auto-compile)
npm run vscode:prepublish  # Prepare for publishing
```

To create a `.vsix` package for distribution:
```bash
npx @vscode/vsce package
```

## Testing

In the Extension Development Host:

1. **Test Explorer File Reference**:
   - Right-click a file in Explorer
   - Verify "Add File Reference to Claude Code" appears
   - Click it and check clipboard contains `@relative/path`
   - If Claude Code is open, verify input gets focus

2. **Test Multiple Files**:
   - Ctrl+Click multiple files in Explorer
   - Right-click and select command
   - Verify clipboard contains `@file1 @file2`

3. **Test Selection Reference**:
   - Select lines in editor
   - Right-click → "Add Selection Reference to Claude Code"
   - If Claude Code is open: reference appears in chat input
   - Otherwise: check clipboard for `@file#start-end`

4. **Test Toolbar Buttons**:
   - Open a file → "Add File to Claude Code" button visible
   - Select text → "Add Selection to Claude Code" button appears
   - Click buttons to verify functionality

5. **Test Edge Cases**:
   - Right-click folder → reference ends with `/`
   - Right-click file outside workspace → warning shown
   - Use commands with no workspace → error shown

## Troubleshooting

### References not appearing in Claude Code
- Ensure Claude Code extension is installed
- Claude Code's input panel must be open/focused
- Try pressing `Ctrl+V` to paste if using clipboard mode

### Button not appearing in toolbar
- Selection button only shows when text is selected
- File button shows for file editors (not for settings/output panels)
- Try reloading the window (Cmd+Shift+P → "Developer: Reload Window")

### Path resolution issues
- Make sure you have a workspace folder open (not single file)
- Files must be within an open workspace folder
- Check the error message for details

## Contributing

Found a bug or have a feature request? Please open an issue on GitHub.

## License

MIT

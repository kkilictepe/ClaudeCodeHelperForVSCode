import * as vscode from 'vscode';
import * as path from 'path';

const CMD_EXPLORER = 'claude-code-helper.addExplorerFileReference';
const CMD_EDITOR   = 'claude-code-helper.addEditorSelectionReference';

const CLAUDE_INSERT_AT_MENTION = 'claude-vscode.insertAtMention';
const CLAUDE_FOCUS             = 'claude-vscode.focus';

const CMD_CODEX_EXPLORER = 'claude-code-helper.addExplorerFileToCodex';
const CMD_CODEX_EDITOR   = 'claude-code-helper.addEditorSelectionToCodex';

const CODEX_OPEN_SIDEBAR  = 'chatgpt.openSidebar';
const CODEX_ADD_FILE      = 'chatgpt.addFileToThread';
const CODEX_ADD_SELECTION = 'chatgpt.addToThread';

export function activate(context: vscode.ExtensionContext): void {
    context.subscriptions.push(
        vscode.commands.registerCommand(
            CMD_EXPLORER,
            (clickedUri: vscode.Uri, allSelectedUris: vscode.Uri[]) => {
                return handleExplorerFileReference(clickedUri, allSelectedUris);
            }
        ),
        vscode.commands.registerCommand(
            CMD_EDITOR,
            () => {
                return handleEditorSelectionReference();
            }
        ),
        vscode.commands.registerCommand(
            CMD_CODEX_EXPLORER,
            (...args: any[]) => {
                return handleExplorerFileToCodex(...args);
            }
        ),
        vscode.commands.registerCommand(
            CMD_CODEX_EDITOR,
            () => {
                return handleEditorSelectionToCodex();
            }
        )
    );
}

export function deactivate(): void {}

async function handleExplorerFileReference(...args: any[]): Promise<void> {
    console.log('Raw arguments:', args);
    console.log('Arguments length:', args.length);
    args.forEach((arg, i) => {
        console.log(`Argument ${i}:`, arg);
        console.log(`Argument ${i} type:`, typeof arg);
        console.log(`Argument ${i} keys:`, arg && typeof arg === 'object' ? Object.keys(arg) : 'N/A');
    });

    // Extract the URIs from arguments
    const clickedUri = args[0];
    const allSelectedUris = args[1];

    console.log('Extracted - clickedUri:', clickedUri);
    console.log('Extracted - allSelectedUris:', allSelectedUris);

    const uris: vscode.Uri[] = (allSelectedUris && Array.isArray(allSelectedUris) && allSelectedUris.length > 0)
        ? allSelectedUris
        : (clickedUri ? [clickedUri] : []);

    console.log('Resolved URIs:', uris);

    if (uris.length === 0) {
        vscode.window.showWarningMessage('Claude Code Helper: No file selected.');
        return;
    }

    const references = await buildFileReferences(uris);
    if (references === null) {
        return;
    }

    const referenceText = references.join(' ');
    console.log('Final reference text:', referenceText);

    // Try direct insertion first (works from editor toolbar context)
    const hasInsertCommand = await isCommandAvailable(CLAUDE_INSERT_AT_MENTION);
    if (hasInsertCommand) {
        try {
            console.log('Attempting direct insertion via insertAtMention...');
            await vscode.commands.executeCommand(CLAUDE_FOCUS);
            await vscode.env.clipboard.writeText(referenceText);
            await vscode.commands.executeCommand(CLAUDE_INSERT_AT_MENTION);
            console.log('Direct insertion succeeded');

            const config = vscode.workspace.getConfiguration('claudeCodeHelper');
            if (config.get<boolean>('showStatusBarMessage', true)) {
                const label = uris.length === 1 ? 'File reference' : `${uris.length} file references`;
                vscode.window.setStatusBarMessage(
                    `$(clippy) ${label} inserted`,
                    3000
                );
            }
            return;
        } catch (error) {
            console.log('Direct insertion failed, trying clipboard fallback:', error);
        }
    }

    // Fallback: clipboard + Ctrl+V
    console.log('Using clipboard fallback...');
    try {
        await vscode.env.clipboard.writeText(referenceText);
        console.log('Clipboard write complete');
    } catch (clipboardError) {
        console.log('CLIPBOARD ERROR:', clipboardError);
        vscode.window.showErrorMessage(`Clipboard write failed: ${clipboardError}`);
        return;
    }

    try {
        await vscode.commands.executeCommand(CLAUDE_FOCUS);
        console.log('Claude Code focused');
    } catch (error) {
        console.log('Claude Code focus failed (expected if not open):', error);
    }

    const config = vscode.workspace.getConfiguration('claudeCodeHelper');
    if (config.get<boolean>('showStatusBarMessage', true)) {
        const label = uris.length === 1 ? 'File reference' : `${uris.length} file references`;
        vscode.window.setStatusBarMessage(
            `$(clippy) ${label} copied — press Ctrl+V in Claude Code`,
            5000
        );
    }
}

async function handleExplorerFileToCodex(...args: any[]): Promise<void> {
    console.log('Codex: Raw arguments:', args);
    console.log('Codex: Arguments length:', args.length);

    // Extract the URIs from arguments
    const clickedUri = args[0];
    const allSelectedUris = args[1];

    const uris: vscode.Uri[] = (allSelectedUris && Array.isArray(allSelectedUris) && allSelectedUris.length > 0)
        ? allSelectedUris
        : (clickedUri ? [clickedUri] : []);

    console.log('Codex: Resolved URIs:', uris);

    if (uris.length === 0) {
        vscode.window.showWarningMessage('Claude Code Helper: No file selected.');
        return;
    }

    // Filter to file-scheme URIs only
    const validUris: vscode.Uri[] = [];
    const warnings: string[] = [];

    for (const uri of uris) {
        if (uri.scheme !== 'file') {
            warnings.push(`Skipped non-file URI: ${uri.toString()}`);
        } else {
            validUris.push(uri);
        }
    }

    if (validUris.length === 0) {
        vscode.window.showErrorMessage(
            'Claude Code Helper: No file URIs found (non-file schemes were skipped).'
        );
        return;
    }

    if (warnings.length > 0) {
        vscode.window.showWarningMessage(
            `Claude Code Helper: ${warnings.length} non-file URI(s) were skipped.`
        );
    }

    // Check if Codex is available
    const hasCodexCommand = await isCommandAvailable(CODEX_ADD_FILE);

    if (hasCodexCommand) {
        try {
            console.log('Codex: Attempting to add files to Codex...');
            await vscode.commands.executeCommand(CODEX_OPEN_SIDEBAR);

            for (const uri of validUris) {
                console.log('Codex: Adding file:', uri.fsPath);
                await vscode.commands.executeCommand(CODEX_ADD_FILE, uri);
            }

            const config = vscode.workspace.getConfiguration('claudeCodeHelper');
            if (config.get<boolean>('showStatusBarMessage', true)) {
                const label = validUris.length === 1 ? 'File' : `${validUris.length} files`;
                vscode.window.setStatusBarMessage(
                    `$(clippy) ${label} added to Codex`,
                    3000
                );
            }
            return;
        } catch (error) {
            console.log('Codex: Command execution failed:', error);
        }
    }

    // Fallback: clipboard mode
    console.log('Codex: Using clipboard fallback...');
    const references = await buildFileReferences(validUris);
    if (references === null) {
        return;
    }

    const referenceText = references.join(' ');
    console.log('Codex: Fallback reference text:', referenceText);

    try {
        await vscode.env.clipboard.writeText(referenceText);
        console.log('Codex: Clipboard write complete');
    } catch (clipboardError) {
        console.log('Codex: CLIPBOARD ERROR:', clipboardError);
        vscode.window.showErrorMessage(`Clipboard write failed: ${clipboardError}`);
        return;
    }

    const config = vscode.workspace.getConfiguration('claudeCodeHelper');
    if (config.get<boolean>('showStatusBarMessage', true)) {
        const label = validUris.length === 1 ? 'File reference' : `${validUris.length} file references`;
        vscode.window.setStatusBarMessage(
            `$(clippy) ${label} copied — paste into Codex`,
            5000
        );
    }
}

async function buildFileReferences(uris: vscode.Uri[]): Promise<string[] | null> {
    console.log('buildFileReferences called with:', uris);

    const workspaceFolders = vscode.workspace.workspaceFolders;
    console.log('Workspace folders:', workspaceFolders);

    const results: string[] = [];
    const warnings: string[] = [];

    for (const uri of uris) {
        console.log('Processing URI:', uri, 'scheme:', uri.scheme, 'fsPath:', uri.fsPath);

        if (uri.scheme !== 'file') {
            warnings.push(`Skipped non-file URI: ${uri.toString()}`);
            continue;
        }

        const ref = await buildSingleReference(uri, workspaceFolders);
        console.log('Built reference for', uri.fsPath, ':', ref);

        if (ref !== null) {
            results.push(ref);
        } else {
            warnings.push(`Outside workspace: ${uri.fsPath}`);
        }
    }

    if (warnings.length > 0 && results.length === 0) {
        vscode.window.showErrorMessage(
            'Claude Code Helper: No files could be resolved relative to the workspace. ' +
            'Make sure you have a workspace folder open.'
        );
        return null;
    }

    if (warnings.length > 0) {
        vscode.window.showWarningMessage(
            `Claude Code Helper: ${warnings.length} file(s) could not be resolved ` +
            `and were skipped.`
        );
    }

    return results;
}

async function buildSingleReference(
    uri: vscode.Uri,
    workspaceFolders: readonly vscode.WorkspaceFolder[] | undefined
): Promise<string | null> {
    if (!workspaceFolders || workspaceFolders.length === 0) {
        return null;
    }

    const folder = vscode.workspace.getWorkspaceFolder(uri);
    if (!folder) {
        return null;
    }

    const relativePath = path
        .relative(folder.uri.fsPath, uri.fsPath)
        .replace(/\\/g, '/');

    let finalRef = `@${relativePath}`;

    // Check if this URI is a directory
    try {
        const stat = await vscode.workspace.fs.stat(uri);
        if (stat.type === vscode.FileType.Directory) {
            finalRef = `@${relativePath}/`;
        }
    } catch {
        // If stat fails, treat as a file (safest fallback)
    }

    return finalRef;
}

async function handleEditorSelectionReference(): Promise<void> {
    const editor = vscode.window.activeTextEditor;

    if (!editor || editor.selection.isEmpty) {
        vscode.window.showWarningMessage(
            'Claude Code Helper: Please select some text first.'
        );
        return;
    }

    const claudeCodeAvailable = await isCommandAvailable(CLAUDE_INSERT_AT_MENTION);

    if (claudeCodeAvailable) {
        await vscode.commands.executeCommand(CLAUDE_INSERT_AT_MENTION);
        return;
    }

    await fallbackEditorReference(editor);
}

async function handleEditorSelectionToCodex(): Promise<void> {
    const editor = vscode.window.activeTextEditor;

    if (!editor || editor.selection.isEmpty) {
        vscode.window.showWarningMessage(
            'Claude Code Helper: Please select some text first.'
        );
        return;
    }

    const codexAvailable = await isCommandAvailable(CODEX_ADD_SELECTION);

    if (codexAvailable) {
        try {
            console.log('Codex: Adding selection to Codex...');
            // Execute selection add first while editor is still active
            await vscode.commands.executeCommand(CODEX_ADD_SELECTION);
            // Then open sidebar
            await vscode.commands.executeCommand(CODEX_OPEN_SIDEBAR);
            console.log('Codex: Selection added successfully');
            return;
        } catch (error) {
            console.log('Codex: Command execution failed:', error);
        }
    }

    // Fallback: clipboard mode for Codex
    console.log('Codex: Using clipboard fallback for selection...');
    const uri = editor.document.uri;
    const workspaceFolders = vscode.workspace.workspaceFolders;

    const ref = await buildSingleReference(uri, workspaceFolders);
    if (ref === null) {
        vscode.window.showErrorMessage(
            'Claude Code Helper: Cannot resolve file path relative to workspace, ' +
            'and Codex extension is not available.'
        );
        return;
    }

    const sel = editor.selection;
    const startLine = sel.start.line + 1;
    const endLine   = sel.end.line + 1;

    const lineRef = startLine === endLine
        ? `${ref}#${startLine}`
        : `${ref}#${startLine}-${endLine}`;

    try {
        await vscode.env.clipboard.writeText(lineRef);
        console.log('Codex: Clipboard write complete');
    } catch (clipboardError) {
        console.log('Codex: CLIPBOARD ERROR:', clipboardError);
        vscode.window.showErrorMessage(`Clipboard write failed: ${clipboardError}`);
        return;
    }

    vscode.window.setStatusBarMessage(
        `$(clippy) Selection reference copied — paste into Codex input`,
        5000
    );
}

async function isCommandAvailable(commandId: string): Promise<boolean> {
    const allCommands = await vscode.commands.getCommands(false);
    return allCommands.includes(commandId);
}

async function fallbackEditorReference(editor: vscode.TextEditor): Promise<void> {
    const uri = editor.document.uri;
    const workspaceFolders = vscode.workspace.workspaceFolders;

    const ref = await buildSingleReference(uri, workspaceFolders);
    if (ref === null) {
        vscode.window.showErrorMessage(
            'Claude Code Helper: Cannot resolve file path relative to workspace, ' +
            'and Claude Code extension is not available.'
        );
        return;
    }

    const sel = editor.selection;
    const startLine = sel.start.line + 1;
    const endLine   = sel.end.line + 1;

    const lineRef = startLine === endLine
        ? `${ref}#${startLine}`
        : `${ref}#${startLine}-${endLine}`;

    await vscode.env.clipboard.writeText(lineRef);

    try {
        await vscode.commands.executeCommand(CLAUDE_FOCUS);
    } catch {
        // Claude Code not open
    }

    vscode.window.setStatusBarMessage(
        `$(clippy) Selection reference copied — press Ctrl+V in Claude Code input`,
        5000
    );
}

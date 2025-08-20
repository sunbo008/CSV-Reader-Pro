import * as vscode from 'vscode';

function getWebviewContent(webview: vscode.Webview, context: vscode.ExtensionContext, title: string, csv: string) {
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, 'media', 'main.js'));
    const stylesUri = webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, 'media', 'styles.css'));
    const nonce = Math.random().toString(36).slice(2);

    const jsonCsv = JSON.stringify(csv).replace(/<\/script>/g, '<\\/script>');

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link href="${stylesUri}" rel="stylesheet" />
  <title>${title}</title>
</head>
<body>
  <div id="app"></div>
  <script nonce="${nonce}">window.__CSV__ = ${jsonCsv};</script>
  <script src="${scriptUri}" nonce="${nonce}"></script>
</body>
</html>`;
}

async function readActiveCsv(document?: vscode.TextDocument): Promise<{ csv: string; title: string } | undefined> {
    const doc = document ?? vscode.window.activeTextEditor?.document;
    if (!doc) { return; }
    if (doc.languageId !== 'csv' && !doc.fileName.toLowerCase().endsWith('.csv')) { return; }
    const csv = doc.getText();
    const title = `CSV: ${vscode.workspace.asRelativePath(doc.uri)}`;
    return { csv, title };
}

export function activate(context: vscode.ExtensionContext) {
    const disposable = vscode.commands.registerCommand('csvTable.open', async (uri?: vscode.Uri) => {
        let targetDoc: vscode.TextDocument | undefined;
        if (uri) {
            try {
                targetDoc = await vscode.workspace.openTextDocument(uri);
            } catch {
                // ignore and fallback
            }
        }

        const data = await readActiveCsv(targetDoc);
        if (!data) {
            vscode.window.showWarningMessage('请在 CSV 文件中运行或从资源管理器右键 CSV 调用命令');
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            'csvTable',
            data.title,
            vscode.ViewColumn.Active,
            {
                enableScripts: true,
                retainContextWhenHidden: true
            }
        );

        panel.webview.html = getWebviewContent(panel.webview, context, data.title, data.csv);
    });

    context.subscriptions.push(disposable);
}

export function deactivate() {}



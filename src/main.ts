import { app, BrowserWindow, ipcMain, dialog, IpcMainInvokeEvent } from 'electron';
import * as path from 'node:path';
import * as fs from 'node:fs';
import started from 'electron-squirrel-startup';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { parseMib } = require('mib-parsing-core-lib');
import type { ParseOptions } from 'mib-parsing-core-lib';
import * as snmp from 'net-snmp';
import { SnmpConfig, SnmpResult, OidTreeNode, ParsingResult } from './types/ipc';

// Vite defines these constants
declare const MAIN_WINDOW_VITE_DEV_SERVER_URL: string;
declare const MAIN_WINDOW_VITE_NAME: string;

// Helper: Transform flat symbols to tree
function transformToTree(symbols: Record<string, any>): OidTreeNode[] {
  const root: OidTreeNode[] = [];
  const map: Record<string, OidTreeNode> = {};

  const sortedKeys = Object.keys(symbols).sort((a, b) => {
    return symbols[a].oid.split('.').length - symbols[b].oid.split('.').length;
  });

  for (const name of sortedKeys) {
    const sym = symbols[name];
    const node: OidTreeNode = {
      id: name,
      name: name,
      oid: sym.oid,
      type: sym.type,
      description: sym.description,
      syntax: sym.syntax,
      children: []
    };
    map[sym.oid] = node;

    const parentOid = sym.oid.split('.').slice(0, -1).join('.');
    if (map[parentOid]) {
      map[parentOid].children?.push(node);
    } else {
      root.push(node);
    }
  }
  return root;
}

if (started) {
  app.quit();
}

const createWindow = () => {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
  }
};

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// --- IPC Handlers ---

ipcMain.handle('mib:select-path', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'openDirectory', 'multiSelections'],
    filters: [{ name: 'MIB Files', extensions: ['mib', 'txt', 'zip'] }],
  });
  return result.canceled ? null : result.filePaths;
});

ipcMain.handle('mib:select-save-path', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory'],
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('mib:select-json', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: 'JSON Files', extensions: ['json'] }],
  });
  return result.canceled ? null : result.filePaths;
});

ipcMain.handle('mib:start-parsing', async (event: IpcMainInvokeEvent, mibPaths: string[], savePath: string, mode: 'individual' | 'combined'): Promise<ParsingResult> => {
  try {
    const options: ParseOptions = {
      mode: mode === 'combined' ? 'merged' : 'separate',
    };

    event.sender.send('mib:parsing-progress', { total: 100, current: 10, message: '파싱 시작 중...' });

    const result = parseMib(mibPaths, options);

    event.sender.send('mib:parsing-progress', { total: 100, current: 80, message: '결과 저장 중...' });

    const outputPaths: string[] = [];
    if (mode === 'combined' && result.merged) {
      // Get base name from the first input path
      const firstPath = mibPaths[0];
      const stats = fs.statSync(firstPath);
      const baseName = stats.isDirectory()
        ? path.basename(firstPath)
        : path.basename(firstPath, path.extname(firstPath));

      const fileName = `${baseName}.json`;
      const fullPath = path.join(savePath, fileName);
      fs.writeFileSync(fullPath, JSON.stringify(result.merged, null, 2));
      outputPaths.push(fullPath);
    } else if (mode === 'individual' && result.modules) {
      for (const mod of result.modules) {
        const fileName = `${mod.moduleName}.json`;
        const fullPath = path.join(savePath, fileName);
        fs.writeFileSync(fullPath, JSON.stringify(mod, null, 2));
        outputPaths.push(fullPath);
      }
    }

    event.sender.send('mib:parsing-progress', { total: 100, current: 100, message: '완료!' });

    let message = `${outputPaths.length}개의 모듈이 성공적으로 변환되었습니다.`;
    let errorDetail: string | undefined = undefined;

    if (result.errors && result.errors.length > 0) {
      const failCount = result.errors.length;
      message += ` (${failCount}개 오류 발생)`;
      errorDetail = result.errors.map((e: any) => `[${path.basename(e.filePath)}] ${e.message}`).join('\n');
    }

    if (outputPaths.length === 0 && result.errors && result.errors.length > 0) {
      return {
        success: false,
        message: '파싱에 실패했습니다.',
        error: errorDetail
      };
    }

    return {
      success: true,
      message,
      outputPaths,
      error: errorDetail,
    };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Parsing failed:', error);
    return {
      success: false,
      message: '파싱 중 오류가 발생했습니다.',
      error: errorMessage,
    };
  }
});

ipcMain.handle('snmp:load-json', async (_event: IpcMainInvokeEvent, filePath: string): Promise<OidTreeNode[] | null> => {
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(raw);
    const symbols = data.symbols || (data.merged ? data.merged.symbols : {});
    return transformToTree(symbols);
  } catch (error) {
    console.error('Failed to load JSON:', error);
    return null;
  }
});

function getSessionOptions(config: SnmpConfig): any {
  return {
    port: config.port,
    version: config.version === 3 ? snmp.Version3 : (config.version === 1 ? snmp.Version2c : snmp.Version1),
    timeout: 5000,  // 5초 타임아웃
    retries: 1,     // 1회 재시도
  };
}

ipcMain.handle('snmp:test-connection', async (_event: IpcMainInvokeEvent, config: SnmpConfig): Promise<{ success: boolean; message: string }> => {
  return new Promise((resolve) => {
    try {
      const options = getSessionOptions(config);

      let session: any;
      if (config.version === 3 && config.v3) {
        const user: snmp.User = {
          name: config.v3.username,
          level: config.v3.level === 3 ? snmp.SecurityLevel.authPriv : (config.v3.level === 2 ? snmp.SecurityLevel.authNoPriv : snmp.SecurityLevel.noAuthNoPriv),
          authProtocol: config.v3.authProtocol === 'sha' ? snmp.AuthProtocols.sha : snmp.AuthProtocols.md5,
          authKey: config.v3.authKey,
          privProtocol: config.v3.privProtocol === 'aes' ? snmp.PrivProtocols.aes : snmp.PrivProtocols.des,
          privKey: config.v3.privKey,
        };
        session = snmp.createV3Session(config.host, user, options as snmp.SessionOptionsV3);
      } else {
        session = snmp.createSession(config.host, config.community || 'public', options);
      }

      session.get(['1.3.6.1.2.1.1.2.0'], (error: any) => {
        if (error) {
          resolve({ success: false, message: `연결 실패: ${error.message}` });
        } else {
          resolve({ success: true, message: '연결 성공!' });
        }
        session.close();
      });
    } catch (error: any) {
      resolve({ success: false, message: `연결 오류: ${error.message}` });
    }
  });
});

ipcMain.handle('snmp:execute', async (_event: IpcMainInvokeEvent, config: SnmpConfig, oid: string, type: 'get' | 'walk'): Promise<SnmpResult[]> => {
  return new Promise((resolve) => {
    try {
      const options = getSessionOptions(config);

      let session: any;
      if (config.version === 3 && config.v3) {
        const user: snmp.User = {
          name: config.v3.username,
          level: config.v3.level === 3 ? snmp.SecurityLevel.authPriv : (config.v3.level === 2 ? snmp.SecurityLevel.authNoPriv : snmp.SecurityLevel.noAuthNoPriv),
          authProtocol: config.v3.authProtocol === 'sha' ? snmp.AuthProtocols.sha : snmp.AuthProtocols.md5,
          authKey: config.v3.authKey,
          privProtocol: config.v3.privProtocol === 'aes' ? snmp.PrivProtocols.aes : snmp.PrivProtocols.des,
          privKey: config.v3.privKey,
        };
        session = snmp.createV3Session(config.host, user, options as snmp.SessionOptionsV3);
      } else {
        session = snmp.createSession(config.host, config.community || 'public', options);
      }

      const results: SnmpResult[] = [];
      const timestamp = new Date().toISOString();

      if (type === 'get') {
        session.get([oid], (error: any, varbinds: any) => {
          if (error) {
            results.push({ oid, value: `Error: ${error.message}`, type: 'Error', timestamp });
          } else {
            for (const vb of varbinds) {
              results.push({
                oid: vb.oid,
                value: vb.value.toString(),
                type: snmp.ObjectType[vb.type] || 'Unknown',
                timestamp
              });
            }
          }
          session.close();
          resolve(results);
        });
      } else {
        session.walk(oid, 20, (varbinds: any) => {
          for (const vb of varbinds) {
            results.push({
              oid: vb.oid,
              value: vb.value.toString(),
              type: snmp.ObjectType[vb.type] || 'Unknown',
              timestamp
            });
          }
        }, (error: any) => {
          session.close();
          resolve(results);
        });
      }
    } catch (error: any) {
      resolve([{ oid, value: `Exception: ${error.message}`, type: 'Error', timestamp: new Date().toISOString() }]);
    }
  });
});

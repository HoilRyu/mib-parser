import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';
import { ParsingProgress, SnmpConfig } from './types/ipc';

contextBridge.exposeInMainWorld('mibParser', {
    selectMibPath: () => ipcRenderer.invoke('mib:select-path'),
    selectSavePath: () => ipcRenderer.invoke('mib:select-save-path'),
    startParsing: (mibPaths: string[], savePath: string, mode: 'individual' | 'combined') =>
        ipcRenderer.invoke('mib:start-parsing', mibPaths, savePath, mode),
    onProgress: (callback: (progress: ParsingProgress) => void) => {
        const listener = (_event: IpcRendererEvent, progress: ParsingProgress) => callback(progress);
        ipcRenderer.on('mib:parsing-progress', listener);
        return () => ipcRenderer.removeListener('mib:parsing-progress', listener);
    },
    // SNMP API
    selectJsonPath: () => ipcRenderer.invoke('mib:select-json'),
    loadParsedJson: (filePath: string) => ipcRenderer.invoke('snmp:load-json', filePath),
    testConnection: (config: SnmpConfig) => ipcRenderer.invoke('snmp:test-connection', config),
    executeSnmp: (config: SnmpConfig, oid: string, type: 'get' | 'walk') =>
        ipcRenderer.invoke('snmp:execute', config, oid, type),
});

export interface ParsingProgress {
    total: number;
    current: number;
    message: string;
}

export interface ParsingResult {
    success: boolean;
    message: string;
    outputPaths?: string[];
    error?: string;
}

export interface MibParserApi {
    selectMibPath: () => Promise<string[] | null>;
    selectSavePath: () => Promise<string | null>;
    startParsing: (
        mibPaths: string[],
        savePath: string,
        mode: 'individual' | 'combined'
    ) => Promise<ParsingResult>;
    onProgress: (callback: (progress: ParsingProgress) => void) => () => void;
    // SNMP API
    selectJsonPath: () => Promise<string[] | null>;
    loadParsedJson: (filePath: string) => Promise<OidTreeNode[] | null>;
    testConnection: (config: SnmpConfig) => Promise<{ success: boolean; message: string }>;
    executeSnmp: (config: SnmpConfig, oid: string, type: 'get' | 'walk') => Promise<SnmpResult[]>;
}

export interface OidTreeNode {
    id: string;
    name: string;
    oid: string;
    type?: string;
    children?: OidTreeNode[];
    description?: string;
    syntax?: string;
}

export interface SnmpConfig {
    host: string;
    port: number;
    version: 0 | 1 | 3; // 0=v1, 1=v2c, 3=v3
    community?: string;
    v3?: {
        username: string;
        authProtocol?: 'md5' | 'sha';
        authKey?: string;
        privProtocol?: 'des' | 'aes';
        privKey?: string;
        level: 1 | 2 | 3; // 1=noAuthNoPriv, 2=authNoPriv, 3=authPriv
    };
}

export interface SnmpResult {
    oid: string;
    name?: string;
    value: string | number;
    type: string;
    timestamp: string;
}

declare global {
    interface Window {
        mibParser: MibParserApi;
    }
}

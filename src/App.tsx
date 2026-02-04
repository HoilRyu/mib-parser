import React, { useState, useEffect } from 'react';
import {
    FileJson, Network, FolderOpen, FileText, CheckCircle2,
    AlertCircle, Loader2, X, ChevronRight, ChevronDown,
    Terminal, Server, Shield, Send, Play, Trash2, Square
} from 'lucide-react';
import { ParsingProgress, ParsingResult, SnmpConfig, SnmpResult, OidTreeNode } from './types/ipc';

const App: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'parsing' | 'snmp'>('parsing');

    // Parsing Tab State
    const [selectedPaths, setSelectedPaths] = useState<string[]>([]);
    const [savePath, setSavePath] = useState<string>('');
    const [parsingMode, setParsingMode] = useState<'individual' | 'combined'>('individual');
    const [isParsing, setIsParsing] = useState(false);
    const [progress, setProgress] = useState<ParsingProgress | null>(null);
    const [parsingResult, setParsingResult] = useState<ParsingResult | null>(null);

    // SNMP Tab State
    const [snmpConfig, setSnmpConfig] = useState<SnmpConfig>({
        host: '127.0.0.1',
        port: 161,
        version: 1, // 1=v2c (snmp.Version2c)
        community: 'public'
    });
    const [oidTree, setOidTree] = useState<OidTreeNode[]>([]);
    const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
    const [selectedOid, setSelectedOid] = useState<string>('');
    const [selectedNodeType, setSelectedNodeType] = useState<string | null>(null);
    const [selectedNode, setSelectedNode] = useState<OidTreeNode | null>(null);
    const [snmpResults, setSnmpResults] = useState<SnmpResult[]>([]);
    const [isExecuting, setIsExecuting] = useState(false);
    const [connectionStatus, setConnectionStatus] = useState<{ success: boolean; message: string } | null>(null);

    useEffect(() => {
        const removeListener = window.mibParser.onProgress((p: ParsingProgress) => {
            setProgress(p);
        });
        return () => removeListener();
    }, []);

    // --- Parsing Tab Handlers ---
    const handleSelectMibs = async () => {
        const paths = await window.mibParser.selectMibPath();
        if (paths) {
            setSelectedPaths(paths);
            setParsingResult(null);
        }
    };

    const handleSelectSavePath = async () => {
        const path = await window.mibParser.selectSavePath();
        if (path) {
            setSavePath(path);
        }
    };

    const handleStartParsing = async () => {
        if (selectedPaths.length === 0 || !savePath) {
            alert('MIB 파일과 저장 경로를 모두 선택해주세요.');
            return;
        }
        setIsParsing(true);
        setProgress({ total: 100, current: 0, message: '준비 중...' });
        setParsingResult(null);
        try {
            const res = await window.mibParser.startParsing(selectedPaths, savePath, parsingMode);
            setParsingResult(res);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err);
            setParsingResult({ success: false, message: '파싱 중 예상치 못한 오류가 발생했습니다.', error: msg });
        } finally {
            setIsParsing(false);
            setProgress(null);
        }
    };

    // --- SNMP Tab Handlers ---
    const handleLoadParsedJson = async () => {
        const paths = await window.mibParser.selectJsonPath();
        if (paths && paths.length > 0) {
            const tree = await window.mibParser.loadParsedJson(paths[0]);
            if (tree) setOidTree(tree);
        }
    };

    const handleTestConnection = async () => {
        setConnectionStatus(null);
        const res = await window.mibParser.testConnection(snmpConfig);
        setConnectionStatus(res);
    };

    // Helper: find a node in the tree by OID
    const findNodeByOid = (nodes: OidTreeNode[], oid: string): OidTreeNode | null => {
        for (const node of nodes) {
            if (node.oid === oid) return node;
            if (node.children) {
                const found = findNodeByOid(node.children, oid);
                if (found) return found;
            }
        }
        return null;
    };

    const handleExecute = async (type: 'get' | 'walk') => {
        if (!selectedOid) {
            alert('OID를 선택하거나 입력해주세요.');
            return;
        }

        let targetOid = selectedOid;

        // Table 타입 선택 시 WALK를 하면, 첫 번째 TableColumn 자식의 OID를 사용
        if (type === 'walk' && selectedNodeType === 'Table') {
            const tableNode = findNodeByOid(oidTree, selectedOid);
            if (tableNode && tableNode.children) {
                // TableEntry 자식 찾기 (보통 1개)
                const entryNode = tableNode.children.find(c => c.type === 'TableRow');
                if (entryNode && entryNode.children && entryNode.children.length > 0) {
                    // 첫 TableColumn 사용
                    const firstColumn = entryNode.children.find(c => c.type === 'TableColumn');
                    if (firstColumn) {
                        targetOid = firstColumn.oid;
                    }
                }
            }
            // 못 찾으면 Table OID 그대로 사용 (결과 없을 수 있음)
        }

        setIsExecuting(true);
        try {
            const res = await window.mibParser.executeSnmp(snmpConfig, targetOid, type);
            setSnmpResults(prev => [...res, ...prev]);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err);
            setSnmpResults(prev => [{
                oid: targetOid,
                value: `Error: ${msg}`,
                type: 'Error',
                timestamp: new Date().toISOString()
            }, ...prev]);
        } finally {
            setIsExecuting(false);
        }
    };

    const toggleNode = (id: string) => {
        setExpandedNodes(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    // --- UI Components ---
    const TreeItem: React.FC<{ node: OidTreeNode; depth: number }> = ({ node, depth }) => {
        const isExpanded = expandedNodes.has(node.id);
        const hasChildren = node.children && node.children.length > 0;

        return (
            <div className="select-none">
                <div
                    className={`flex items-center py-1 px-2 rounded hover:bg-slate-800 cursor-pointer group ${selectedOid === node.oid ? 'bg-slate-800 text-primary' : ''}`}
                    style={{ paddingLeft: `${depth * 16 + 8}px` }}
                    onClick={() => {
                        setSelectedOid(node.oid);
                        setSelectedNodeType(node.type || null);
                        setSelectedNode(node);
                        if (hasChildren) toggleNode(node.id);
                    }}
                >
                    {hasChildren ? (
                        isExpanded ? <ChevronDown size={14} className="mr-1 text-slate-500" /> : <ChevronRight size={14} className="mr-1 text-slate-500" />
                    ) : (
                        <div className="w-4 mr-1" />
                    )}
                    <span className="text-xs truncate">{node.name}</span>
                    <span className="ml-2 text-[10px] text-slate-600 opacity-0 group-hover:opacity-100">{node.oid}</span>
                </div>
                {hasChildren && isExpanded && (
                    <div>
                        {node.children!.map(child => <TreeItem key={child.id} node={child} depth={depth + 1} />)}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-bg-main text-text-main flex flex-col font-sans overflow-hidden h-screen">
            {/* Header */}
            <header className="bg-bg-card border-b border-slate-700 px-4 pt-4 shrink-0 shadow-xl z-10">
                <div className="flex space-x-2">
                    <button
                        onClick={() => setActiveTab('parsing')}
                        className={`flex items-center space-x-2 px-5 py-2.5 rounded-t-xl transition-all duration-200 ${activeTab === 'parsing'
                            ? 'bg-primary text-white shadow-[0_-4px_10px_rgba(59,130,246,0.3)] translate-y-0'
                            : 'text-slate-400 hover:bg-slate-700/50 hover:text-slate-200 translate-y-1'
                            }`}
                    >
                        <FileJson size={18} />
                        <span className="font-semibold text-sm">MIB 파싱</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('snmp')}
                        className={`flex items-center space-x-2 px-5 py-2.5 rounded-t-xl transition-all duration-200 ${activeTab === 'snmp'
                            ? 'bg-primary text-white shadow-[0_-4px_10px_rgba(59,130,246,0.3)] translate-y-0'
                            : 'text-slate-400 hover:bg-slate-700/50 hover:text-slate-200 translate-y-1'
                            }`}
                    >
                        <Network size={18} />
                        <span className="font-semibold text-sm">SNMP 테스트</span>
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 overflow-hidden relative">
                {activeTab === 'parsing' ? (
                    <div className="h-full overflow-auto p-8 flex flex-col items-center custom-scrollbar">
                        <div className="w-full max-w-5xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="flex justify-between items-end">
                                <div>
                                    <h1 className="text-3xl font-black text-white tracking-tight">MIB 파싱 매니저</h1>
                                    <p className="text-slate-400 mt-1">MIB 파일을 분석하여 프로그래밍 가능한 JSON 형식으로 변환합니다.</p>
                                </div>
                                <div className="flex bg-bg-card p-1 rounded-xl border border-slate-700 shadow-inner">
                                    <button
                                        onClick={() => setParsingMode('individual')}
                                        className={`px-6 py-2 rounded-lg text-xs font-bold transition-all duration-300 ${parsingMode === 'individual' ? 'bg-primary text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'
                                            }`}
                                    >
                                        객체별 변환
                                    </button>
                                    <button
                                        onClick={() => setParsingMode('combined')}
                                        className={`px-6 py-2 rounded-lg text-xs font-bold transition-all duration-300 ${parsingMode === 'combined' ? 'bg-primary text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'
                                            }`}
                                    >
                                        통합 변환 (Merged)
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                {/* Configuration Panel */}
                                <div className="space-y-6">
                                    <section className="bg-slate-800/40 backdrop-blur-md p-6 rounded-2xl border border-slate-700/50 shadow-2xl relative overflow-hidden group">
                                        <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-50 group-hover:opacity-100 transition-opacity" />
                                        <div className="flex justify-between items-center mb-4">
                                            <h2 className="font-bold flex items-center space-x-3 text-slate-100">
                                                <div className="p-2 bg-blue-500/10 rounded-lg text-primary">
                                                    <FolderOpen size={20} />
                                                </div>
                                                <span>MIB 소스 파일</span>
                                            </h2>
                                            <button
                                                onClick={handleSelectMibs}
                                                className="bg-primary/10 hover:bg-primary/20 text-primary px-4 py-1.5 rounded-lg text-xs font-bold transition-all"
                                            >
                                                파일 선택
                                            </button>
                                        </div>

                                        {selectedPaths.length > 0 ? (
                                            <div className="bg-slate-900/60 rounded-xl border border-slate-700/50 max-h-56 overflow-y-auto divide-y divide-slate-700/30 custom-scrollbar">
                                                {selectedPaths.map((p, idx) => (
                                                    <div key={idx} className="flex justify-between items-center px-4 py-3 hover:bg-primary/5 transition-colors group">
                                                        <div className="flex items-center space-x-3 min-w-0">
                                                            <FileText size={14} className="text-slate-500 shrink-0" />
                                                            <span className="text-[11px] text-slate-300 truncate font-mono">{p.split('/').pop()}</span>
                                                        </div>
                                                        <button
                                                            onClick={() => {
                                                                const n = [...selectedPaths];
                                                                n.splice(idx, 1);
                                                                setSelectedPaths(n);
                                                            }}
                                                            className="p-1.5 text-slate-600 hover:text-red-400 border border-transparent hover:border-red-500/20 rounded-md transition-all opacity-0 group-hover:opacity-100"
                                                        >
                                                            <X size={14} />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div
                                                className="border-2 border-dashed border-slate-700/50 rounded-2xl py-14 flex flex-col items-center justify-center space-y-4 cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all duration-300 group"
                                                onClick={handleSelectMibs}
                                            >
                                                <div className="p-4 bg-slate-800 rounded-full group-hover:scale-110 transition-transform duration-300 shadow-inner">
                                                    <FolderOpen size={40} className="text-slate-600 group-hover:text-primary transition-colors" />
                                                </div>
                                                <div className="text-center">
                                                    <p className="text-sm text-slate-300 font-bold">소스 파일이 없습니다.</p>
                                                    <p className="text-xs text-slate-500 mt-1">클릭하여 MIB 또는 ZIP 파일을 추가하세요.</p>
                                                </div>
                                            </div>
                                        )}
                                    </section>

                                    <section className="bg-slate-800/40 backdrop-blur-md p-6 rounded-2xl border border-slate-700/50 shadow-2xl relative overflow-hidden group">
                                        <div className="absolute top-0 left-0 w-1 h-full bg-blue-400 opacity-50 group-hover:opacity-100 transition-opacity" />
                                        <div className="flex justify-between items-center mb-4">
                                            <h2 className="font-bold flex items-center space-x-3 text-slate-100">
                                                <div className="p-2 bg-blue-400/10 rounded-lg text-blue-400">
                                                    <FileText size={20} />
                                                </div>
                                                <span>JSON 저장 위치</span>
                                            </h2>
                                            <button
                                                onClick={handleSelectSavePath}
                                                className="bg-blue-400/10 hover:bg-blue-400/20 text-blue-400 px-4 py-1.5 rounded-lg text-xs font-bold transition-all"
                                            >
                                                폴더 선택
                                            </button>
                                        </div>
                                        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-700/50 flex items-center min-h-[56px] shadow-inner">
                                            {savePath ? (
                                                <span className="text-xs text-blue-300 font-mono truncate">{savePath}</span>
                                            ) : (
                                                <span className="text-xs text-slate-500 italic">변환된 JSON 파일이 저장될 대상 폴더를 지정하세요.</span>
                                            )}
                                        </div>
                                    </section>

                                    <button
                                        disabled={isParsing || selectedPaths.length === 0 || !savePath}
                                        onClick={handleStartParsing}
                                        className={`w-full py-4 rounded-2xl font-black text-xl shadow-[0_10px_30px_rgba(59,130,246,0.3)] transition-all flex items-center justify-center space-x-3 transform active:scale-[0.97] ${isParsing || selectedPaths.length === 0 || !savePath
                                            ? 'bg-slate-700 text-slate-500 cursor-not-allowed opacity-50'
                                            : 'bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white hover:shadow-[0_15px_40px_rgba(59,130,246,0.4)]'
                                            }`}
                                    >
                                        {isParsing && <Loader2 className="animate-spin" size={24} />}
                                        <span>{isParsing ? '데이터 분석 중...' : 'MIB 변환 시작'}</span>
                                    </button>
                                </div>

                                {/* Status Column */}
                                <div className="flex flex-col space-y-6">
                                    <section className="bg-bg-card p-6 rounded-2xl border border-slate-700/50 shadow-2xl flex-1 flex flex-col relative overflow-hidden">
                                        <div className="absolute top-0 right-0 p-4 opacity-5">
                                            <Terminal size={120} />
                                        </div>
                                        <h2 className="font-bold text-slate-300 mb-6 flex items-center space-x-2">
                                            <Terminal size={18} className="text-slate-500" />
                                            <span>처리 로그 및 결과</span>
                                        </h2>

                                        <div className="flex-1 bg-slate-900/80 rounded-2xl border border-slate-800 p-6 font-mono text-sm overflow-auto custom-scrollbar shadow-inner relative">
                                            {!isParsing && !parsingResult && (
                                                <div className="flex flex-col items-center justify-center h-full space-y-4 opacity-40">
                                                    <Loader2 size={32} className="text-slate-600" />
                                                    <p className="text-center italic">시스템 대기 중...</p>
                                                </div>
                                            )}

                                            {isParsing && progress && (
                                                <div className="space-y-6 flex flex-col justify-center h-full animate-pulse">
                                                    <div className="space-y-2">
                                                        <p className="text-primary font-bold text-center text-lg">{progress.message}</p>
                                                        <p className="text-[10px] text-slate-500 text-center tracking-widest uppercase">Initializing core parser v1.0.0</p>
                                                    </div>
                                                    <div className="relative pt-1">
                                                        <div className="overflow-hidden h-3 text-xs flex rounded-full bg-slate-800 shadow-inner border border-slate-700">
                                                            <div
                                                                className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-gradient-to-r from-blue-600 to-blue-400 transition-all duration-500"
                                                                style={{ width: `${(progress.current / progress.total) * 100}%` }}
                                                            />
                                                        </div>
                                                        <div className="flex justify-between mt-2">
                                                            <span className="text-[10px] font-bold text-slate-500">{Math.round((progress.current / progress.total) * 100)}%</span>
                                                            <span className="text-[10px] font-bold text-slate-500">{progress.current} / {progress.total} MIB Nodes</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {parsingResult && (
                                                <div className="space-y-6 animate-in zoom-in-95 duration-300 h-full flex flex-col">
                                                    <div className={`p-4 rounded-xl border flex items-start space-x-4 ${parsingResult.success
                                                        ? 'bg-green-500/10 border-green-500/20 text-green-400'
                                                        : 'bg-red-500/10 border-red-500/20 text-red-400'
                                                        }`}>
                                                        {parsingResult.success ? <CheckCircle2 size={24} className="mt-1" /> : <AlertCircle size={24} className="mt-1" />}
                                                        <div>
                                                            <p className="font-black text-lg">{parsingResult.success ? '파싱 완료' : '파싱 실패'}</p>
                                                            <p className="text-sm opacity-80 mt-1 font-sans">{parsingResult.message}</p>
                                                        </div>
                                                    </div>

                                                    {parsingResult.outputPaths && parsingResult.outputPaths.length > 0 && (
                                                        <div className="flex-1 overflow-hidden flex flex-col">
                                                            <p className="text-[10px] text-slate-500 uppercase tracking-[0.2em] font-black mb-3 ml-1">Generated JSON Modules</p>
                                                            <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                                                                {parsingResult.outputPaths.map((path, i) => (
                                                                    <div key={i} className="flex items-center space-x-3 text-[11px] text-slate-400 px-4 py-2.5 bg-slate-800/40 rounded-xl border border-slate-700/30 font-mono hover:bg-slate-700/40 transition-colors group">
                                                                        <div className="w-1.5 h-1.5 rounded-full bg-green-500/50 group-hover:bg-green-400 transition-colors" />
                                                                        <span className="truncate">{path.split('/').pop()}</span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {parsingResult.error && (
                                                        <div className="bg-red-900/20 p-5 rounded-2xl border border-red-500/30 mt-auto">
                                                            <p className="text-[10px] text-red-400 uppercase tracking-widest font-black mb-2">Error Diagnostic</p>
                                                            <div className="text-red-300 text-xs font-mono break-all leading-relaxed whitespace-pre-wrap">
                                                                {parsingResult.error}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </section>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="h-full flex overflow-hidden">
                        {/* Left Column: OID Tree */}
                        <div className="w-80 bg-bg-card border-r border-slate-700 flex flex-col shrink-0">
                            <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-800/30">
                                <h2 className="font-bold text-sm flex items-center space-x-2">
                                    <Shield size={16} className="text-primary" />
                                    <span>MIB OID 트리</span>
                                </h2>
                                <button
                                    onClick={handleLoadParsedJson}
                                    className="p-1.5 hover:bg-slate-700 rounded-md transition-colors text-slate-400 hover:text-white"
                                    title="JSON 파일 로드"
                                >
                                    <FolderOpen size={16} />
                                </button>
                            </div>
                            <div className="flex-1 overflow-auto p-2 custom-scrollbar">
                                {oidTree.length > 0 ? (
                                    oidTree.map(node => <TreeItem key={node.id} node={node} depth={0} />)
                                ) : (
                                    <div className="h-full flex flex-col items-center justify-center p-6 space-y-4 text-center opacity-30">
                                        <FileJson size={40} />
                                        <p className="text-xs">파싱된 JSON 파일을<br />불러오세요</p>
                                    </div>
                                )}
                            </div>

                            {/* Selected Node Info Panel */}
                            {selectedNode && (selectedNode.description || selectedNode.syntax) && (
                                <div className="p-3 bg-slate-900/80 border-t border-slate-700/50 space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">{selectedNode.name}</span>
                                        {selectedNode.syntax && (
                                            <span className="text-[10px] px-2 py-0.5 bg-slate-800 rounded border border-slate-700 text-slate-400 font-mono">
                                                {selectedNode.syntax}
                                            </span>
                                        )}
                                    </div>
                                    {selectedNode.description && (
                                        <p className="text-[11px] text-slate-400 leading-relaxed whitespace-pre-wrap">
                                            {selectedNode.description}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Right Column: Config & Tables */}
                        <div className="flex-1 flex flex-col bg-bg-main overflow-hidden">
                            {/* Config Bar */}
                            <div className="bg-bg-card p-4 border-b border-slate-700 flex flex-wrap gap-4 items-end shadow-md">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Host & Port</label>
                                    <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg overflow-hidden group focus-within:ring-1 focus-within:ring-primary/50 transition-all">
                                        <div className="p-2 text-slate-500 border-r border-slate-700 bg-slate-800/50">
                                            <Server size={14} />
                                        </div>
                                        <input
                                            className="bg-transparent px-3 py-1.5 text-xs text-white focus:outline-none w-40"
                                            placeholder="IP Address"
                                            value={snmpConfig.host}
                                            onChange={e => setSnmpConfig({ ...snmpConfig, host: e.target.value })}
                                        />
                                        <div className="text-slate-600 px-1">:</div>
                                        <input
                                            className="bg-transparent px-2 py-1.5 text-xs text-white focus:outline-none w-16"
                                            placeholder="161"
                                            type="number"
                                            value={snmpConfig.port}
                                            onChange={e => setSnmpConfig({ ...snmpConfig, port: parseInt(e.target.value) || 161 })}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">SNMP Version</label>
                                    <select
                                        className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-primary/50"
                                        value={snmpConfig.version}
                                        onChange={e => setSnmpConfig({ ...snmpConfig, version: parseInt(e.target.value) as any })}
                                    >
                                        <option value={0}>v1</option>
                                        <option value={1}>v2c</option>
                                        <option value={3}>v3 (USM)</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5 flex-1 min-w-[200px]">
                                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Community / Security</label>
                                    <div className="flex space-x-2">
                                        <input
                                            className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-primary/50"
                                            placeholder={snmpConfig.version === 3 ? "Username" : "Community String"}
                                            value={snmpConfig.version === 3 ? (snmpConfig.v3?.username || '') : (snmpConfig.community || '')}
                                            onChange={e => {
                                                if (snmpConfig.version === 3) {
                                                    setSnmpConfig({ ...snmpConfig, v3: { ...(snmpConfig.v3 || { username: '', level: 1 }), username: e.target.value } });
                                                } else {
                                                    setSnmpConfig({ ...snmpConfig, community: e.target.value });
                                                }
                                            }}
                                        />
                                        <button
                                            onClick={handleTestConnection}
                                            className="px-4 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs font-bold hover:bg-slate-700 transition-colors whitespace-nowrap flex items-center space-x-2"
                                        >
                                            <span>Test</span>
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Connection Status Banner */}
                            {connectionStatus && (
                                <div className={`px-6 py-2 border-b text-[11px] font-bold flex justify-between items-center animate-in slide-in-from-top duration-300 ${connectionStatus.success ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'
                                    }`}>
                                    <span className="flex items-center space-x-2">
                                        {connectionStatus.success ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                                        <span>{connectionStatus.message}</span>
                                    </span>
                                    <button onClick={() => setConnectionStatus(null)}><X size={12} /></button>
                                </div>
                            )}

                            {/* Execution Controls */}
                            <div className="p-4 bg-slate-800/10 border-b border-slate-700/50 flex items-center justify-between">
                                <div className="flex-1 max-w-2xl flex items-center bg-slate-900 border border-slate-700 rounded-xl overflow-hidden focus-within:ring-1 focus-within:ring-primary/50 group transition-all">
                                    <div className="px-3 py-2 text-slate-500 font-mono text-[10px] bg-slate-800/50">OID</div>
                                    <input
                                        className="flex-1 bg-transparent px-4 py-2 text-sm text-white focus:outline-none font-mono tracking-wider"
                                        placeholder="Select from tree or type OID..."
                                        value={selectedOid}
                                        onChange={e => { setSelectedOid(e.target.value); setSelectedNodeType(null); }}
                                    />
                                    {selectedNodeType && (
                                        <span className={`mx-2 px-2 py-0.5 rounded text-[10px] font-bold ${selectedNodeType === 'Scalar' ? 'bg-green-500/20 text-green-400' :
                                            selectedNodeType === 'Table' ? 'bg-blue-500/20 text-blue-400' :
                                                selectedNodeType === 'TableColumn' ? 'bg-purple-500/20 text-purple-400' :
                                                    'bg-slate-700 text-slate-400'
                                            }`}>
                                            {selectedNodeType}
                                        </span>
                                    )}
                                </div>
                                <div className="flex space-x-3 ml-6">
                                    <button
                                        disabled={isExecuting || !selectedOid || (selectedNodeType === 'Table' || selectedNodeType === 'TableColumn')}
                                        onClick={() => handleExecute('get')}
                                        className="flex items-center space-x-2 px-6 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-bold transition-all shadow-lg active:scale-95 disabled:opacity-50 disabled:active:scale-100"
                                    >
                                        {isExecuting ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                                        <span>GET</span>
                                    </button>
                                    <button
                                        disabled={isExecuting || !selectedOid || selectedNodeType === 'Scalar'}
                                        onClick={() => handleExecute('walk')}
                                        className="flex items-center space-x-2 px-6 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-600/50 text-white rounded-xl text-xs font-bold transition-all shadow-lg active:scale-95 disabled:opacity-50 disabled:active:scale-100"
                                    >
                                        {isExecuting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                                        <span>WALK</span>
                                    </button>
                                    {isExecuting && (
                                        <button
                                            onClick={() => setIsExecuting(false)}
                                            className="flex items-center space-x-2 px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg active:scale-95"
                                            title="요청 중단"
                                        >
                                            <Square size={14} />
                                            <span>STOP</span>
                                        </button>
                                    )}
                                    <div className="w-px h-8 bg-slate-700 mx-2" />
                                    <button
                                        onClick={() => setSnmpResults([])}
                                        className="p-2.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
                                        title="결과 초기화"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>

                            {/* Results Table */}
                            <div className="flex-1 overflow-auto custom-scrollbar">
                                <table className="w-full text-left border-collapse min-w-[800px]">
                                    <thead className="sticky top-0 bg-bg-card/95 backdrop-blur-md z-10 border-b border-slate-700">
                                        <tr className="text-[10px] uppercase tracking-widest text-slate-500 font-black">
                                            <th className="px-6 py-4">OID</th>
                                            <th className="px-6 py-4">Value</th>
                                            <th className="px-6 py-4">Type</th>
                                            <th className="px-6 py-4">Timestamp</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/50">
                                        {snmpResults.length > 0 ? (
                                            snmpResults.map((res, i) => (
                                                <tr key={i} className="hover:bg-primary/5 transition-colors group animate-in fade-in duration-300">
                                                    <td className="px-6 py-4">
                                                        <div className="text-xs font-mono text-slate-300 group-hover:text-primary transition-colors">{res.oid}</div>
                                                        {res.name && <div className="text-[10px] text-slate-500 mt-0.5">{res.name}</div>}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className={`text-xs font-bold ${res.type === 'Error' ? 'text-red-400' : 'text-white'}`}>
                                                            {res.value}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-[10px] text-slate-500">
                                                            {res.type}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-[10px] text-slate-600 font-mono">
                                                        {new Date(res.timestamp).toLocaleTimeString()}
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={4} className="py-24 text-center">
                                                    <div className="flex flex-col items-center space-y-4 opacity-20">
                                                        <Terminal size={48} />
                                                        <p className="text-sm">테스트를 시작하여 결과를 확인하세요</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {/* Footer */}
            <footer className="bg-bg-card border-t border-slate-700 px-4 py-2 text-[10px] text-slate-500 flex justify-between items-center shrink-0 z-10 shadow-inner">
                <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-1.5 group cursor-help">
                        <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)] group-hover:animate-pulse"></div>
                        <span className="font-bold tracking-tight">Main Process Linked</span>
                    </div>
                    <span className="text-slate-800">|</span>
                    <div className="flex items-center space-x-3 text-[9px] uppercase tracking-widest font-black">
                        <span className={activeTab === 'parsing' ? 'text-primary' : ''}>Parsing</span>
                        <span className="text-slate-800">→</span>
                        <span className={activeTab === 'snmp' ? 'text-primary' : ''}>Simulation</span>
                    </div>
                </div>
                <div className="flex items-center space-x-4">
                    <span className="bg-slate-800/50 px-2 py-0.5 rounded border border-slate-700/50 font-mono">MAC_OSX</span>
                    <span className="font-black text-slate-600 tracking-tighter">v0.1.0-alpha.P3</span>
                </div>
            </footer>
        </div>
    );
};

export default App;

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    History, 
    Search, 
    Filter, 
    ChevronLeft, 
    ChevronRight, 
    ExternalLink, 
    AlertTriangle, 
    CheckCircle2, 
    Clock, 
    AlertCircle,
    Trash2
} from 'lucide-react';
import { documentService } from '../services/api';
import { ConfirmModal, AlertModal } from '../components/Modal';

const RiskBadge = ({ level }) => {
    const configs = {
        critical: { color: 'bg-danger/10 text-danger border-danger/20', icon: AlertCircle },
        high: { color: 'bg-orange-500/10 text-orange-400 border-orange-500/20', icon: AlertTriangle },
        medium: { color: 'bg-accent/10 text-accent border-accent/20', icon: AlertTriangle },
        low: { color: 'bg-secondary/10 text-secondary border-secondary/20', icon: CheckCircle2 },
        unknown: { color: 'bg-gray-500/10 text-gray-400 border-gray-500/20', icon: Clock },
    };

    const config = configs[level] || configs.unknown;
    const Icon = config.icon;

    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${config.color}`}>
            <Icon className="w-3 h-3" />
            {level}
        </span>
    );
};

const AuditLogPage = () => {
    const navigate = useNavigate();
    const [logs, setLogs] = useState([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [riskFilter, setRiskFilter] = useState('');

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const data = await documentService.getAuditLogs(page, 10, riskFilter || null);
            setLogs(data.logs);
            setTotal(data.total);
            setPages(data.pages);
        } catch (err) {
            console.error("Failed to fetch logs:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, [page, riskFilter]);

    const handleView = (id) => {
        navigate(`/analysis?id=${id}`);
    };

    // Modal state
    const [confirmModal, setConfirmModal] = useState({ open: false, id: null, filename: '', isBulk: false });
    const [alertModal, setAlertModal] = useState({ open: false, title: '', message: '', variant: 'danger' });
    const [selectedIds, setSelectedIds] = useState([]);

    const toggleSelect = (id) => {
        setSelectedIds(prev => 
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const toggleSelectAll = () => {
        if (selectedIds.length === logs.length && logs.length > 0) {
            setSelectedIds([]);
        } else {
            setSelectedIds(logs.map(log => log.id));
        }
    };

    const handleDelete = (id, filename) => {
        setConfirmModal({ open: true, id, filename, isBulk: false });
    };

    const handleBulkDelete = () => {
        setConfirmModal({ 
            open: true, 
            id: null, 
            filename: `${selectedIds.length} selected documents`, 
            isBulk: true 
        });
    };

    const executeDelete = async () => {
        const { id, isBulk } = confirmModal;
        setConfirmModal({ ...confirmModal, open: false });
        try {
            if (isBulk) {
                await documentService.bulkDeleteDocuments(selectedIds);
                setSelectedIds([]);
            } else {
                await documentService.deleteDocument(id);
                setSelectedIds(prev => prev.filter(i => i !== id));
            }
            fetchLogs();
        } catch (err) {
            console.error("Deletion failed:", err);
            setAlertModal({ open: true, title: 'Deletion Failed', message: 'Could not delete the document(s). Please try again.', variant: 'danger' });
        }
    };

    return (<>
        <div className="space-y-8 pb-10 max-w-7xl mx-auto">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold mb-2 flex items-center gap-2">
                        <History className="w-6 h-6 text-primary" />
                        Forensic Audit Logs
                    </h1>
                    <p className="text-gray-500 text-sm">
                        A detailed history of all document analysis and forensic activities.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <AnimatePresence>
                        {selectedIds.length > 0 && (
                            <motion.button
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                onClick={handleBulkDelete}
                                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-danger/10 text-danger border border-danger/20 hover:bg-danger hover:text-white transition-all text-sm font-bold"
                            >
                                <Trash2 className="w-4 h-4" />
                                Delete Selected ({selectedIds.length})
                            </motion.button>
                        )}
                    </AnimatePresence>

                    <div className="relative">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <select 
                            value={riskFilter}
                            onChange={(e) => { setRiskFilter(e.target.value); setPage(1); }}
                            className="bg-card border border-border rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-primary transition-colors appearance-none cursor-pointer"
                        >
                            <option value="">All Risk Levels</option>
                            <option value="low">Low Risk</option>
                            <option value="medium">Medium Risk</option>
                            <option value="high">High Risk</option>
                            <option value="critical">Critical Risk</option>
                        </select>
                    </div>
                </div>
            </header>

            <div className="glass-card overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-white/5 border-b border-border">
                                <th className="px-6 py-4 w-10">
                                    <input 
                                        type="checkbox" 
                                        className="rounded border-border bg-white/5 text-primary focus:ring-primary"
                                        checked={logs.length > 0 && selectedIds.length === logs.length}
                                        onChange={toggleSelectAll}
                                    />
                                </th>
                                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Document</th>
                                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Type</th>
                                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Risk Assessment</th>
                                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Confidence</th>
                                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Timestamp</th>
                                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            <AnimatePresence mode="wait">
                                {loading ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <tr key={i} className="animate-pulse">
                                            <td colSpan="7" className="px-6 py-8">
                                                <div className="h-4 bg-white/5 rounded w-full" />
                                            </td>
                                        </tr>
                                    ))
                                ) : logs.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-20 text-center text-gray-500">
                                            <History className="w-12 h-12 mx-auto mb-4 opacity-20" />
                                            <p>No forensic logs found matching your criteria.</p>
                                        </td>
                                    </tr>
                                ) : (
                                    logs.map((log, index) => (
                                        <motion.tr 
                                            key={log.id}
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: index * 0.05 }}
                                            className={`hover:bg-white/5 transition-colors group ${selectedIds.includes(log.id) ? 'bg-primary/5' : ''}`}
                                        >
                                            <td className="px-6 py-4">
                                                <input 
                                                    type="checkbox" 
                                                    className="rounded border-border bg-white/5 text-primary focus:ring-primary"
                                                    checked={selectedIds.includes(log.id)}
                                                    onChange={() => toggleSelect(log.id)}
                                                />
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="p-2 rounded-lg bg-primary/10 text-primary">
                                                        <Search className="w-4 h-4" />
                                                    </div>
                                                    <span className="font-medium text-sm truncate max-w-[200px]">{log.filename}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-xs text-gray-400 capitalize">
                                                {log.document_type || 'Unknown'}
                                            </td>
                                            <td className="px-6 py-4">
                                                <RiskBadge level={log.risk_level} />
                                            </td>
                                            <td className="px-6 py-4">
                                                {log.confidence_score != null ? (
                                                    <div className="flex items-center gap-2">
                                                        <div className="h-1.5 w-12 bg-white/5 rounded-full overflow-hidden">
                                                            <div 
                                                                className="h-full bg-primary" 
                                                                style={{ width: `${log.confidence_score * 100}%` }}
                                                            />
                                                        </div>
                                                        <span className="text-xs font-mono text-gray-400">
                                                            {(log.confidence_score * 100).toFixed(1)}%
                                                        </span>
                                                    </div>
                                                ) : '—'}
                                            </td>
                                            <td className="px-6 py-4 text-xs text-gray-500">
                                                {new Date(log.timestamp).toLocaleString(undefined, {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button 
                                                        onClick={() => handleView(log.id)}
                                                        className="p-2 rounded-lg hover:bg-primary/20 text-primary transition-all hover:scale-110"
                                                        title="View Detailed Analysis"
                                                    >
                                                        <ExternalLink className="w-4 h-4" />
                                                    </button>
                                                    <button 
                                                        onClick={() => handleDelete(log.id, log.filename)}
                                                        className="p-2 rounded-lg hover:bg-danger/20 text-danger transition-all hover:scale-110"
                                                        title="Delete Record"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </motion.tr>
                                    ))
                                )}
                            </AnimatePresence>
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {pages > 1 && (
                    <div className="px-6 py-4 border-t border-border flex items-center justify-between">
                        <p className="text-xs text-gray-500">
                            Showing <span className="text-white font-bold">{logs.length}</span> of <span className="text-white font-bold">{total}</span> records
                        </p>
                        <div className="flex items-center gap-2">
                            <button 
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1 || loading}
                                className="p-2 rounded-lg border border-border hover:bg-white/5 disabled:opacity-30 transition-colors"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="text-sm font-bold px-3">
                                {page} <span className="text-gray-500">/</span> {pages}
                            </span>
                            <button 
                                onClick={() => setPage(p => Math.min(pages, p + 1))}
                                disabled={page === pages || loading}
                                className="p-2 rounded-lg border border-border hover:bg-white/5 disabled:opacity-30 transition-colors"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>

        {/* Custom Modals */}
        <ConfirmModal
            open={confirmModal.open}
            title={confirmModal.isBulk ? "Delete Forensic Records" : "Delete Forensic Record"}
            message={<>Permanently delete <span className="text-white font-semibold">"{confirmModal.filename}"</span> and {confirmModal.isBulk ? "their" : "its"} forensic report? This cannot be undone.</>}
            confirmText="Delete"
            cancelText="Keep"
            variant="danger"
            onConfirm={executeDelete}
            onCancel={() => setConfirmModal({ open: false, id: null, filename: '', isBulk: false })}
        />
        <AlertModal
            open={alertModal.open}
            title={alertModal.title}
            message={alertModal.message}
            variant={alertModal.variant}
            onClose={() => setAlertModal({ ...alertModal, open: false })}
        />
    </>);
};

export default AuditLogPage;

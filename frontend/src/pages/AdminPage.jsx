import React, { useState, useEffect } from 'react';
import { 
    Users, 
    FileText, 
    ShieldAlert, 
    Activity, 
    Trash2, 
    Key, 
    UserPlus, 
    ChevronRight, 
    Search, 
    Filter,
    ShieldCheck,
    AlertTriangle,
    CheckCircle2,
    Clock,
    UserCircle2,
    Settings2,
    MoreVertical
} from 'lucide-react';
import { adminService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';

const AdminPage = () => {
    const { user: currentUser } = useAuth();
    const [activeTab, setActiveTab] = useState('overview');
    const [stats, setStats] = useState(null);
    const [users, setUsers] = useState([]);
    const [documents, setDocuments] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);
    const [adminActivities, setAdminActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    
    // Modal states
    const [isCreateUserOpen, setIsCreateUserOpen] = useState(false);
    const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [newUserData, setNewUserData] = useState({ username: '', password: '', full_name: '', email: '', role: 'forensic_analyst' });
    const [resetPasswordData, setResetPasswordData] = useState({ new_password: '' });

    useEffect(() => {
        fetchData();
    }, [activeTab]);

    const fetchData = async () => {
        setLoading(true);
        try {
            if (activeTab === 'overview') {
                const s = await adminService.getStats();
                setStats(s);
                const recent = await adminService.getRecentScans(10);
                setDocuments(recent);
            } else if (activeTab === 'users') {
                const u = await adminService.getUsers();
                setUsers(u);
            } else if (activeTab === 'documents') {
                const d = await adminService.getDocuments(1, 50);
                setDocuments(d.documents);
            } else if (activeTab === 'logs') {
                const a = await adminService.getActivities(1, 50);
                setAdminActivities(a.activities);
            }
        } catch (error) {
            console.error('Error fetching admin data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        try {
            await adminService.createUser(newUserData);
            setIsCreateUserOpen(false);
            setNewUserData({ username: '', password: '', full_name: '', email: '', role: 'forensic_analyst' });
            fetchData();
        } catch (error) {
            alert('Failed to create user: ' + (error.response?.data?.detail || error.message));
        }
    };

    const handleUpdateRole = async (userId, newRole) => {
        try {
            await adminService.updateUserRole(userId, newRole);
            fetchData();
        } catch (error) {
            alert('Failed to update role');
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        try {
            await adminService.resetUserPassword(selectedUser.id, resetPasswordData.new_password);
            setIsResetPasswordOpen(false);
            setResetPasswordData({ new_password: '' });
            alert(`Password for ${selectedUser.username} reset successfully`);
        } catch (error) {
            alert('Failed to reset password');
        }
    };

    const handleDeleteUser = async (userId) => {
        if (window.confirm('Are you sure? This will delete the user and all their data permanently.')) {
            try {
                await adminService.deleteUser(userId);
                fetchData();
            } catch (error) {
                alert('Failed to delete user');
            }
        }
    };

    const handleDeleteDocument = async (docId) => {
        if (window.confirm('Force delete this document?')) {
            try {
                await adminService.deleteDocument(docId);
                fetchData();
            } catch (error) {
                alert('Failed to delete document');
            }
        }
    };

    const getRiskColor = (level) => {
        switch (level) {
            case 'high': return 'text-red-500 bg-red-500/10';
            case 'medium': return 'text-orange-500 bg-orange-500/10';
            case 'low': return 'text-green-500 bg-green-500/10';
            default: return 'text-gray-400 bg-gray-400/10';
        }
    };

    const tabs = [
        { id: 'overview', label: 'Overview', icon: Activity },
        { id: 'users', label: 'Users', icon: Users },
        { id: 'documents', label: 'Documents', icon: FileText },
        { id: 'logs', label: 'Audit Logs', icon: ShieldAlert },
    ];

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-700">
            {/* Header */}
            <div className="flex justify-between items-end border-b border-white/5 pb-6">
                <div>
                    <h1 className="text-4xl font-extrabold tracking-tight mb-2">
                        Admin <span className="text-primary">Control Center</span>
                    </h1>
                    <p className="text-gray-400 max-w-2xl">
                        Monitor system activity, manage investigators, and oversee forensic operations across the entire DataClone network.
                    </p>
                </div>
                <div className="flex gap-2">
                    {activeTab === 'users' && (
                        <button 
                            onClick={() => setIsCreateUserOpen(true)}
                            className="btn-primary flex items-center gap-2"
                        >
                            <UserPlus className="w-4 h-4" />
                            Provision Account
                        </button>
                    )}
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex gap-1 p-1 bg-white/5 rounded-xl w-fit">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 px-6 py-2.5 rounded-lg transition-all duration-300 font-medium ${
                            activeTab === tab.id 
                            ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                            : 'text-gray-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <tab.icon className="w-4 h-4" />
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Content Area */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="h-32 glass-card opacity-50"></div>
                    ))}
                </div>
            ) : (
                <div className="space-y-8">
                    {/* OVERVIEW TAB */}
                    {activeTab === 'overview' && stats && (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                <div className="glass-card p-6">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="p-3 bg-blue-500/10 rounded-xl">
                                            <Users className="w-6 h-6 text-blue-500" />
                                        </div>
                                    </div>
                                    <h3 className="text-gray-400 text-sm font-medium">Total Investigators</h3>
                                    <p className="text-3xl font-bold mt-1">{stats.total_users}</p>
                                </div>
                                <div className="glass-card p-6">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="p-3 bg-purple-500/10 rounded-xl">
                                            <FileText className="w-6 h-6 text-purple-500" />
                                        </div>
                                    </div>
                                    <h3 className="text-gray-400 text-sm font-medium">Total Analyses</h3>
                                    <p className="text-3xl font-bold mt-1">{stats.total_scans}</p>
                                </div>
                                <div className="glass-card p-6">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="p-3 bg-green-500/10 rounded-xl">
                                            <ShieldCheck className="w-6 h-6 text-green-500" />
                                        </div>
                                    </div>
                                    <h3 className="text-gray-400 text-sm font-medium">Authenticity Avg</h3>
                                    <p className="text-3xl font-bold mt-1">{stats.authenticity_pct}%</p>
                                </div>
                                <div className="glass-card p-6">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="p-3 bg-red-500/10 rounded-xl">
                                            <AlertTriangle className="w-6 h-6 text-red-500" />
                                        </div>
                                    </div>
                                    <h3 className="text-gray-400 text-sm font-medium">Forgeries Found</h3>
                                    <p className="text-3xl font-bold mt-1">{stats.forgeries_detected}</p>
                                </div>
                            </div>

                            <div className="glass-card">
                                <div className="p-6 border-b border-white/5 flex justify-between items-center">
                                    <h2 className="text-xl font-bold">Recent Network Activity</h2>
                                    <button onClick={() => setActiveTab('documents')} className="text-primary text-sm hover:underline">View All</button>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="text-gray-400 text-xs uppercase tracking-wider">
                                                <th className="px-6 py-4 font-semibold">Investigator</th>
                                                <th className="px-6 py-4 font-semibold">Document</th>
                                                <th className="px-6 py-4 font-semibold">Type</th>
                                                <th className="px-6 py-4 font-semibold">Authenticity</th>
                                                <th className="px-6 py-4 font-semibold">Risk</th>
                                                <th className="px-6 py-4 font-semibold">Time</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5">
                                            {documents.slice(0, 5).map((doc) => (
                                                <tr key={doc.id} className="hover:bg-white/[0.02] transition-colors group">
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-bold text-primary">
                                                                {doc.uploaded_by?.substring(0, 2).toUpperCase()}
                                                            </div>
                                                            <span className="font-medium">{doc.uploaded_by}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 max-w-xs truncate font-mono text-xs text-gray-300">
                                                        {doc.filename}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="px-2 py-1 bg-white/5 rounded text-[10px] uppercase font-bold text-gray-400">
                                                            {doc.document_type}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-16 h-1 bg-white/5 rounded-full overflow-hidden">
                                                                <div 
                                                                    className={`h-full ${doc.authenticity_score < 0.5 ? 'bg-red-500' : 'bg-green-500'}`}
                                                                    style={{ width: `${doc.authenticity_score * 100}%` }}
                                                                ></div>
                                                            </div>
                                                            <span className="text-xs font-bold">{(doc.authenticity_score * 100).toFixed(0)}%</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${getRiskColor(doc.risk_level)}`}>
                                                            {doc.risk_level}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-xs text-gray-500">
                                                        {new Date(doc.upload_date).toLocaleString()}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}

                    {/* USERS TAB */}
                    {activeTab === 'users' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {users.map((u) => (
                                <div key={u.id} className="glass-card p-6 flex flex-col h-full group">
                                    <div className="flex justify-between items-start mb-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary text-xl font-bold border border-primary/20">
                                                {u.avatar_initials}
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-lg">{u.full_name}</h3>
                                                <p className="text-xs text-gray-500">@{u.username}</p>
                                            </div>
                                        </div>
                                        <div className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                                            u.role === 'admin' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/20' : 'bg-blue-500/20 text-blue-400 border border-blue-500/20'
                                        }`}>
                                            {u.role.replace('_', ' ')}
                                        </div>
                                    </div>
                                    
                                    <div className="space-y-3 mb-6 flex-1">
                                        <div className="flex items-center gap-3 text-sm text-gray-400">
                                            <ShieldAlert className="w-4 h-4 text-gray-600" />
                                            <span>{u.email || 'No email provided'}</span>
                                        </div>
                                        <div className="flex items-center gap-3 text-sm text-gray-400">
                                            <Clock className="w-4 h-4 text-gray-600" />
                                            <span>Last login: {u.last_login ? new Date(u.last_login).toLocaleDateString() : 'Never'}</span>
                                        </div>
                                    </div>

                                    <div className="pt-6 border-t border-white/5 flex gap-2">
                                        <button 
                                            onClick={() => {
                                                setSelectedUser(u);
                                                setIsResetPasswordOpen(true);
                                            }}
                                            className="p-2 hover:bg-white/5 rounded-lg text-gray-400 hover:text-white transition-all"
                                            title="Reset Password"
                                        >
                                            <Key className="w-4 h-4" />
                                        </button>
                                        <select 
                                            value={u.role}
                                            disabled={u.id === currentUser.id}
                                            onChange={(e) => handleUpdateRole(u.id, e.target.value)}
                                            className="flex-1 bg-white/5 border border-white/10 rounded-lg text-xs px-3 py-2 outline-none focus:border-primary disabled:opacity-50"
                                        >
                                            <option value="forensic_analyst" className="bg-[#1a1a1e]">Forensic Analyst</option>
                                            <option value="admin" className="bg-[#1a1a1e]">Administrator</option>
                                        </select>
                                        <button 
                                            disabled={u.id === currentUser.id}
                                            onClick={() => handleDeleteUser(u.id)}
                                            className="p-2 hover:bg-red-500/10 rounded-lg text-gray-600 hover:text-red-500 transition-all disabled:opacity-50"
                                            title="Delete Account"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* DOCUMENTS TAB */}
                    {activeTab === 'documents' && (
                        <div className="glass-card overflow-hidden">
                            <div className="p-6 border-b border-white/5 flex flex-wrap gap-4 justify-between items-center">
                                <h2 className="text-xl font-bold">Document Repository</h2>
                                <div className="flex gap-4">
                                    <div className="relative">
                                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                                        <input 
                                            type="text" 
                                            placeholder="Search filename..." 
                                            className="bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm focus:border-primary outline-none"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="text-gray-400 text-xs uppercase tracking-wider">
                                            <th className="px-6 py-4 font-semibold">ID</th>
                                            <th className="px-6 py-4 font-semibold">File Details</th>
                                            <th className="px-6 py-4 font-semibold">Status</th>
                                            <th className="px-6 py-4 font-semibold">Owner</th>
                                            <th className="px-6 py-4 font-semibold">Authenticity</th>
                                            <th className="px-6 py-4 font-semibold">Risk</th>
                                            <th className="px-6 py-4 font-semibold">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {documents.filter(d => d.filename.toLowerCase().includes(searchTerm.toLowerCase())).map((doc) => (
                                            <tr key={doc.id} className="hover:bg-white/[0.02] transition-colors group">
                                                <td className="px-6 py-4 text-xs font-mono text-gray-500">#{doc.id}</td>
                                                <td className="px-6 py-4">
                                                    <div>
                                                        <div className="font-medium text-sm truncate max-w-[200px]">{doc.filename}</div>
                                                        <div className="text-[10px] text-gray-500 uppercase">{doc.document_type} • {new Date(doc.upload_date).toLocaleDateString()}</div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-1.5">
                                                        {doc.status === 'completed' ? (
                                                            <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                                                        ) : (
                                                            <div className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                                                        )}
                                                        <span className={`text-xs capitalize ${doc.status === 'completed' ? 'text-green-500' : 'text-primary'}`}>
                                                            {doc.status}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-sm font-medium">@{doc.uploaded_by}</td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-16 h-1 bg-white/5 rounded-full overflow-hidden">
                                                            <div 
                                                                className={`h-full ${doc.authenticity_score < 0.5 ? 'bg-red-500' : 'bg-green-500'}`}
                                                                style={{ width: `${doc.authenticity_score * 100}%` }}
                                                            ></div>
                                                        </div>
                                                        <span className="text-xs font-bold">{(doc.authenticity_score * 100).toFixed(0)}%</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${getRiskColor(doc.risk_level)}`}>
                                                        {doc.risk_level}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <button 
                                                        onClick={() => handleDeleteDocument(doc.id)}
                                                        className="p-2 hover:bg-red-500/10 rounded-lg text-gray-600 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* AUDIT LOGS TAB */}
                    {activeTab === 'logs' && (
                        <div className="space-y-6">
                            {/* Log Summary Stats */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="glass-card p-4 flex items-center gap-4">
                                    <div className="p-2.5 bg-primary/10 rounded-xl">
                                        <ShieldAlert className="w-5 h-5 text-primary" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-gray-500 uppercase font-bold tracking-tight">Total Operations</p>
                                        <p className="text-xl font-bold">{adminActivities.length}+</p>
                                    </div>
                                </div>
                                <div className="glass-card p-4 flex items-center gap-4">
                                    <div className="p-2.5 bg-green-500/10 rounded-xl">
                                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-gray-500 uppercase font-bold tracking-tight">System Status</p>
                                        <p className="text-xl font-bold text-green-500">Secure</p>
                                    </div>
                                </div>
                                <div className="glass-card p-4 flex items-center gap-4">
                                    <div className="p-2.5 bg-purple-500/10 rounded-xl">
                                        <Clock className="w-5 h-5 text-purple-500" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-gray-500 uppercase font-bold tracking-tight">Last Activity</p>
                                        <p className="text-xl font-bold">
                                            {adminActivities.length > 0 
                                                ? new Date(adminActivities[0].timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                                : 'N/A'}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="glass-card">
                                <div className="p-6 border-b border-white/5 flex justify-between items-center">
                                    <h2 className="text-xl font-bold">Admin Activity Log</h2>
                                    <div className="text-xs text-primary font-mono bg-primary/10 px-3 py-1 rounded-full uppercase tracking-tighter font-bold">Superpower Audit</div>
                                </div>
                                <div className="p-2">
                                    {adminActivities.length > 0 ? adminActivities.map((activity) => (
                                        <div key={activity.id} className="flex items-center gap-6 p-4 hover:bg-white/[0.02] rounded-xl transition-all group border-b border-white/[0.02] last:border-0">
                                            <div className="p-3 rounded-xl bg-primary/10">
                                                <Settings2 className="w-5 h-5 text-primary" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex justify-between items-start mb-1">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-white uppercase text-[10px] bg-white/5 px-2 py-0.5 rounded border border-white/10 tracking-widest">
                                                            {activity.action}
                                                        </span>
                                                        <h4 className="font-medium text-gray-300 text-sm">
                                                            {activity.details}
                                                        </h4>
                                                    </div>
                                                    <span className="text-[10px] text-gray-600 font-mono">{new Date(activity.timestamp).toLocaleString()}</span>
                                                </div>
                                                <div className="flex items-center gap-4 text-[11px] text-gray-500">
                                                    <span className="flex items-center gap-1 font-bold"><UserCircle2 className="w-3 h-3 text-primary" /> Admin: @{activity.admin_username}</span>
                                                    <span className="flex items-center gap-1 italic opacity-60">Target: {activity.target_type} #{activity.target_id}</span>
                                                </div>
                                            </div>
                                        </div>
                                    )) : (
                                        <div className="p-12 text-center text-gray-500">No administrative activities recorded yet.</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Modals */}
            <Modal 
                isOpen={isCreateUserOpen} 
                onClose={() => setIsCreateUserOpen(false)}
                title="Provision New Investigator Account"
            >
                <form onSubmit={handleCreateUser} className="space-y-4">
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Full Name</label>
                        <input 
                            required
                            type="text"
                            placeholder="John Doe"
                            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 outline-none focus:border-primary transition-all"
                            value={newUserData.full_name}
                            onChange={(e) => setNewUserData({...newUserData, full_name: e.target.value})}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Username</label>
                            <input 
                                required
                                type="text"
                                placeholder="jdoe"
                                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 outline-none focus:border-primary transition-all"
                                value={newUserData.username}
                                onChange={(e) => setNewUserData({...newUserData, username: e.target.value})}
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Role</label>
                            <select 
                                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 outline-none focus:border-primary transition-all"
                                value={newUserData.role}
                                onChange={(e) => setNewUserData({...newUserData, role: e.target.value})}
                            >
                                <option value="forensic_analyst" className="bg-[#1a1a1e]">Forensic Analyst</option>
                                <option value="admin" className="bg-[#1a1a1e]">Administrator</option>
                            </select>
                        </div>
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Email Address</label>
                        <input 
                            type="email"
                            placeholder="j.doe@dataclone.ai"
                            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 outline-none focus:border-primary transition-all"
                            value={newUserData.email}
                            onChange={(e) => setNewUserData({...newUserData, email: e.target.value})}
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Temporary Password</label>
                        <input 
                            required
                            type="password"
                            placeholder="••••••••"
                            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 outline-none focus:border-primary transition-all"
                            value={newUserData.password}
                            onChange={(e) => setNewUserData({...newUserData, password: e.target.value})}
                        />
                    </div>
                    <div className="pt-4">
                        <button type="submit" className="btn-primary w-full py-4 text-lg">Initialize Account</button>
                    </div>
                </form>
            </Modal>

            <Modal 
                isOpen={isResetPasswordOpen} 
                onClose={() => setIsResetPasswordOpen(false)}
                title={`Reset Password: ${selectedUser?.username}`}
            >
                <form onSubmit={handleResetPassword} className="space-y-4">
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">New Secure Password</label>
                        <input 
                            required
                            type="password"
                            placeholder="••••••••"
                            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 outline-none focus:border-primary transition-all"
                            value={resetPasswordData.new_password}
                            onChange={(e) => setResetPasswordData({new_password: e.target.value})}
                        />
                    </div>
                    <div className="pt-4 flex gap-3">
                        <button type="button" onClick={() => setIsResetPasswordOpen(false)} className="btn-secondary flex-1">Cancel</button>
                        <button type="submit" className="btn-primary flex-1">Confirm Reset</button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default AdminPage;

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Settings, 
    User, 
    Lock, 
    Cpu, 
    Shield, 
    Save, 
    AlertCircle, 
    CheckCircle2, 
    Loader2,
    Database,
    Activity
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authService, documentService } from '../services/api';

const SettingsPage = () => {
    const { user, login } = useAuth();
    const [activeTab, setActiveTab] = useState('account');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState({ type: '', message: '' });
    
    // Form States
    const [profileForm, setProfileForm] = useState({
        full_name: user?.full_name || '',
        email: user?.email || '',
    });
    
    const [passwordForm, setPasswordForm] = useState({
        current_password: '',
        new_password: '',
        confirm_password: '',
    });

    const [health, setHealth] = useState(null);

    useEffect(() => {
        if (activeTab === 'system') {
            documentService.getHealth().then(setHealth).catch(console.error);
        }
    }, [activeTab]);

    const handleProfileSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setStatus({ type: '', message: '' });
        try {
            const updatedUser = await authService.updateProfile(profileForm);
            // Update local auth context if needed - usually handled by re-fetching or manual sync
            setStatus({ type: 'success', message: 'Profile updated successfully' });
        } catch (err) {
            setStatus({ type: 'error', message: err.response?.data?.detail || 'Failed to update profile' });
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        if (passwordForm.new_password !== passwordForm.confirm_password) {
            setStatus({ type: 'error', message: 'Passwords do not match' });
            return;
        }
        setLoading(true);
        setStatus({ type: '', message: '' });
        try {
            await authService.changePassword({
                current_password: passwordForm.current_password,
                new_password: passwordForm.new_password,
            });
            setStatus({ type: 'success', message: 'Password changed successfully' });
            setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
        } catch (err) {
            setStatus({ type: 'error', message: err.response?.data?.detail || 'Failed to change password' });
        } finally {
            setLoading(false);
        }
    };

    const tabs = [
        { id: 'account', label: 'Account', icon: User },
        { id: 'security', label: 'Security', icon: Lock },
        { id: 'system', label: 'System', icon: Cpu },
    ];

    return (
        <div className="max-w-4xl mx-auto pb-20">
            <header className="mb-8">
                <h1 className="text-2xl font-bold flex items-center gap-2 mb-2">
                    <Settings className="w-6 h-6 text-primary" />
                    System Settings
                </h1>
                <p className="text-gray-500 text-sm">Manage your account preferences and forensic engine configuration.</p>
            </header>

            <div className="flex flex-col md:flex-row gap-8">
                {/* Sidebar Tabs */}
                <aside className="w-full md:w-64 space-y-2">
                    {tabs.map((tab) => {
                        const Icon = tab.icon;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => { setActiveTab(tab.id); setStatus({ type: '', message: '' }); }}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                                    activeTab === tab.id 
                                    ? 'bg-primary/20 text-primary border-r-4 border-primary' 
                                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                                }`}
                            >
                                <Icon className="w-4 h-4" />
                                <span className="font-medium text-sm">{tab.label}</span>
                            </button>
                        );
                    })}
                </aside>

                {/* Content Area */}
                <main className="flex-1">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={activeTab}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="glass-card p-8"
                        >
                            {status.message && (
                                <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 text-sm ${
                                    status.type === 'success' ? 'bg-secondary/10 text-secondary border border-secondary/20' : 'bg-danger/10 text-danger border border-danger/20'
                                }`}>
                                    {status.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                                    {status.message}
                                </div>
                            )}

                            {activeTab === 'account' && (
                                <form onSubmit={handleProfileSubmit} className="space-y-6">
                                    <div className="flex items-center gap-4 mb-8">
                                        <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-primary to-accent p-1">
                                            <div className="w-full h-full rounded-full bg-card flex items-center justify-center text-xl font-bold">
                                                {user?.avatar_initials}
                                            </div>
                                        </div>
                                        <div>
                                            <h3 className="font-bold">{user?.username}</h3>
                                            <p className="text-xs text-gray-500 uppercase tracking-widest leading-none mt-1">{user?.role}</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Full Name</label>
                                            <input 
                                                type="text"
                                                value={profileForm.full_name}
                                                onChange={(e) => setProfileForm({...profileForm, full_name: e.target.value})}
                                                className="w-full bg-black/40 border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-primary transition-colors"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Email Address</label>
                                            <input 
                                                type="email"
                                                value={profileForm.email}
                                                onChange={(e) => setProfileForm({...profileForm, email: e.target.value})}
                                                className="w-full bg-black/40 border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-primary transition-colors"
                                            />
                                        </div>
                                    </div>

                                    <div className="pt-4 flex justify-end">
                                        <button 
                                            disabled={loading}
                                            type="submit" 
                                            className="btn-primary flex items-center gap-2"
                                        >
                                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                            Save Changes
                                        </button>
                                    </div>
                                </form>
                            )}

                            {activeTab === 'security' && (
                                <form onSubmit={handlePasswordSubmit} className="space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Current Password</label>
                                        <input 
                                            type="password"
                                            value={passwordForm.current_password}
                                            onChange={(e) => setPasswordForm({...passwordForm, current_password: e.target.value})}
                                            className="w-full bg-black/40 border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-primary transition-colors"
                                            required
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">New Password</label>
                                            <input 
                                                type="password"
                                                value={passwordForm.new_password}
                                                onChange={(e) => setPasswordForm({...passwordForm, new_password: e.target.value})}
                                                className="w-full bg-black/40 border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-primary transition-colors"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Confirm New Password</label>
                                            <input 
                                                type="password"
                                                value={passwordForm.confirm_password}
                                                onChange={(e) => setPasswordForm({...passwordForm, confirm_password: e.target.value})}
                                                className="w-full bg-black/40 border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-primary transition-colors"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="pt-4 flex justify-end">
                                        <button 
                                            disabled={loading}
                                            type="submit" 
                                            className="bg-accent hover:bg-accent/80 text-white font-medium py-2 px-6 rounded-lg transition-all active:scale-95 flex items-center gap-2"
                                        >
                                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
                                            Update Security
                                        </button>
                                    </div>
                                </form>
                            )}

                            {activeTab === 'system' && (
                                <div className="space-y-8">
                                    <div>
                                        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                                            <Activity className="w-5 h-5 text-primary" />
                                            Engine Connectivity
                                        </h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="p-4 rounded-xl bg-white/5 border border-border">
                                                <p className="text-xs text-gray-500 uppercase font-bold mb-1">API Status</p>
                                                <div className="flex items-center gap-2">
                                                    <span className={`w-2 h-2 rounded-full ${health?.status === 'ok' ? 'bg-secondary animate-pulse' : 'bg-danger'}`} />
                                                    <span className="font-mono text-sm uppercase tracking-widest">{health?.status || 'disconn'}</span>
                                                </div>
                                            </div>
                                            <div className="p-4 rounded-xl bg-white/5 border border-border">
                                                <p className="text-xs text-gray-500 uppercase font-bold mb-1">Engine Version</p>
                                                <span className="font-mono text-sm tracking-widest">v{health?.version || '0.0.0'}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                                            <Database className="w-5 h-5 text-accent" />
                                            AI Module Status
                                        </h3>
                                        <div className="space-y-3">
                                            {health?.ai_status ? Object.entries(health.ai_status).map(([key, val]) => (
                                                <div key={key} className="flex justify-between items-center p-3 rounded-lg bg-black/20 text-sm">
                                                    <span className="capitalize text-gray-400">{key.replace('_', ' ')}</span>
                                                    <span className="text-secondary font-bold text-xs uppercase tracking-widest">{String(val)}</span>
                                                </div>
                                            )) : (
                                                <p className="text-gray-600 text-sm italic">Engine statistics unavailable</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    </AnimatePresence>
                </main>
            </div>
        </div>
    );
};

export default SettingsPage;

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, CheckCircle2, XCircle, Info, X } from 'lucide-react';

const iconMap = {
    danger: XCircle,
    warning: AlertTriangle,
    success: CheckCircle2,
    info: Info,
};

const colorMap = {
    danger: {
        icon: 'text-red-400',
        bg: 'bg-red-500/10',
        border: 'border-red-500/30',
        btn: 'bg-red-500 hover:bg-red-600',
    },
    warning: {
        icon: 'text-amber-400',
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/30',
        btn: 'bg-amber-500 hover:bg-amber-600',
    },
    success: {
        icon: 'text-green-400',
        bg: 'bg-green-500/10',
        border: 'border-green-500/30',
        btn: 'bg-green-500 hover:bg-green-600',
    },
    info: {
        icon: 'text-blue-400',
        bg: 'bg-blue-500/10',
        border: 'border-blue-500/30',
        btn: 'bg-blue-500 hover:bg-blue-600',
    },
};

/**
 * ConfirmModal — styled replacement for window.confirm()
 *
 * Props:
 *   open        — boolean
 *   onConfirm   — () => void
 *   onCancel    — () => void
 *   title       — string
 *   message     — string | ReactNode
 *   confirmText — string (default "Confirm")
 *   cancelText  — string (default "Cancel")
 *   variant     — 'danger' | 'warning' | 'success' | 'info'
 */
export const ConfirmModal = ({
    open,
    onConfirm,
    onCancel,
    title = 'Are you sure?',
    message = '',
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    variant = 'danger',
}) => {
    const Icon = iconMap[variant] || iconMap.info;
    const colors = colorMap[variant] || colorMap.info;

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4"
                    style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}
                    onClick={onCancel}
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 20 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                        className="glass-card w-full max-w-md p-6 relative"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Close button */}
                        <button
                            onClick={onCancel}
                            className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-white/10 transition-colors text-gray-500 hover:text-white"
                        >
                            <X className="w-4 h-4" />
                        </button>

                        {/* Icon */}
                        <div className={`w-14 h-14 rounded-2xl ${colors.bg} border ${colors.border} flex items-center justify-center mx-auto mb-4`}>
                            <Icon className={`w-7 h-7 ${colors.icon}`} />
                        </div>

                        {/* Title & message */}
                        <h3 className="text-lg font-bold text-center mb-2">{title}</h3>
                        <p className="text-sm text-gray-400 text-center mb-6 leading-relaxed">{message}</p>

                        {/* Actions */}
                        <div className="flex gap-3">
                            <button
                                onClick={onCancel}
                                className="flex-1 py-2.5 rounded-lg border border-border text-sm font-medium hover:bg-white/5 transition-all active:scale-95"
                            >
                                {cancelText}
                            </button>
                            <button
                                onClick={onConfirm}
                                className={`flex-1 py-2.5 rounded-lg text-white text-sm font-medium transition-all active:scale-95 ${colors.btn}`}
                            >
                                {confirmText}
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

/**
 * AlertModal — styled replacement for window.alert()
 *
 * Props:
 *   open     — boolean
 *   onClose  — () => void
 *   title    — string
 *   message  — string | ReactNode
 *   variant  — 'danger' | 'warning' | 'success' | 'info'
 */
export const AlertModal = ({
    open,
    onClose,
    title = 'Notice',
    message = '',
    variant = 'info',
}) => {
    const Icon = iconMap[variant] || iconMap.info;
    const colors = colorMap[variant] || colorMap.info;

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4"
                    style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 20 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                        className="glass-card w-full max-w-sm p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className={`w-14 h-14 rounded-2xl ${colors.bg} border ${colors.border} flex items-center justify-center mx-auto mb-4`}>
                            <Icon className={`w-7 h-7 ${colors.icon}`} />
                        </div>

                        <h3 className="text-lg font-bold text-center mb-2">{title}</h3>
                        <p className="text-sm text-gray-400 text-center mb-6 leading-relaxed">{message}</p>

                        <button
                            onClick={onClose}
                            className={`w-full py-2.5 rounded-lg text-white text-sm font-medium transition-all active:scale-95 ${colors.btn}`}
                        >
                            OK
                        </button>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
/**
 * Modal — generic container for content
 */
const Modal = ({
    isOpen,
    onClose,
    title,
    children,
}) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4"
                    style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0, y: 30 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.95, opacity: 0, y: 30 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 400 }}
                        className="glass-card w-full max-w-lg overflow-hidden relative shadow-2xl shadow-black/50"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-gradient-to-r from-card to-white/[0.02]">
                            <h3 className="text-xl font-bold tracking-tight">{title}</h3>
                            <button
                                onClick={onClose}
                                className="p-2 rounded-xl hover:bg-white/10 transition-all text-gray-500 hover:text-white"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="p-6 max-h-[80vh] overflow-y-auto custom-scrollbar">
                            {children}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default Modal;

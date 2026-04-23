import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
    baseURL: API_BASE_URL,
});

// Add request interceptor to attach token
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('dc_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

export const documentService = {
    upload: async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        const response = await api.post('/analyze', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    },

    getStats: async () => {
        const response = await api.get('/stats');
        return response.data;
    },

    getRecentScans: async (limit = 5) => {
        const response = await api.get(`/recent-scans?limit=${limit}`);
        return response.data;
    },

    getHealth: async () => {
        const response = await api.get('/health');
        return response.data;
    },

    getIdentityNetwork: async () => {
        const response = await api.get('/linkage/network');
        return response.data;
    },
 
    getAuditLogs: async (page = 1, limit = 10, riskLevel = null) => {
        let url = `/audit-logs?page=${page}&limit=${limit}`;
        if (riskLevel) url += `&risk_level=${riskLevel}`;
        const response = await api.get(url);
        return response.data;
    },
    
    getDocument: async (id) => {
        const response = await api.get(`/documents/${id}`);
        return response.data;
    },

    deleteDocument: async (id) => {
        const response = await api.delete(`/documents/${id}`);
        return response.data;
    },
    
    bulkDeleteDocuments: async (ids) => {
        const response = await api.post('/documents/bulk-delete', { ids });
        return response.data;
    }
};
 
export const authService = {
    updateProfile: async (data) => {
        const response = await api.put('/auth/me', data);
        return response.data;
    },
    changePassword: async (data) => {
        const response = await api.post('/auth/change-password', data);
        return response.data;
    },
    getUserStats: async () => {
        const response = await api.get('/auth/user-stats');
        return response.data;
    }
};

export const adminService = {
    // Stats
    getStats: async () => {
        const response = await api.get('/admin/stats');
        return response.data;
    },

    // Users
    getUsers: async () => {
        const response = await api.get('/admin/users');
        return response.data;
    },
    createUser: async (data) => {
        const response = await api.post('/admin/users', data);
        return response.data;
    },
    updateUserRole: async (userId, role) => {
        const response = await api.put(`/admin/users/${userId}/role`, { role });
        return response.data;
    },
    resetUserPassword: async (userId, new_password) => {
        const response = await api.put(`/admin/users/${userId}/password`, { new_password });
        return response.data;
    },
    deleteUser: async (userId) => {
        const response = await api.delete(`/admin/users/${userId}`);
        return response.data;
    },

    // Documents
    getDocuments: async (page = 1, limit = 15, userId = null, status = null) => {
        let url = `/admin/documents?page=${page}&limit=${limit}`;
        if (userId) url += `&user_id=${userId}`;
        if (status) url += `&status=${status}`;
        const response = await api.get(url);
        return response.data;
    },
    deleteDocument: async (docId) => {
        const response = await api.delete(`/admin/documents/${docId}`);
        return response.data;
    },

    // Audit Logs
    getAuditLogs: async (page = 1, limit = 10, riskLevel = null, userId = null) => {
        let url = `/admin/audit-logs?page=${page}&limit=${limit}`;
        if (riskLevel) url += `&risk_level=${riskLevel}`;
        if (userId) url += `&user_id=${userId}`;
        const response = await api.get(url);
        return response.data;
    },

    // Admin Activities
    getActivities: async (page = 1, limit = 20) => {
        const response = await api.get(`/admin/activities?page=${page}&limit=${limit}`);
        return response.data;
    },

    // Recent Scans
    getRecentScans: async (limit = 50) => {
        const response = await api.get(`/admin/recent-scans?limit=${limit}`);
        return response.data;
    },
};

export default api;

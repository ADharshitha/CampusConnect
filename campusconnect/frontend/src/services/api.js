/**
 * CampusConnect API Client Service
 * Centralizes all communication between React Frontend and Flask REST API.
 */

const API_BASE = (
  typeof window !== 'undefined' &&
  window.location.port &&
  window.location.port !== '5500'
)
  ? 'http://127.0.0.1:5500/api'
  : '/api';

export const getAuthToken = () => {
  return localStorage.getItem('campusconnect_token') || '';
};

export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('campusconnect_token', token);
  } else {
    localStorage.removeItem('campusconnect_token');
  }
};

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('campusconnect_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setStoredUser = (user) => {
  if (user) {
    localStorage.setItem('campusconnect_user', JSON.stringify(user));
  } else {
    localStorage.removeItem('campusconnect_user');
  }
};

async function apiRequest(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }

  return data;
}

export const api = {
  // Auth
  register: (body) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  gmailAuth: (body) => apiRequest('/auth/gmail', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  getMe: () => apiRequest('/auth/me'),
  getDemoUsers: () => apiRequest('/auth/demo-users'),
  switchUser: (userId) => apiRequest(`/auth/switch-user/${userId}`, { method: 'POST' }),

  // Uploads
  uploadImage: async (file) => {
    const token = getAuthToken();
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE}/upload`, {
      method: 'POST',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      body: formData
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `Upload failed with status ${response.status}`);
    }
    return data;
  },

  // Profiles
  getUserProfile: (userId) => apiRequest(`/users/${userId}`),
  updateProfile: (body) => apiRequest('/users/profile', { method: 'PUT', body: JSON.stringify(body) }),
  getUserPosts: (userId) => apiRequest(`/users/${userId}/posts`),

  // Connections & Graph
  getMyNetwork: () => apiRequest('/connections/my-network'),
  getPendingRequests: () => apiRequest('/connections/pending'),
  sendConnectionRequest: (receiverId) => apiRequest('/connections/request', { method: 'POST', body: JSON.stringify({ receiver_id: receiverId }) }),
  acceptConnectionRequest: (requestId, senderId) => apiRequest('/connections/accept', { method: 'POST', body: JSON.stringify({ request_id: requestId, sender_id: senderId }) }),
  rejectConnectionRequest: (requestId, senderId) => apiRequest('/connections/reject', { method: 'POST', body: JSON.stringify({ request_id: requestId, sender_id: senderId }) }),
  cancelConnectionRequest: (requestId, receiverId) => apiRequest('/connections/cancel', { method: 'POST', body: JSON.stringify({ request_id: requestId, receiver_id: receiverId }) }),
  removeConnection: (userId) => apiRequest(`/connections/${userId}`, { method: 'DELETE' }),
  getConnectionPath: (targetId) => apiRequest(`/connections/path?target_id=${targetId}`),
  getRecommendations: (limit = 8) => apiRequest(`/connections/recommendations?limit=${limit}`),

  // Posts & Heap Feed
  getHomeFeed: (limit = 50) => apiRequest(`/posts/feed?limit=${limit}`),
  createPost: (body) => apiRequest('/posts', { method: 'POST', body: JSON.stringify(body) }),
  deletePost: (postId) => apiRequest(`/posts/${postId}`, { method: 'DELETE' }),
  toggleLike: (postId) => apiRequest(`/posts/${postId}/like`, { method: 'POST' }),
  getComments: (postId) => apiRequest(`/posts/${postId}/comments`),
  addComment: (postId, content) => apiRequest(`/posts/${postId}/comments`, { method: 'POST', body: JSON.stringify({ content }) }),

  // Search (Trie + Hash Table)
  getSearchSuggestions: (q) => apiRequest(`/search/suggestions?q=${encodeURIComponent(q)}`),
  searchStudents: (q) => apiRequest(`/search?q=${encodeURIComponent(q)}`),

  // Notifications (Queue)
  getNotifications: () => apiRequest('/notifications'),
  markNotificationRead: (id) => apiRequest(`/notifications/${id}/read`, { method: 'POST' }),
  markAllNotificationsRead: () => apiRequest('/notifications/read-all', { method: 'POST' }),

  // Undo (Stack)
  getUndoStatus: () => apiRequest('/undo/status'),
  performUndo: () => apiRequest('/undo', { method: 'POST' }),

  // DSA Inspector
  inspectDSA: () => apiRequest('/dsa/inspect'),
};

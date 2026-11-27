import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  UserPlus,
  Trash2,
  Sparkles,
  Search,
  Award
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function NetworkPage({
  onSelectUser,
  triggerUndoToast
}) {
  const { refreshUser } = useAuth();
  const [connections, setConnections] = useState([]);
  const [pendingReceived, setPendingReceived] = useState([]);
  const [pendingSent, setPendingSent] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [searchFilter, setSearchFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadNetworkData = async () => {
    setLoading(true);
    try {
      const [netRes, pendRes, recsRes] = await Promise.all([
        api.getMyNetwork(),
        api.getPendingRequests(),
        api.getRecommendations(12)
      ]);
      setConnections(netRes.connections || []);
      setPendingReceived(pendRes.received || []);
      setPendingSent(pendRes.sent || []);
      setRecommendations(recsRes.recommendations || []);
    } catch (err) {
      console.error('Failed to load network data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNetworkData();
  }, []);

  const handleAccept = async (req) => {
    try {
      await api.acceptConnectionRequest(req.request_id, req.id);
      setPendingReceived(prev => prev.filter(r => r.request_id !== req.request_id));
      await loadNetworkData();
      await refreshUser();
      if (triggerUndoToast) {
        triggerUndoToast(`Connected with ${req.full_name}. Click Undo to revert.`);
      }
    } catch (err) {
      alert(err.message || 'Failed to accept connection.');
    }
  };

  const handleReject = async (req) => {
    try {
      await api.rejectConnectionRequest(req.request_id, req.id);
      setPendingReceived(prev => prev.filter(r => r.request_id !== req.request_id));
    } catch (err) {
      alert(err.message || 'Failed to reject connection.');
    }
  };

  const handleCancelSent = async (req) => {
    try {
      await api.cancelConnectionRequest(req.request_id, req.id);
      setPendingSent(prev => prev.filter(r => r.request_id !== req.request_id));
    } catch (err) {
      alert(err.message || 'Failed to cancel request.');
    }
  };

  const handleRemoveConnection = async (targetUser) => {
    if (!window.confirm(`Are you sure you want to remove connection with ${targetUser.full_name}? (Undo is available)`)) {
      return;
    }

    try {
      await api.removeConnection(targetUser.id);
      setConnections(prev => prev.filter(c => c.id !== targetUser.id));
      await refreshUser();
      if (triggerUndoToast) {
        triggerUndoToast(`Removed connection with ${targetUser.full_name}. Click Undo to restore.`);
      }
    } catch (err) {
      alert(err.message || 'Failed to remove connection.');
    }
  };

  const handleConnectRecommendation = async (targetUser) => {
    try {
      await api.sendConnectionRequest(targetUser.id);
      setRecommendations(prev => prev.filter(r => r.user.id !== targetUser.id));
      setPendingSent(prev => [...prev, targetUser]);
      if (triggerUndoToast) {
        triggerUndoToast(`Connection request sent to ${targetUser.full_name}. Click Undo to cancel.`);
      }
    } catch (err) {
      alert(err.message || 'Failed to send request.');
    }
  };

  const filteredConnections = connections.filter(c =>
    c.full_name.toLowerCase().includes(searchFilter.toLowerCase()) ||
    c.programme.toLowerCase().includes(searchFilter.toLowerCase()) ||
    c.university.toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-5 space-y-5">
      {/* Network Overview Banner */}
      <div className="linkedin-card p-5 bg-gradient-to-r from-brand-700 via-brand-600 to-blush-500 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">My Student Network</h1>
          <p className="text-xs text-brand-50 mt-1">
            Manage your student connections, invitations, and discover peers across campuses
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="bg-white/15 backdrop-blur-md px-4 py-2 rounded-xl text-center border border-white/25">
            <span className="text-[11px] text-brand-50 block">Connections</span>
            <span className="text-xl font-bold">{connections.length}</span>
          </div>

          <div className="bg-white/15 backdrop-blur-md px-4 py-2 rounded-xl text-center border border-white/25">
            <span className="text-[11px] text-brand-50 block">Pending</span>
            <span className="text-xl font-bold">{pendingReceived.length}</span>
          </div>
        </div>
      </div>

      {/* PENDING RECEIVED INVITATIONS */}
      {pendingReceived.length > 0 && (
        <section className="linkedin-card p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-blush-100 pb-2">
            <h2 className="font-bold text-sm text-gray-900 flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-brand-600" />
              <span>Invitations Received ({pendingReceived.length})</span>
            </h2>
          </div>

          <div className="divide-y divide-blush-100">
            {pendingReceived.map((req) => (
              <div key={req.request_id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-3">
                  <img
                    src={req.profile_picture}
                    alt={req.full_name}
                    className="w-12 h-12 rounded-full object-cover border border-blush-200"
                  />
                  <div>
                    <button
                      onClick={() => onSelectUser(req.id)}
                      className="text-sm font-bold text-gray-900 hover:underline hover:text-brand-600 block text-left"
                    >
                      {req.full_name}
                    </button>
                    <p className="text-xs text-gray-600">{req.programme}</p>
                    <p className="text-[11px] text-gray-400">{req.university}</p>
                    {req.mutual_count > 0 && (
                      <span className="text-[10px] text-brand-700 font-semibold mt-0.5 block">
                        {req.mutual_count} mutual connection{req.mutual_count > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2 self-end sm:self-center">
                  <button
                    onClick={() => handleReject(req)}
                    className="px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-blush-50 rounded-full border border-blush-200 transition"
                  >
                    Ignore
                  </button>
                  <button
                    onClick={() => handleAccept(req)}
                    className="px-4 py-1.5 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-full shadow transition"
                  >
                    Accept
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* PENDING SENT REQUESTS */}
      {pendingSent.length > 0 && (
        <section className="linkedin-card p-4 space-y-3">
          <div className="border-b border-blush-100 pb-2 flex items-center justify-between">
            <h2 className="font-bold text-sm text-gray-900">Pending Outgoing Requests ({pendingSent.length})</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingSent.map((req) => (
              <div key={req.request_id || req.id} className="p-3 bg-blush-50/70 border border-blush-200 rounded-xl flex items-center justify-between">
                <div className="flex items-center space-x-2.5 min-w-0 mr-2">
                  <img
                    src={req.profile_picture}
                    alt={req.full_name}
                    className="w-9 h-9 rounded-full object-cover border border-blush-200"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-900 truncate">{req.full_name}</p>
                    <p className="text-[10px] text-gray-500 truncate">{req.programme}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleCancelSent(req)}
                  className="text-xs text-blush-700 hover:bg-blush-100 border border-blush-300 px-2.5 py-1 rounded-lg transition font-medium flex-shrink-0"
                >
                  Cancel
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* MY CONNECTIONS DIRECTORY */}
      <section className="linkedin-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blush-100 pb-3">
          <div>
            <h2 className="font-bold text-base text-gray-900 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-brand-600" />
              <span>Direct Connections ({connections.length})</span>
            </h2>
            <p className="text-xs text-gray-500">Students in your direct network</p>
          </div>

          {/* Search within network */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-blush-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search your connections..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 bg-blush-50 border border-blush-200 rounded-lg focus:outline-none focus:bg-white focus:ring-1 focus:ring-brand-600"
            />
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-gray-400 py-8 text-center">Loading your network connections...</p>
        ) : filteredConnections.length === 0 ? (
          <div className="text-center py-8 text-gray-500 space-y-2">
            <p className="text-sm font-semibold">No connections found.</p>
            <p className="text-xs">Send connection requests from People You May Know to grow your network!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredConnections.map((conn) => (
              <div
                key={conn.id}
                className="p-4 border border-blush-200 rounded-xl hover:border-brand-300 hover:shadow-sm transition flex flex-col justify-between space-y-3 bg-white"
              >
                <div className="flex items-start space-x-3">
                  <button onClick={() => onSelectUser(conn.id)} className="flex-shrink-0">
                    <img
                      src={conn.profile_picture}
                      alt={conn.full_name}
                      className="w-12 h-12 rounded-full object-cover border border-blush-200 hover:opacity-90 transition"
                    />
                  </button>

                  <div className="min-w-0">
                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => onSelectUser(conn.id)}
                        className="font-bold text-xs text-gray-900 hover:underline hover:text-brand-600 truncate block text-left"
                      >
                        {conn.full_name}
                      </button>
                      <span className="text-[10px] font-bold bg-brand-50 text-brand-700 px-1.5 py-0.2 rounded border border-brand-200">
                        1st
                      </span>
                    </div>

                    <p className="text-[11px] text-gray-500 truncate mt-0.5">{conn.programme}</p>
                    <p className="text-[10px] text-gray-400 truncate flex items-center gap-1">
                      <Award className="w-3 h-3 text-brand-600" /> {conn.university}
                    </p>
                    {conn.mutual_count > 0 && (
                      <p className="text-[10px] text-brand-700 font-semibold mt-1">
                        {conn.mutual_count} mutual connection{conn.mutual_count > 1 ? 's' : ''}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-blush-100 text-xs">
                  <button
                    onClick={() => onSelectUser(conn.id)}
                    className="text-brand-700 hover:bg-brand-50 px-2.5 py-1 rounded font-semibold transition text-[11px]"
                  >
                    View Profile
                  </button>

                  <button
                    onClick={() => handleRemoveConnection(conn)}
                    className="text-gray-400 hover:text-blush-700 p-1 rounded hover:bg-blush-50 transition"
                    title="Remove Connection (Undo Available)"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* PEOPLE YOU MAY KNOW */}
      <section className="linkedin-card p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-blush-100 pb-3">
          <div>
            <h2 className="font-bold text-base text-gray-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-600" />
              <span>People You May Know</span>
            </h2>
            <p className="text-xs text-gray-500">
              Suggested peers based on shared courses, skills, and mutual connections
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {recommendations.map((rec) => {
            const u = rec.user;
            return (
              <div
                key={u.id}
                className="p-4 border border-blush-200 rounded-xl hover:border-brand-300 hover:shadow-md transition flex flex-col justify-between space-y-3 bg-white"
              >
                <div className="flex items-start space-x-3">
                  <button onClick={() => onSelectUser(u.id)} className="flex-shrink-0">
                    <img
                      src={u.profile_picture}
                      alt={u.full_name}
                      className="w-12 h-12 rounded-full object-cover border border-blush-200"
                    />
                  </button>
                  <div className="min-w-0">
                    <button
                      onClick={() => onSelectUser(u.id)}
                      className="font-bold text-xs text-gray-900 hover:underline hover:text-brand-600 truncate block text-left"
                    >
                      {u.full_name}
                    </button>
                    <p className="text-[11px] text-gray-500 truncate">{u.programme}</p>
                    <p className="text-[10px] text-gray-400 truncate">{u.university}</p>
                  </div>
                </div>

                <div className="p-2 bg-blush-50/70 rounded-lg text-[10px] text-gray-600 border border-blush-100">
                  <span className="font-semibold text-gray-700 block">Suggested because:</span>
                  <p className="truncate">{rec.reason}</p>
                </div>

                <div className="flex items-center space-x-2 pt-1 border-t border-blush-100">
                  <button
                    onClick={() => handleConnectRecommendation(u)}
                    className="flex-1 py-1.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-full shadow transition flex items-center justify-center space-x-1"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Connect</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { X, Users, ArrowRight, Award, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function DemoUserSwitcherModal({ isOpen, onClose }) {
  const { user, switchUser } = useAuth();
  const [demoUsers, setDemoUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [switchingId, setSwitchingId] = useState(null);

  useEffect(() => {
    if (isOpen) {
      loadUsers();
    }
  }, [isOpen]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await api.getDemoUsers();
      setDemoUsers(res.users || []);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSwitch = async (targetId) => {
    if (targetId === user?.id) {
      onClose();
      return;
    }
    setSwitchingId(targetId);
    try {
      await switchUser(targetId);
      onClose();
    } catch (err) {
      alert(err.message || 'Failed to switch user.');
    } finally {
      setSwitchingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-blush-200 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-blush-100 flex items-center justify-between bg-blush-50">
          <div className="flex items-center space-x-2.5">
            <Users className="w-5 h-5 text-brand-600" />
            <div>
              <h2 className="text-base font-bold text-gray-900">Switch Student Account</h2>
              <p className="text-xs text-gray-500">Select a student profile to switch sessions</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Grid */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {loading ? (
            <p className="text-xs text-gray-500 col-span-2 text-center py-6">Loading student accounts...</p>
          ) : (
            demoUsers.map((u) => {
              const isCurrent = user?.id === u.id;
              const isSwitching = switchingId === u.id;

              return (
                <div
                  key={u.id}
                  className={`p-3.5 rounded-xl border transition flex items-center justify-between ${
                    isCurrent
                      ? 'border-brand-600 bg-brand-50/40 ring-1 ring-brand-600'
                      : 'border-blush-200 hover:border-brand-300 hover:bg-blush-50/50'
                  }`}
                >
                  <div className="flex items-center space-x-3 min-w-0 mr-2">
                    <img
                      src={u.profile_picture}
                      alt={u.full_name}
                      className="w-10 h-10 rounded-full object-cover border border-blush-200"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-900 truncate">{u.full_name}</p>
                      <p className="text-[11px] text-gray-500 truncate">{u.programme}</p>
                      <p className="text-[10px] text-brand-700 font-medium truncate flex items-center gap-1">
                        <Award className="w-3 h-3" /> {u.university}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleSwitch(u.id)}
                    disabled={isCurrent || isSwitching}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition flex items-center space-x-1 flex-shrink-0 ${
                      isCurrent
                        ? 'bg-brand-600 text-white'
                        : 'border border-brand-600 text-brand-700 hover:bg-brand-50'
                    }`}
                  >
                    {isCurrent ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Active</span>
                      </>
                    ) : isSwitching ? (
                      <span>Loading...</span>
                    ) : (
                      <>
                        <span>Switch</span>
                        <ArrowRight className="w-3 h-3" />
                      </>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

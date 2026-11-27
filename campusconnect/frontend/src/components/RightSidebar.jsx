import React, { useState, useEffect } from 'react';
import { UserPlus, Check, Sparkles, TrendingUp } from 'lucide-react';
import { api } from '../services/api';

export default function RightSidebar({ onSelectUser, triggerUndoToast }) {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sentRequests, setSentRequests] = useState({});

  useEffect(() => {
    async function loadData() {
      try {
        const recsRes = await api.getRecommendations(5);
        setRecommendations(recsRes.recommendations || []);
      } catch (err) {
        console.error('Failed to load sidebar data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleConnect = async (targetUser) => {
    const uid = targetUser.id;
    try {
      setSentRequests(prev => ({ ...prev, [uid]: 'pending' }));
      await api.sendConnectionRequest(uid);
      if (triggerUndoToast) {
        triggerUndoToast(`Connection request sent to ${targetUser.full_name}. Click Undo to cancel.`);
      }
    } catch (err) {
      alert(err.message || 'Failed to send request.');
      setSentRequests(prev => ({ ...prev, [uid]: false }));
    }
  };

  return (
    <aside className="w-full space-y-3">
      {/* People You May Know */}
      <div className="linkedin-card p-3.5">
        <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-blush-100">
          <div className="flex items-center space-x-1.5">
            <Sparkles className="w-4 h-4 text-brand-600" />
            <h3 className="font-bold text-xs text-gray-900 uppercase tracking-wider">
              People You May Know
            </h3>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 py-2 animate-pulse">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex items-center space-x-2.5">
                <div className="w-10 h-10 bg-blush-100 rounded-full" />
                <div className="flex-1 space-y-1">
                  <div className="h-3 bg-blush-100 rounded w-3/4" />
                  <div className="h-2 bg-blush-50 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : recommendations.length === 0 ? (
          <p className="text-xs text-gray-400 italic py-2 text-center">You are connected with everyone in the network!</p>
        ) : (
          <div className="space-y-3">
            {recommendations.slice(0, 4).map((rec) => {
              const u = rec.user;
              const isSent = sentRequests[u.id] === 'pending';

              return (
                <div key={u.id} className="flex items-start justify-between space-x-2 pt-1 border-t border-blush-50 first:border-0 first:pt-0">
                  <button
                    onClick={() => onSelectUser(u.id)}
                    className="focus:outline-none flex-shrink-0"
                  >
                    <img
                      src={u.profile_picture}
                      alt={u.full_name}
                      className="w-10 h-10 rounded-full object-cover border border-blush-200 hover:opacity-90 transition"
                    />
                  </button>

                  <div className="flex-1 min-w-0">
                    <button
                      onClick={() => onSelectUser(u.id)}
                      className="text-xs font-bold text-gray-900 hover:underline hover:text-brand-600 block truncate text-left"
                    >
                      {u.full_name}
                    </button>
                    <p className="text-[11px] text-gray-500 truncate">{u.programme}</p>

                    {/* Recommendation Reason Pill */}
                    <p className="text-[10px] text-brand-700 bg-brand-50 rounded px-1.5 py-0.5 mt-1 inline-block font-medium truncate max-w-full">
                      {rec.reason}
                    </p>

                    {/* Action button */}
                    <div className="flex items-center space-x-2 mt-1.5">
                      <button
                        onClick={() => handleConnect(u)}
                        disabled={isSent}
                        className={`text-xs px-3 py-1 rounded-full font-semibold flex items-center space-x-1 transition ${
                          isSent
                            ? 'bg-blush-50 text-gray-500 cursor-not-allowed'
                            : 'border border-brand-600 text-brand-700 hover:bg-brand-50'
                        }`}
                      >
                        {isSent ? (
                          <>
                            <Check className="w-3 h-3 text-brand-600" />
                            <span>Pending</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3 h-3" />
                            <span>Connect</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Campus Tech Communities & Topics */}
      <div className="linkedin-card p-3.5">
        <div className="flex items-center space-x-1.5 pb-2 mb-2 border-b border-blush-100">
          <TrendingUp className="w-4 h-4 text-brand-600" />
          <h3 className="font-bold text-xs text-gray-900 uppercase tracking-wider">
            Campus Tech Topics
          </h3>
        </div>

        <ul className="space-y-2 text-xs">
          {[
            { tag: 'AI & Robotics', desc: 'Neural networks and autonomous systems' },
            { tag: 'WebDev', desc: 'Modern full-stack apps and UI design' },
            { tag: 'DistributedSystems', desc: 'Scalable backends and cloud architecture' },
            { tag: 'CompetitiveProgramming', desc: 'Problem solving and coding contests' }
          ].map((item, idx) => (
            <li key={idx} className="group cursor-pointer">
              <span className="font-semibold text-gray-800 group-hover:text-brand-600 group-hover:underline block">
                #{item.tag}
              </span>
              <span className="text-[11px] text-gray-400 block">{item.desc}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

import React, { useState, useEffect } from 'react';
import { Search, UserPlus, UserCheck, Award } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function SearchPage({
  initialQuery = '',
  onSelectUser,
  triggerUndoToast
}) {
  const { user } = useAuth();
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [sentRequests, setSentRequests] = useState({});

  const performSearch = async (searchTerm) => {
    if (!searchTerm.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const res = await api.searchStudents(searchTerm.trim());
      setResults(res.results || []);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      performSearch(initialQuery);
    }
  }, [initialQuery]);

  const handleSubmit = (e) => {
    e.preventDefault();
    performSearch(query);
  };

  const handleConnect = async (targetUser) => {
    try {
      setSentRequests(prev => ({ ...prev, [targetUser.id]: true }));
      await api.sendConnectionRequest(targetUser.id);
      if (triggerUndoToast) {
        triggerUndoToast(`Connection request sent to ${targetUser.full_name}. Click Undo to cancel.`);
      }
    } catch (err) {
      alert(err.message || 'Failed to send request.');
      setSentRequests(prev => ({ ...prev, [targetUser.id]: false }));
    }
  };

  const filteredResults = results.filter(r => {
    if (activeFilter === '1st') return r.connection_status === 'connected';
    if (activeFilter === '2nd') return r.connection_degree === 2;
    if (activeFilter === 'unconnected') return r.connection_status === 'none' && r.id !== user?.id;
    return true;
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 space-y-4">
      {/* Search Header Form */}
      <div className="linkedin-card p-5 space-y-3">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-blush-500 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search students by name, skills, or username..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-blush-50 border border-blush-200 rounded-xl text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-600 transition"
              autoFocus
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl shadow transition"
          >
            Search
          </button>
        </form>

        {/* Filter Tabs */}
        <div className="flex items-center justify-between pt-2 border-t border-blush-100 flex-wrap gap-2 text-xs">
          <div className="flex items-center space-x-1">
            {[
              { id: 'all', label: 'All Results' },
              { id: '1st', label: '1st Degree' },
              { id: '2nd', label: '2nd Degree' },
              { id: 'unconnected', label: 'Not Connected' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setActiveFilter(f.id)}
                className={`px-3 py-1 rounded-full font-medium transition ${
                  activeFilter === f.id
                    ? 'bg-brand-600 text-white'
                    : 'bg-blush-50 text-gray-700 hover:bg-blush-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results List */}
      <div className="space-y-3">
        {loading ? (
          <div className="linkedin-card p-8 text-center text-xs text-gray-400 animate-pulse">
            Searching students...
          </div>
        ) : filteredResults.length === 0 ? (
          <div className="linkedin-card p-8 text-center text-gray-500 space-y-2">
            <p className="text-sm font-semibold">No students matched "{query}"</p>
            <p className="text-xs">Try searching by partial name e.g. "rah", "pri", or "arjun".</p>
          </div>
        ) : (
          filteredResults.map((student) => {
            const isSelf = student.id === user?.id;
            const isConnected = student.connection_status === 'connected';
            const isSent = sentRequests[student.id] || student.connection_status === 'pending_sent';

            return (
              <div
                key={student.id}
                className="linkedin-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-brand-300 transition"
              >
                <div className="flex items-start space-x-3.5">
                  <button onClick={() => onSelectUser(student.id)} className="flex-shrink-0">
                    <img
                      src={student.profile_picture}
                      alt={student.full_name}
                      className="w-14 h-14 rounded-full object-cover border border-blush-200 hover:opacity-90 transition"
                    />
                  </button>

                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => onSelectUser(student.id)}
                        className="text-sm font-bold text-gray-900 hover:underline hover:text-brand-600 text-left"
                      >
                        {student.full_name}
                      </button>
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${
                        isSelf
                          ? 'bg-blush-100 text-blush-700 border-blush-200'
                          : isConnected
                          ? 'bg-brand-50 text-brand-700 border-brand-200'
                          : 'bg-blush-50 text-gray-600 border-blush-200'
                      }`}>
                        {isSelf ? 'You' : student.connection_degree > 0 ? `${student.connection_degree}° Degree` : 'Out of Network'}
                      </span>
                    </div>

                    <p className="text-xs text-gray-600">{student.programme}</p>
                    <p className="text-[11px] text-gray-400 flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-brand-600" />
                      {student.university} • {student.academic_year}
                    </p>

                    {student.mutual_count > 0 && !isSelf && (
                      <p className="text-[10px] text-brand-700 font-semibold pt-0.5">
                        {student.mutual_count} mutual connection{student.mutual_count > 1 ? 's' : ''}
                      </p>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2 self-end sm:self-center">
                  {!isSelf && (
                    isConnected ? (
                      <span className="px-3.5 py-1.5 text-xs font-semibold text-gray-600 bg-blush-50 rounded-full flex items-center space-x-1 border border-blush-200">
                        <UserCheck className="w-3.5 h-3.5 text-brand-600" />
                        <span>Connected</span>
                      </span>
                    ) : isSent ? (
                      <span className="px-3.5 py-1.5 text-xs font-semibold text-gray-500 bg-blush-50 rounded-full border border-blush-200">
                        Pending
                      </span>
                    ) : (
                      <button
                        onClick={() => handleConnect(student)}
                        className="px-4 py-1.5 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-full shadow transition flex items-center space-x-1"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Connect</span>
                      </button>
                    )
                  )}

                  <button
                    onClick={() => onSelectUser(student.id)}
                    className="px-3.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-blush-50 border border-blush-200 rounded-full transition"
                  >
                    Profile
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

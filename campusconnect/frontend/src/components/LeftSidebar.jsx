import React from 'react';
import { Users, Bookmark, BookOpen, Award } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LeftSidebar({ onSelectUser, setCurrentTab }) {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <aside className="w-full space-y-2.5">
      {/* User Mini Profile Card */}
      <div className="linkedin-card overflow-hidden">
        {/* Cover Gradient Banner */}
        <div className="h-16 bg-gradient-to-r from-blush-300 via-blush-200 to-brand-500 relative" />

        {/* Avatar & Basic Info */}
        <div className="px-4 pb-4 pt-0 -mt-10 text-center border-b border-blush-100">
          <button
            onClick={() => onSelectUser(user.id)}
            className="inline-block relative group focus:outline-none"
          >
            <img
              src={user.profile_picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`}
              alt={user.full_name}
              className="w-20 h-20 rounded-full border-4 border-white shadow-md mx-auto object-cover group-hover:opacity-90 transition"
            />
          </button>

          <h2
            className="text-base font-bold text-gray-900 mt-2 hover:underline cursor-pointer"
            onClick={() => onSelectUser(user.id)}
          >
            {user.full_name}
          </h2>
          <p className="text-xs text-gray-600 line-clamp-1 mt-0.5">{user.programme}</p>
          <p className="text-[11px] text-brand-700 font-medium flex items-center justify-center gap-1 mt-1">
            <Award className="w-3.5 h-3.5" />
            {user.university} • {user.academic_year}
          </p>
        </div>

        {/* Network & Activity Stats */}
        <div className="py-2.5 divide-y divide-blush-50 text-xs">
          <button
            onClick={() => setCurrentTab('network')}
            className="w-full px-4 py-2 flex items-center justify-between hover:bg-blush-50 transition text-left"
          >
            <div>
              <span className="text-gray-500 block">Connections</span>
              <span className="font-semibold text-gray-900">Grow your student network</span>
            </div>
            <span className="text-brand-700 font-bold text-sm bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
              {user.connections_count ?? 0}
            </span>
          </button>
        </div>
      </div>

      {/* Quick Navigation Card */}
      <div className="linkedin-card p-3 text-xs space-y-1.5 text-gray-600">
        <p className="font-semibold text-gray-900 px-1 text-[11px] uppercase tracking-wider">Quick Access</p>
        <button
          onClick={() => setCurrentTab('communities')}
          className="w-full flex items-center space-x-2.5 px-2 py-1.5 rounded hover:bg-blush-50 transition text-left"
        >
          <BookOpen className="w-4 h-4 text-brand-600" />
          <span className="font-medium text-gray-800">Student Tech Groups</span>
        </button>
        <button
          onClick={() => setCurrentTab('network')}
          className="w-full flex items-center space-x-2.5 px-2 py-1.5 rounded hover:bg-blush-50 transition text-left"
        >
          <Users className="w-4 h-4 text-brand-600" />
          <span className="font-medium text-gray-800">Pending Requests</span>
        </button>
        <button
          onClick={() => onSelectUser(user.id)}
          className="w-full flex items-center space-x-2.5 px-2 py-1.5 rounded hover:bg-blush-50 transition text-left"
        >
          <Bookmark className="w-4 h-4 text-brand-600" />
          <span className="font-medium text-gray-800">My Projects & Skills</span>
        </button>
      </div>
    </aside>
  );
}

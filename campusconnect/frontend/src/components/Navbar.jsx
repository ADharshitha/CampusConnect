import React, { useState, useEffect, useRef } from 'react';
import {
  Home,
  Users,
  Bell,
  Search,
  Layers,
  LogOut,
  User,
  ChevronDown
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function Navbar({
  currentTab,
  setCurrentTab,
  onSelectUser,
  onOpenDemoSwitcher,
  unreadNotifsCount = 0,
  pendingRequestsCount = 0
}) {
  const { user, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const searchRef = useRef(null);
  const profileMenuRef = useRef(null);

  // Debounced Search Suggestions
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await api.getSearchSuggestions(searchQuery);
        setSuggestions(res.suggestions || []);
      } catch (err) {
        console.error('Auto-suggest error:', err);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Click outside to close dropdowns
  useEffect(() => {
    function handleClickOutside(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setShowDropdown(false);
    setCurrentTab('search', { query: searchQuery.trim() });
  };

  const handleSuggestionClick = (sugg) => {
    setShowDropdown(false);
    setSearchQuery('');
    if (sugg.user_ids && sugg.user_ids.length === 1) {
      onSelectUser(sugg.user_ids[0]);
    } else {
      setCurrentTab('search', { query: sugg.suggestion });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-blush-200 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-14">
        {/* Left: Logo & Search */}
        <div className="flex items-center space-x-3 flex-1 max-w-md">
          {/* Brand Logo */}
          <button
            onClick={() => setCurrentTab('home')}
            className="flex items-center space-x-2 text-left focus:outline-none group"
          >
            <div className="w-9 h-9 bg-brand-600 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-sm group-hover:bg-brand-700 transition">
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <circle cx="5" cy="12" r="3" />
                <circle cx="19" cy="5" r="3" />
                <circle cx="19" cy="19" r="3" />
                <path d="M7.5 10.5l9-4.5M7.5 13.5l9 4.5" stroke="currentColor" strokeWidth="2.5" fill="none" />
              </svg>
            </div>
            <div className="hidden sm:block">
              <span className="text-lg font-bold text-gray-900 leading-tight tracking-tight block">
                Campus<span className="text-brand-600">Connect</span>
              </span>
              <span className="text-[10px] text-blush-600 block -mt-1 font-medium">Connect. Collaborate. Create.</span>
            </div>
          </button>

          {/* Search Bar */}
          <div ref={searchRef} className="relative flex-1">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-blush-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search students, skills, or @username..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
                className="w-full bg-blush-50 border border-blush-200 text-sm text-gray-800 placeholder-gray-500 pl-9 pr-4 py-1.5 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600 transition"
              />
            </form>

            {/* Live Suggestions Dropdown */}
            {showDropdown && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 bg-white border border-blush-200 rounded-lg shadow-xl overflow-hidden z-50">
                <div className="px-3 py-1.5 bg-blush-50 border-b border-blush-100 flex items-center justify-between text-[11px] text-gray-500 font-semibold uppercase tracking-wider">
                  <span>Suggested Matches</span>
                  <span className="text-brand-700">Quick Search</span>
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-blush-50">
                  {suggestions.map((sugg, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSuggestionClick(sugg)}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-blush-50 flex items-center justify-between text-sm transition"
                    >
                      <div className="flex items-center space-x-2">
                        <Search className="w-3.5 h-3.5 text-brand-500" />
                        <span className="font-medium text-gray-800 capitalize">{sugg.suggestion}</span>
                      </div>
                      <span className="text-xs text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
                        {sugg.user_ids ? `${sugg.user_ids.length} student${sugg.user_ids.length > 1 ? 's' : ''}` : 'match'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Navigation Items */}
        <nav className="flex items-center space-x-1 sm:space-x-3 ml-2">
          {/* Home */}
          <button
            onClick={() => setCurrentTab('home')}
            className={`flex flex-col items-center justify-center px-2 sm:px-3 py-1 text-xs font-medium rounded transition relative ${
              currentTab === 'home' ? 'text-brand-700 border-b-2 border-brand-600' : 'text-gray-500 hover:text-brand-700'
            }`}
          >
            <Home className="w-5 h-5 mb-0.5" />
            <span className="hidden md:inline">Home</span>
          </button>

          {/* My Network */}
          <button
            onClick={() => setCurrentTab('network')}
            className={`flex flex-col items-center justify-center px-2 sm:px-3 py-1 text-xs font-medium rounded transition relative ${
              currentTab === 'network' ? 'text-brand-700 border-b-2 border-brand-600' : 'text-gray-500 hover:text-brand-700'
            }`}
          >
            <div className="relative">
              <Users className="w-5 h-5 mb-0.5" />
              {pendingRequestsCount > 0 && (
                <span className="absolute -top-1 -right-2 bg-blush-600 text-white text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center">
                  {pendingRequestsCount}
                </span>
              )}
            </div>
            <span className="hidden md:inline">My Network</span>
          </button>

          {/* Communities */}
          <button
            onClick={() => setCurrentTab('communities')}
            className={`flex flex-col items-center justify-center px-2 sm:px-3 py-1 text-xs font-medium rounded transition relative ${
              currentTab === 'communities' ? 'text-brand-700 border-b-2 border-brand-600' : 'text-gray-500 hover:text-brand-700'
            }`}
          >
            <Layers className="w-5 h-5 mb-0.5" />
            <span className="hidden md:inline">Communities</span>
          </button>

          {/* Notifications */}
          <button
            onClick={() => setCurrentTab('notifications')}
            className={`flex flex-col items-center justify-center px-2 sm:px-3 py-1 text-xs font-medium rounded transition relative ${
              currentTab === 'notifications' ? 'text-brand-700 border-b-2 border-brand-600' : 'text-gray-500 hover:text-brand-700'
            }`}
          >
            <div className="relative">
              <Bell className="w-5 h-5 mb-0.5" />
              {unreadNotifsCount > 0 && (
                <span className="absolute -top-1 -right-2 bg-blush-600 text-white text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center">
                  {unreadNotifsCount}
                </span>
              )}
            </div>
            <span className="hidden md:inline">Notifications</span>
          </button>

          <div className="h-6 w-px bg-blush-200 mx-1 hidden sm:block" />

          {/* Profile Dropdown */}
          <div ref={profileMenuRef} className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center space-x-1.5 focus:outline-none p-1 rounded hover:bg-blush-50 transition"
            >
              <img
                src={user?.profile_picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username}`}
                alt={user?.full_name}
                className="w-7 h-7 rounded-full border border-blush-300 object-cover"
              />
              <span className="text-xs font-medium text-gray-700 hidden lg:inline max-w-[80px] truncate">
                Me
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
            </button>

            {/* Profile Dropdown Menu */}
            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-white border border-blush-200 rounded-xl shadow-2xl py-2 z-50">
                <div className="px-4 py-3 border-b border-blush-100 flex items-center space-x-3">
                  <img
                    src={user?.profile_picture}
                    alt={user?.full_name}
                    className="w-12 h-12 rounded-full border border-blush-200 object-cover"
                  />
                  <div className="overflow-hidden">
                    <p className="text-sm font-bold text-gray-900 truncate">{user?.full_name}</p>
                    <p className="text-xs text-gray-500 truncate">{user?.programme}</p>
                    <p className="text-[11px] text-brand-700 font-medium truncate">{user?.university}</p>
                  </div>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      onSelectUser(user.id);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-blush-50 flex items-center space-x-2"
                  >
                    <User className="w-4 h-4 text-brand-600" />
                    <span>View Profile</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      onOpenDemoSwitcher();
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-brand-700 hover:bg-brand-50 flex items-center space-x-2 font-medium"
                  >
                    <Users className="w-4 h-4 text-brand-600" />
                    <span>Switch Student Account</span>
                  </button>
                </div>

                <div className="border-t border-blush-100 pt-1">
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      logout();
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-blush-700 hover:bg-blush-50 flex items-center space-x-2"
                  >
                    <LogOut className="w-4 h-4 text-blush-600" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}

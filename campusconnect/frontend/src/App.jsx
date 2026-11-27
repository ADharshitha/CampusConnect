import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import NetworkPage from './pages/NetworkPage';
import ProfilePage from './pages/ProfilePage';
import SearchPage from './pages/SearchPage';
import NotificationsPage from './pages/NotificationsPage';
import CommunitiesPage from './pages/CommunitiesPage';
import LoginPage from './pages/LoginPage';
import DemoUserSwitcherModal from './components/DemoUserSwitcherModal';
import UndoToast from './components/UndoToast';
import { api } from './services/api';

function MainApp() {
  const { user, loading, refreshUser } = useAuth();
  const [currentTab, setCurrentTab] = useState('home');
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [showDemoSwitcher, setShowDemoSwitcher] = useState(false);
  const [undoToastMessage, setUndoToastMessage] = useState('');

  // Badges
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [pendingRequests, setPendingRequests] = useState(0);

  // Poll badges periodically
  useEffect(() => {
    if (!user) return;

    async function checkBadges() {
      try {
        const [notifRes, pendRes] = await Promise.all([
          api.getNotifications(),
          api.getPendingRequests()
        ]);
        setUnreadNotifs(notifRes.unread_count || 0);
        setPendingRequests(pendRes.received_count || 0);
      } catch (err) {
        // Silently handle
      }
    }

    checkBadges();
    const interval = setInterval(checkBadges, 10000);
    return () => clearInterval(interval);
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fff5f7] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-gray-600">Loading CampusConnect...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const handleTabChange = (tab, extra = {}) => {
    setCurrentTab(tab);
    if (tab === 'search' && extra.query) {
      setSearchQuery(extra.query);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectUser = (userId) => {
    setSelectedUserId(userId);
    setCurrentTab('profile');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const triggerUndoToast = (msg) => {
    setUndoToastMessage(msg);
  };

  const handleUndoCompleted = async () => {
    await refreshUser();
  };

  return (
    <div className="min-h-screen bg-[#fff5f7] flex flex-col justify-between text-gray-900">
      {/* Top Fixed Navbar */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={handleTabChange}
        onSelectUser={handleSelectUser}
        onOpenDemoSwitcher={() => setShowDemoSwitcher(true)}
        unreadNotifsCount={unreadNotifs}
        pendingRequestsCount={pendingRequests}
      />

      {/* Main Content Area */}
      <main className="flex-1 pb-12">
        {currentTab === 'home' && (
          <HomePage
            onSelectUser={handleSelectUser}
            setCurrentTab={handleTabChange}
            triggerUndoToast={triggerUndoToast}
          />
        )}

        {currentTab === 'network' && (
          <NetworkPage
            onSelectUser={handleSelectUser}
            triggerUndoToast={triggerUndoToast}
          />
        )}

        {currentTab === 'profile' && (
          <ProfilePage
            userId={selectedUserId || user.id}
            onSelectUser={handleSelectUser}
            triggerUndoToast={triggerUndoToast}
          />
        )}

        {currentTab === 'search' && (
          <SearchPage
            initialQuery={searchQuery}
            onSelectUser={handleSelectUser}
            triggerUndoToast={triggerUndoToast}
          />
        )}

        {currentTab === 'notifications' && (
          <NotificationsPage
            onSelectUser={handleSelectUser}
          />
        )}

        {currentTab === 'communities' && (
          <CommunitiesPage
            setCurrentTab={handleTabChange}
          />
        )}
      </main>

      {/* Demo Student Switcher Modal */}
      <DemoUserSwitcherModal
        isOpen={showDemoSwitcher}
        onClose={() => setShowDemoSwitcher(false)}
      />

      {/* Floating Undo Toast */}
      {undoToastMessage && (
        <UndoToast
          message={undoToastMessage}
          onUndoCompleted={handleUndoCompleted}
          onClose={() => setUndoToastMessage('')}
        />
      )}

      {/* Simple Footer */}
      <footer className="py-4 bg-white/90 border-t border-blush-200 text-center text-xs text-gray-500">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>CampusConnect © 2026 • Professional Networking for University Students</span>
          <span className="text-brand-700 font-medium">Connect. Collaborate. Create.</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

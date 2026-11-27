import React, { useState, useEffect } from 'react';
import { Bell, Check, UserPlus, Heart, MessageSquare, Clock, CheckCheck } from 'lucide-react';
import { api } from '../services/api';

export default function NotificationsPage({ onSelectUser }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.getNotifications();
      setNotifications(res.notifications || []);
      setUnreadCount(res.unread_count || 0);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkAsRead = async (notif) => {
    if (notif.is_read) return;
    try {
      await api.markNotificationRead(notif.id);
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all read:', err);
    }
  };

  const getNotifIcon = (type) => {
    switch (type) {
      case 'connection_request':
        return <UserPlus className="w-5 h-5 text-brand-600" />;
      case 'connection_accepted':
        return <Check className="w-5 h-5 text-brand-600" />;
      case 'like':
        return <Heart className="w-5 h-5 text-blush-500 fill-current" />;
      case 'comment':
        return <MessageSquare className="w-5 h-5 text-blush-600" />;
      default:
        return <Bell className="w-5 h-5 text-gray-500" />;
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-5 space-y-4">
      {/* Header */}
      <div className="linkedin-card p-4 flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <Bell className="w-5 h-5 text-brand-600" />
          <h1 className="text-base font-bold text-gray-900">
            Notifications {unreadCount > 0 && `(${unreadCount} unread)`}
          </h1>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="text-xs text-brand-700 hover:text-brand-800 font-semibold flex items-center space-x-1"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark all as read</span>
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div className="linkedin-card divide-y divide-blush-100 overflow-hidden">
        {loading ? (
          <p className="text-xs text-gray-400 p-8 text-center animate-pulse">Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center text-gray-500 space-y-2">
            <Bell className="w-8 h-8 text-blush-300 mx-auto" />
            <p className="text-sm font-semibold">No notifications right now.</p>
            <p className="text-xs">When students connect with you or interact with your posts, updates will arrive here.</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                handleMarkAsRead(n);
                if (n.sender?.id) {
                  onSelectUser(n.sender.id);
                }
              }}
              className={`p-4 flex items-start space-x-3.5 hover:bg-blush-50/70 transition cursor-pointer ${
                !n.is_read ? 'bg-blush-50' : ''
              }`}
            >
              <div className="flex-shrink-0 mt-0.5">
                {n.sender?.profile_picture ? (
                  <div className="relative">
                    <img
                      src={n.sender.profile_picture}
                      alt={n.sender.name || 'Student'}
                      className="w-11 h-11 rounded-full object-cover border border-blush-200"
                    />
                    <div className="absolute -bottom-1 -right-1 bg-white p-0.5 rounded-full shadow-xs">
                      {getNotifIcon(n.type)}
                    </div>
                  </div>
                ) : (
                  <div className="w-11 h-11 rounded-full bg-blush-100 flex items-center justify-center">
                    {getNotifIcon(n.type)}
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className={`text-xs ${!n.is_read ? 'font-bold text-gray-900' : 'text-gray-700'}`}>
                  {n.message}
                </p>
                <span className="text-[10px] text-gray-400 flex items-center gap-1 mt-1">
                  <Clock className="w-3 h-3" />
                  {n.created_at ? new Date(n.created_at).toLocaleString() : 'Recently'}
                </span>
              </div>

              {!n.is_read && (
                <div className="w-2.5 h-2.5 bg-brand-600 rounded-full flex-shrink-0 mt-2" />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

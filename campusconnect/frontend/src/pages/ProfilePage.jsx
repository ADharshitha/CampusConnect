import React, { useState, useEffect, useRef } from 'react';
import {
  Award,
  Edit3,
  UserPlus,
  UserCheck,
  ExternalLink,
  Camera
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import FeedPostCard from '../components/FeedPostCard';
import EditProfileModal from '../components/EditProfileModal';

export default function ProfilePage({
  userId,
  onSelectUser,
  triggerUndoToast
}) {
  const { user: currentUser, refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('none');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef(null);

  const isSelf = currentUser && profile && currentUser.id === profile.id;

  const loadProfile = async () => {
    setLoading(true);
    try {
      const [uRes, pRes] = await Promise.all([
        api.getUserProfile(userId),
        api.getUserPosts(userId)
      ]);
      setProfile(uRes.user);
      setConnectionStatus(uRes.user.connection_status || 'none');
      setPosts(pRes.posts || []);
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      loadProfile();
    }
  }, [userId]);

  const handleQuickAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    setUploadingAvatar(true);
    try {
      const uploadRes = await api.uploadImage(file);
      const updateRes = await api.updateProfile({
        full_name: profile.full_name,
        university: profile.university,
        programme: profile.programme,
        academic_year: profile.academic_year,
        bio: profile.bio || '',
        profile_picture: uploadRes.url,
        skills: profile.skills || [],
        projects: profile.projects || []
      });
      setProfile(updateRes.user);
      await refreshUser();
      const postsRes = await api.getUserPosts(userId);
      setPosts(postsRes.posts || []);
    } catch (err) {
      alert(err.message || 'Failed to update profile photo.');
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) {
        avatarInputRef.current.value = '';
      }
    }
  };

  const handleConnect = async () => {
    try {
      await api.sendConnectionRequest(profile.id);
      setConnectionStatus('pending_sent');
      if (triggerUndoToast) {
        triggerUndoToast(`Sent request to ${profile.full_name}. Click Undo to cancel.`);
      }
    } catch (err) {
      alert(err.message || 'Failed to send request.');
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm(`Remove connection with ${profile.full_name}?`)) return;
    try {
      await api.removeConnection(profile.id);
      setConnectionStatus('none');
      await loadProfile();
      if (triggerUndoToast) {
        triggerUndoToast(`Removed connection with ${profile.full_name}. Click Undo to restore.`);
      }
    } catch (err) {
      alert(err.message || 'Failed to remove connection.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="linkedin-card p-8 animate-pulse space-y-4">
          <div className="w-24 h-24 bg-blush-100 rounded-full" />
          <div className="h-4 bg-blush-100 rounded w-1/3" />
          <div className="h-3 bg-blush-50 rounded w-1/2" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 text-center text-gray-500">
        Student profile not found.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 space-y-4">
      {/* Profile Header Card */}
      <div className="linkedin-card overflow-hidden">
        {/* Cover Photo */}
        <div className="h-36 sm:h-44 bg-gradient-to-r from-blush-400 via-blush-300 to-brand-600 relative">
          {/* Degree Badge Pill */}
          {!isSelf && (
            <div className="absolute top-4 right-4 bg-black/35 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-full border border-white/25">
              {profile.connection_degree === 1
                ? '1st Degree Connection'
                : profile.connection_degree === 2
                ? '2nd Degree (Mutual Friend)'
                : profile.connection_degree === 3
                ? '3rd Degree'
                : 'Out of Network'}
            </div>
          )}
        </div>

        {/* Avatar & Main Credentials */}
        <div className="px-6 pb-6 pt-0 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between -mt-16 sm:-mt-20 mb-4 gap-4">
            <div className="relative inline-block w-fit">
              <img
                src={profile.profile_picture}
                alt={profile.full_name}
                className="w-28 h-28 sm:w-36 sm:h-36 rounded-full border-4 border-white shadow-xl object-cover bg-white"
              />
              {isSelf && (
                <>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/gif,image/webp"
                    onChange={handleQuickAvatarUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={uploadingAvatar}
                    title="Upload profile photo"
                    className="absolute bottom-1 right-1 w-9 h-9 bg-brand-600 hover:bg-brand-700 text-white rounded-full border-2 border-white shadow-md flex items-center justify-center transition disabled:opacity-60"
                  >
                    <Camera className={`w-4 h-4 ${uploadingAvatar ? 'animate-pulse' : ''}`} />
                  </button>
                </>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center space-x-2.5 flex-wrap">
              {isSelf ? (
                <button
                  onClick={() => setShowEditModal(true)}
                  className="px-4 py-2 border border-brand-600 text-brand-700 hover:bg-brand-50 font-bold text-xs rounded-full transition flex items-center space-x-1.5 shadow-2xs"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
              ) : (
                <>
                  {connectionStatus === 'connected' ? (
                    <button
                      onClick={handleDisconnect}
                      className="px-4 py-2 bg-blush-50 hover:bg-blush-100 hover:text-blush-700 text-gray-700 font-bold text-xs rounded-full border border-blush-200 transition flex items-center space-x-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-brand-600" />
                      <span>Connected</span>
                    </button>
                  ) : connectionStatus === 'pending_sent' ? (
                    <span className="px-4 py-2 bg-blush-50 text-gray-500 font-bold text-xs rounded-full border border-blush-200">
                      Pending Approval
                    </span>
                  ) : (
                    <button
                      onClick={handleConnect}
                      className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-full shadow transition flex items-center space-x-1.5"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Connect</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Name & Academic Credentials */}
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-gray-900">{profile.full_name}</h1>
            <p className="text-sm text-gray-700 font-medium">{profile.programme}</p>
            <p className="text-xs text-brand-700 font-semibold flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              {profile.university} • {profile.academic_year}
            </p>
          </div>

          {/* Social Counts & Mutuals */}
          <div className="pt-3 flex items-center space-x-4 text-xs font-semibold text-gray-600">
            <span className="text-brand-700 font-bold">
              {profile.connections_count} connection{profile.connections_count !== 1 ? 's' : ''}
            </span>
            <span>•</span>
            <span>{posts.length} post{posts.length !== 1 ? 's' : ''}</span>

            {!isSelf && profile.mutual_count > 0 && (
              <>
                <span>•</span>
                <span className="text-blush-700 bg-blush-50 px-2 py-0.5 rounded border border-blush-200">
                  {profile.mutual_count} mutual connection{profile.mutual_count > 1 ? 's' : ''}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* About Section */}
      <div className="linkedin-card p-6 space-y-2">
        <h2 className="text-base font-bold text-gray-900">About</h2>
        <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-line">
          {profile.bio || "No biography provided yet."}
        </p>
      </div>

      {/* Skills Section */}
      <div className="linkedin-card p-6 space-y-3">
        <h2 className="text-base font-bold text-gray-900">Technical Skills</h2>
        {profile.skills && profile.skills.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {profile.skills.map((skill, i) => (
              <span
                key={i}
                className="px-3 py-1.5 bg-blush-50 hover:bg-brand-50 text-gray-800 hover:text-brand-700 font-semibold text-xs rounded-lg transition border border-blush-200"
              >
                {skill}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-400 italic">No skills listed yet.</p>
        )}
      </div>

      {/* Projects Section */}
      <div className="linkedin-card p-6 space-y-3">
        <h2 className="text-base font-bold text-gray-900">Featured Projects</h2>
        {profile.projects && profile.projects.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {profile.projects.map((proj, i) => (
              <div key={i} className="p-4 bg-blush-50/50 border border-blush-200 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-xs text-gray-900">{proj.title}</h3>
                  {proj.link && (
                    <a
                      href={proj.link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-brand-700 hover:text-brand-800 text-[11px] flex items-center gap-1 font-semibold"
                    >
                      <span>Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">{proj.description}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-400 italic">No projects added yet.</p>
        )}
      </div>

      {/* Posts Published by User */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-gray-900 px-1">Activity & Posts</h2>
        {posts.length === 0 ? (
          <div className="linkedin-card p-6 text-center text-xs text-gray-400 italic">
            No posts published yet.
          </div>
        ) : (
          posts.map((post) => (
            <FeedPostCard
              key={post.id}
              post={post}
              onPostDeleted={(pid) => setPosts(posts.filter(p => p.id !== pid))}
              onSelectUser={onSelectUser}
              triggerUndoToast={triggerUndoToast}
            />
          ))
        )}
      </div>

      {/* Edit Profile Modal */}
      {showEditModal && (
        <EditProfileModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          onProfileUpdated={(updated) => setProfile(updated)}
        />
      )}
    </div>
  );
}

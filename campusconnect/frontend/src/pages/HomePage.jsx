import React, { useState, useEffect } from 'react';
import LeftSidebar from '../components/LeftSidebar';
import RightSidebar from '../components/RightSidebar';
import CreatePostBox from '../components/CreatePostBox';
import FeedPostCard from '../components/FeedPostCard';
import { api } from '../services/api';
import { RefreshCw, ListOrdered } from 'lucide-react';

export default function HomePage({
  onSelectUser,
  setCurrentTab,
  triggerUndoToast
}) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState('All');

  const loadFeed = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await api.getHomeFeed(50);
      setPosts(res.posts || []);
    } catch (err) {
      console.error('Failed to load feed:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadFeed();
  }, []);

  const handlePostCreated = (newPost) => {
    setPosts([newPost, ...posts]);
  };

  const handlePostDeleted = (deletedPostId) => {
    setPosts(posts.filter(p => p.id !== deletedPostId));
  };

  const filteredPosts = selectedTopic === 'All'
    ? posts
    : posts.filter(p => (p.tags || []).some(t => t.toLowerCase().includes(selectedTopic.toLowerCase())));

  return (
    <div className="max-w-6xl mx-auto px-4 py-5">
      <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-12 gap-5">
        {/* Left Column (Mini Profile & Links) */}
        <div className="md:col-span-1 lg:col-span-3">
          <LeftSidebar onSelectUser={onSelectUser} setCurrentTab={setCurrentTab} />
        </div>

        {/* Center Column (Create Post & Feed) */}
        <div className="md:col-span-3 lg:col-span-6 space-y-3.5">
          {/* Post Creation Box */}
          <CreatePostBox
            onPostCreated={handlePostCreated}
            triggerUndoToast={triggerUndoToast}
          />

          {/* Feed Header & Filter */}
          <div className="linkedin-card p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center space-x-2">
              <span className="font-bold text-gray-800 flex items-center gap-1.5">
                <ListOrdered className="w-4 h-4 text-brand-600" />
                Connection Feed
              </span>
            </div>

            <div className="flex items-center space-x-2">
              {/* Topic Filter */}
              <select
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="bg-blush-50 border border-blush-200 text-gray-700 text-xs rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-brand-600"
              >
                <option value="All">All Topics</option>
                <option value="AI">#AI & ML</option>
                <option value="Algorithms">#Algorithms</option>
                <option value="WebDev">#WebDev</option>
                <option value="DevOps">#DevOps</option>
              </select>

              <button
                onClick={() => loadFeed(true)}
                disabled={refreshing}
                className="p-1.5 text-gray-500 hover:text-brand-600 hover:bg-blush-50 rounded-lg transition"
                title="Refresh Feed"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Feed Post List */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="linkedin-card p-4 animate-pulse space-y-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blush-100 rounded-full" />
                    <div className="space-y-1 flex-1">
                      <div className="h-3 bg-blush-100 rounded w-1/3" />
                      <div className="h-2 bg-blush-50 rounded w-1/4" />
                    </div>
                  </div>
                  <div className="h-16 bg-blush-50 rounded" />
                </div>
              ))}
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="linkedin-card p-8 text-center space-y-2">
              <p className="font-semibold text-gray-800 text-sm">No posts found for this filter.</p>
              <p className="text-xs text-gray-500">
                Be the first to share an insight or project update!
              </p>
            </div>
          ) : (
            <div>
              {filteredPosts.map((post) => (
                <FeedPostCard
                  key={post.id}
                  post={post}
                  onPostDeleted={handlePostDeleted}
                  onSelectUser={onSelectUser}
                  triggerUndoToast={triggerUndoToast}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right Column (People You May Know & Topics) */}
        <div className="hidden lg:block lg:col-span-3">
          <RightSidebar
            onSelectUser={onSelectUser}
            triggerUndoToast={triggerUndoToast}
          />
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import {
  ThumbsUp,
  MessageSquare,
  Share2,
  Trash2,
  Send,
  Clock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function FeedPostCard({
  post,
  onPostDeleted,
  onSelectUser,
  triggerUndoToast
}) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(post.liked_by_me || false);
  const [likesCount, setLikesCount] = useState(post.likes_count || 0);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [commentInput, setCommentInput] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isOwner = user && post.author && user.id === post.author.id;

  const handleToggleLike = async () => {
    const nextState = !liked;
    setLiked(nextState);
    setLikesCount(prev => nextState ? prev + 1 : Math.max(0, prev - 1));

    try {
      const res = await api.toggleLike(post.id);
      setLiked(res.liked);
      setLikesCount(res.likes_count);
    } catch (err) {
      setLiked(!nextState);
      setLikesCount(prev => !nextState ? prev + 1 : Math.max(0, prev - 1));
      console.error('Like toggle error:', err);
    }
  };

  const handleToggleComments = async () => {
    const next = !showComments;
    setShowComments(next);
    if (next && !commentsLoaded) {
      try {
        const res = await api.getComments(post.id);
        setComments(res.comments || []);
        setCommentsLoaded(true);
      } catch (err) {
        console.error('Fetch comments error:', err);
      }
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentInput.trim()) return;

    setSubmittingComment(true);
    try {
      const res = await api.addComment(post.id, commentInput.trim());
      setComments(res.comments || []);
      setCommentInput('');
    } catch (err) {
      console.error('Add comment error:', err);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this post? You can undo this action immediately.')) {
      return;
    }

    setDeleting(true);
    try {
      await api.deletePost(post.id);
      if (onPostDeleted) {
        onPostDeleted(post.id);
      }
      if (triggerUndoToast) {
        triggerUndoToast('Post deleted. Click Undo to restore it.');
      }
    } catch (err) {
      alert(err.message || 'Failed to delete post.');
      setDeleting(false);
    }
  };

  const author = post.author || {};

  return (
    <article className="linkedin-card mb-3.5 overflow-hidden">
      {/* Post Header */}
      <div className="p-4 pb-2 flex items-start justify-between">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => onSelectUser(author.id)}
            className="focus:outline-none group"
          >
            <img
              src={author.profile_picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${author.username}`}
              alt={author.full_name}
              className="w-12 h-12 rounded-full object-cover border border-blush-200 group-hover:opacity-90 transition"
            />
          </button>

          <div>
            <div className="flex items-center space-x-1.5 flex-wrap">
              <button
                onClick={() => onSelectUser(author.id)}
                className="font-bold text-sm text-gray-900 hover:underline hover:text-brand-600 transition"
              >
                {author.full_name}
              </button>

              {/* Degree Badge */}
              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${
                post.author_degree === 'You'
                  ? 'bg-blush-100 text-blush-700 border-blush-200'
                  : post.author_degree === '1st'
                  ? 'bg-brand-50 text-brand-700 border-brand-200'
                  : 'bg-blush-50 text-gray-600 border-blush-200'
              }`}>
                {post.author_degree}
              </span>
            </div>

            <p className="text-xs text-gray-500 line-clamp-1">{author.programme}</p>
            <div className="flex items-center space-x-2 text-[11px] text-gray-400 mt-0.5">
              <span>{author.university}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {post.created_at ? new Date(post.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recently'}
              </span>
            </div>
          </div>
        </div>

        {/* Delete option for post owner */}
        <div className="flex items-center space-x-1">
          {isOwner && (
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="text-gray-400 hover:text-blush-700 p-1.5 rounded hover:bg-blush-50 transition"
              title="Delete Post (Undo Available)"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Post Content */}
      <div className="px-4 py-2 text-sm text-gray-800 leading-relaxed whitespace-pre-line">
        {post.content}
      </div>

      {/* Tags */}
      {post.tags && post.tags.length > 0 && (
        <div className="px-4 pb-2 flex flex-wrap gap-1.5">
          {post.tags.map((tag, i) => (
            <span
              key={i}
              className="text-xs font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 px-2 py-0.5 rounded transition cursor-pointer"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Post Image */}
      {post.image_url && (
        <div className="mt-2 bg-blush-50 border-t border-b border-blush-100">
          <img
            src={post.image_url}
            alt="Post media"
            className="w-full max-h-96 object-cover"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        </div>
      )}

      {/* Social Counters */}
      <div className="px-4 py-2 text-xs text-gray-500 border-b border-blush-100 flex items-center justify-between">
        <div className="flex items-center space-x-1.5">
          <span className="w-4 h-4 bg-brand-600 rounded-full flex items-center justify-center text-white text-[9px]">
            👍
          </span>
          <span>{likesCount} {likesCount === 1 ? 'like' : 'likes'}</span>
        </div>
        <div>
          <button
            onClick={handleToggleComments}
            className="hover:underline hover:text-brand-600 transition"
          >
            {comments.length || post.comments_count || 0} comments
          </button>
        </div>
      </div>

      {/* Action Buttons: Like, Comment, Share */}
      <div className="px-2 py-1 flex items-center justify-between text-xs font-semibold text-gray-600">
        <button
          onClick={handleToggleLike}
          className={`flex-1 flex items-center justify-center space-x-2 py-2.5 rounded-lg hover:bg-blush-50 transition ${
            liked ? 'text-brand-700 font-bold bg-brand-50/70' : ''
          }`}
        >
          <ThumbsUp className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
          <span>{liked ? 'Liked' : 'Like'}</span>
        </button>

        <button
          onClick={handleToggleComments}
          className={`flex-1 flex items-center justify-center space-x-2 py-2.5 rounded-lg hover:bg-blush-50 transition ${
            showComments ? 'text-brand-700 bg-blush-50' : ''
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Comment</span>
        </button>

        <button
          onClick={() => {
            navigator.clipboard?.writeText(window.location.href);
            alert('Post link copied to clipboard!');
          }}
          className="flex-1 flex items-center justify-center space-x-2 py-2.5 rounded-lg hover:bg-blush-50 transition"
        >
          <Share2 className="w-4 h-4" />
          <span>Share</span>
        </button>
      </div>

      {/* Collapsible Comments Section */}
      {showComments && (
        <div className="p-4 bg-blush-50/60 border-t border-blush-100 space-y-3">
          {/* Add Comment Box */}
          <form onSubmit={handleAddComment} className="flex items-start space-x-2.5">
            <img
              src={user?.profile_picture}
              alt={user?.full_name}
              className="w-8 h-8 rounded-full object-cover border border-blush-200 mt-1"
            />
            <div className="flex-1 flex items-center bg-white border border-blush-200 rounded-full px-3 py-1.5 focus-within:ring-2 focus-within:ring-brand-600 transition">
              <input
                type="text"
                placeholder="Add a constructive comment..."
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                className="w-full text-xs text-gray-800 placeholder-gray-400 focus:outline-none bg-transparent"
              />
              <button
                type="submit"
                disabled={submittingComment || !commentInput.trim()}
                className="text-brand-600 disabled:opacity-40 hover:text-brand-700 p-1"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Comment List */}
          <div className="space-y-2.5 pt-2">
            {comments.length === 0 ? (
              <p className="text-xs text-gray-400 italic text-center py-2">No comments yet. Start the conversation!</p>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="flex items-start space-x-2.5">
                  <img
                    src={c.author?.profile_picture}
                    alt={c.author?.full_name}
                    className="w-7 h-7 rounded-full object-cover border border-blush-200 mt-0.5"
                  />
                  <div className="bg-white border border-blush-200 rounded-2xl px-3 py-2 text-xs flex-1 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span
                        onClick={() => onSelectUser(c.author?.id)}
                        className="font-bold text-gray-900 hover:underline cursor-pointer"
                      >
                        {c.author?.full_name}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {c.created_at ? new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500">{c.author?.programme}</p>
                    <p className="text-gray-800 mt-1">{c.content}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </article>
  );
}

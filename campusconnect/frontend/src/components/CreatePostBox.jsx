import React, { useState, useRef } from 'react';
import { Image, Tag, Send, X, Sparkles, Code, Globe, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const PRESET_TAGS = [
  'Algorithms', 'AI', 'MachineLearning',
  'WebDev', 'DistributedSystems', 'DevOps', 'Rust', 'Python'
];

export default function CreatePostBox({ onPostCreated, triggerUndoToast }) {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [showImageBox, setShowImageBox] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [selectedTags, setSelectedTags] = useState([]);
  const [customTag, setCustomTag] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const handleToggleTag = (tag) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleAddCustomTag = (e) => {
    e.preventDefault();
    const clean = customTag.trim().replace(/[^a-zA-Z0-9]/g, '');
    if (clean && !selectedTags.includes(clean)) {
      setSelectedTags([...selectedTags, clean]);
      setCustomTag('');
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setUploadingImage(true);
    setShowImageBox(true);
    try {
      const res = await api.uploadImage(file);
      setImageUrl(res.url);
    } catch (err) {
      setError(err.message || 'Failed to upload photo.');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) {
      setError('Please write some content before publishing.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await api.createPost({
        content: content.trim(),
        image_url: imageUrl.trim(),
        tags: selectedTags.join(', ')
      });

      setContent('');
      setImageUrl('');
      setSelectedTags([]);
      setShowImageBox(false);
      setIsOpen(false);

      if (onPostCreated) {
        onPostCreated(res.post);
      }
      if (triggerUndoToast) {
        triggerUndoToast('Published new post. Click Undo to roll back.');
      }
    } catch (err) {
      setError(err.message || 'Failed to publish post.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="linkedin-card p-3.5 mb-3.5">
      {/* Top Prompt Row */}
      <div className="flex items-center space-x-3">
        <img
          src={user?.profile_picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username}`}
          alt={user?.full_name}
          className="w-11 h-11 rounded-full object-cover border border-blush-200"
        />
        <button
          onClick={() => setIsOpen(true)}
          className="flex-1 text-left px-4 py-3 bg-blush-50/70 hover:bg-blush-100/70 border border-blush-200 rounded-full text-sm text-gray-600 font-medium transition"
        >
          Start a post about a project, research, or campus update...
        </button>
      </div>

      {/* Quick Action Badges */}
      <div className="flex items-center justify-between mt-3 pt-2 border-t border-blush-100 px-2 text-xs">
        <button
          onClick={() => {
            setShowImageBox(true);
            setIsOpen(true);
          }}
          className="flex items-center space-x-2 text-gray-600 hover:text-brand-700 font-medium p-1.5 rounded hover:bg-blush-50 transition"
        >
          <Image className="w-4 h-4 text-brand-600" />
          <span>Add Photo</span>
        </button>

        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center space-x-2 text-gray-600 hover:text-brand-700 font-medium p-1.5 rounded hover:bg-blush-50 transition"
        >
          <Code className="w-4 h-4 text-brand-600" />
          <span>Code / Project</span>
        </button>

        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center space-x-2 text-gray-600 hover:text-blush-700 font-medium p-1.5 rounded hover:bg-blush-50 transition"
        >
          <Sparkles className="w-4 h-4 text-blush-500" />
          <span>Tech Insight</span>
        </button>
      </div>

      {/* Create Post Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl border border-blush-200 overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-3.5 border-b border-blush-100 flex items-center justify-between bg-blush-50/60">
              <div className="flex items-center space-x-3">
                <img
                  src={user?.profile_picture}
                  alt={user?.full_name}
                  className="w-10 h-10 rounded-full object-cover border border-blush-200"
                />
                <div>
                  <h3 className="text-sm font-bold text-gray-900">{user?.full_name}</h3>
                  <p className="text-[11px] text-gray-500 flex items-center gap-1">
                    <Globe className="w-3 h-3 text-brand-600" /> Anyone in Campus Network
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1.5 rounded-full hover:bg-blush-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-5 max-h-[82vh] overflow-y-auto">
              {error && (
                <div className="mb-3 px-3.5 py-2 bg-blush-100 text-blush-800 text-xs rounded-lg border border-blush-200">
                  {error}
                </div>
              )}

              <textarea
                placeholder="What technical concept or campus project are you working on?"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={4}
                className="w-full text-sm text-gray-800 placeholder-gray-400 focus:outline-none resize-none"
                autoFocus
              />

              {/* Direct Photo Upload Section */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/gif,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />

              {(showImageBox || imageUrl) && (
                <div className="mt-3 p-3.5 bg-blush-50 rounded-xl border border-blush-200">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                      <Image className="w-3.5 h-3.5 text-brand-600" /> Photo Attachment
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrl('');
                        setShowImageBox(false);
                      }}
                      className="text-gray-500 hover:text-blush-700 text-xs font-medium"
                    >
                      Remove
                    </button>
                  </div>

                  {uploadingImage ? (
                    <div className="py-6 text-center text-xs text-brand-700 font-semibold animate-pulse">
                      Uploading photo...
                    </div>
                  ) : imageUrl ? (
                    <div className="space-y-2">
                      <img
                        src={imageUrl}
                        alt="Uploaded preview"
                        className="max-h-52 rounded-lg object-cover border border-blush-200 w-full"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs text-brand-700 hover:underline font-semibold flex items-center gap-1"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Replace photo</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full py-6 border-2 border-dashed border-blush-300 hover:border-brand-500 bg-white rounded-xl flex flex-col items-center justify-center space-y-1.5 text-xs text-gray-600 hover:text-brand-700 transition"
                    >
                      <Upload className="w-5 h-5 text-brand-600" />
                      <span className="font-semibold">Click to choose a photo from your device</span>
                      <span className="text-[10px] text-gray-400">PNG, JPG, GIF, WEBP up to 16MB</span>
                    </button>
                  )}
                </div>
              )}

              {/* Tag Selection */}
              <div className="mt-4 pt-3 border-t border-blush-100">
                <p className="text-xs font-semibold text-gray-600 mb-2 flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-brand-600" /> Topics & Tags:
                </p>
                <div className="flex flex-wrap gap-1.5 mb-2.5 max-h-24 overflow-y-auto">
                  {PRESET_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleToggleTag(tag)}
                      className={`text-xs px-2.5 py-1 rounded-full font-medium transition ${
                        selectedTags.includes(tag)
                          ? 'bg-brand-600 text-white'
                          : 'bg-blush-50 text-gray-700 hover:bg-blush-100'
                      }`}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>

                {/* Custom tag input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add custom topic (e.g. Robotics)"
                    value={customTag}
                    onChange={(e) => setCustomTag(e.target.value)}
                    className="text-xs px-3 py-1.5 bg-blush-50 border border-blush-200 rounded-lg focus:outline-none focus:bg-white flex-1"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomTag}
                    className="text-xs px-3 py-1.5 bg-blush-100 hover:bg-blush-200 font-semibold text-gray-700 rounded-lg transition"
                  >
                    + Add Tag
                  </button>
                </div>
              </div>

              {/* Footer actions */}
              <div className="mt-5 pt-3 border-t border-blush-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setShowImageBox(true);
                    fileInputRef.current?.click();
                  }}
                  className="flex items-center space-x-1.5 text-brand-700 hover:bg-blush-50 px-3 py-1.5 rounded-full text-xs font-semibold transition"
                  title="Upload Photo"
                >
                  <Image className="w-4 h-4 text-brand-600" />
                  <span>Upload Photo</span>
                </button>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-blush-50 rounded-full transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || uploadingImage || !content.trim()}
                    className="flex items-center space-x-1.5 px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-full disabled:opacity-50 disabled:cursor-not-allowed shadow transition"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Publishing...' : 'Post'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState, useRef } from 'react';
import { X, Trash2, Save, Camera } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function EditProfileModal({ isOpen, onClose, onProfileUpdated }) {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [university, setUniversity] = useState(user?.university || '');
  const [programme, setProgramme] = useState(user?.programme || '');
  const [academicYear, setAcademicYear] = useState(user?.academic_year || '3rd Year');
  const [bio, setBio] = useState(user?.bio || '');
  const [profilePicture, setProfilePicture] = useState(user?.profile_picture || '');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [skills, setSkills] = useState(user?.skills || []);
  const [newSkill, setNewSkill] = useState('');
  const [projects, setProjects] = useState(user?.projects || []);
  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [newProjLink, setNewProjLink] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const photoInputRef = useRef(null);

  if (!isOpen) return null;

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setUploadingPhoto(true);
    try {
      const res = await api.uploadImage(file);
      setProfilePicture(res.url);
    } catch (err) {
      setError(err.message || 'Failed to upload profile photo.');
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) {
        photoInputRef.current.value = '';
      }
    }
  };

  const handleAddSkill = (e) => {
    e.preventDefault();
    const clean = newSkill.trim();
    if (clean && !skills.includes(clean)) {
      setSkills([...skills, clean]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills(skills.filter(s => s !== skillToRemove));
  };

  const handleAddProject = (e) => {
    e.preventDefault();
    if (!newProjTitle.trim()) return;

    setProjects([
      ...projects,
      {
        title: newProjTitle.trim(),
        description: newProjDesc.trim(),
        link: newProjLink.trim()
      }
    ]);
    setNewProjTitle('');
    setNewProjDesc('');
    setNewProjLink('');
  };

  const handleRemoveProject = (index) => {
    setProjects(projects.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Full Name is required.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await api.updateProfile({
        full_name: fullName.trim(),
        university: university.trim(),
        programme: programme.trim(),
        academic_year: academicYear,
        bio: bio.trim(),
        profile_picture: profilePicture.trim(),
        skills,
        projects
      });

      await refreshUser();
      if (onProfileUpdated) {
        onProfileUpdated(res.user);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-blush-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-blush-100 flex items-center justify-between bg-blush-50/70">
          <h2 className="text-base font-bold text-gray-900">Edit Student Profile</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-blush-100 text-blush-800 rounded-lg border border-blush-200">
              {error}
            </div>
          )}

          {/* Profile Photo Direct Upload */}
          <div className="p-3.5 bg-blush-50/70 border border-blush-200 rounded-xl flex items-center space-x-4">
            <img
              src={profilePicture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username}`}
              alt={fullName}
              className="w-16 h-16 rounded-full object-cover border-2 border-white shadow"
            />
            <div className="flex-1 space-y-1.5">
              <p className="font-semibold text-gray-800">Profile Photo</p>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/gif,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  className="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-full transition flex items-center space-x-1.5 disabled:opacity-50"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{uploadingPhoto ? 'Uploading...' : 'Upload Photo'}</span>
                </button>
                {profilePicture && (
                  <button
                    type="button"
                    onClick={() => setProfilePicture(`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username}`)}
                    className="px-3 py-1.5 text-gray-600 hover:bg-blush-100 rounded-full font-medium transition"
                  >
                    Reset Avatar
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Basic Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-gray-700 block mb-1">Full Name *</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 border border-blush-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-600"
                required
              />
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">Academic Year</label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3 py-2 border border-blush-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-600 bg-white"
              >
                <option value="1st Year">1st Year (Freshman)</option>
                <option value="2nd Year">2nd Year (Sophomore)</option>
                <option value="3rd Year">3rd Year (Junior)</option>
                <option value="4th Year">4th Year (Senior)</option>
                <option value="Graduate / MS / PhD">Graduate / MS / PhD</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-gray-700 block mb-1">University</label>
              <input
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="w-full px-3 py-2 border border-blush-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-600"
              />
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">Programme / Branch</label>
              <input
                type="text"
                value={programme}
                onChange={(e) => setProgramme(e.target.value)}
                className="w-full px-3 py-2 border border-blush-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-600"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">About / Biography</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Share your academic background, areas of study, and technical interests..."
              className="w-full px-3 py-2 border border-blush-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-600"
            />
          </div>

          {/* Technical Skills Section */}
          <div className="pt-2 border-t border-blush-100">
            <label className="font-semibold text-gray-700 block mb-1.5">Technical Skills</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {skills.map((skill, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 bg-brand-50 text-brand-700 font-semibold rounded-full flex items-center space-x-1 border border-brand-200"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="hover:text-blush-700"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add skill (e.g. PyTorch, React, Python)"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                className="flex-1 px-3 py-1.5 border border-blush-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-600"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="px-3 py-1.5 bg-blush-100 hover:bg-blush-200 text-gray-700 font-semibold rounded-lg"
              >
                + Add Skill
              </button>
            </div>
          </div>

          {/* Projects Section */}
          <div className="pt-2 border-t border-blush-100">
            <label className="font-semibold text-gray-700 block mb-1.5">Featured Projects</label>
            <div className="space-y-2 mb-3">
              {projects.map((proj, idx) => (
                <div key={idx} className="p-2.5 bg-blush-50/70 border border-blush-200 rounded-lg flex items-start justify-between">
                  <div>
                    <p className="font-bold text-gray-900">{proj.title}</p>
                    <p className="text-gray-600 text-[11px] mt-0.5">{proj.description}</p>
                    {proj.link && (
                      <a href={proj.link} target="_blank" rel="noreferrer" className="text-brand-700 text-[10px] underline block mt-0.5">
                        {proj.link}
                      </a>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveProject(idx)}
                    className="text-gray-400 hover:text-blush-700 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="p-3 bg-blush-50/50 rounded-xl border border-blush-200 space-y-2">
              <span className="font-semibold text-gray-700 block">Add New Project</span>
              <input
                type="text"
                placeholder="Project Title"
                value={newProjTitle}
                onChange={(e) => setNewProjTitle(e.target.value)}
                className="w-full px-3 py-1.5 border border-blush-200 rounded-lg"
              />
              <input
                type="text"
                placeholder="Brief Description"
                value={newProjDesc}
                onChange={(e) => setNewProjDesc(e.target.value)}
                className="w-full px-3 py-1.5 border border-blush-200 rounded-lg"
              />
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="Project URL (e.g. GitHub link)"
                  value={newProjLink}
                  onChange={(e) => setNewProjLink(e.target.value)}
                  className="flex-1 px-3 py-1.5 border border-blush-200 rounded-lg"
                />
                <button
                  type="button"
                  onClick={handleAddProject}
                  className="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-lg"
                >
                  Add Project
                </button>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-blush-100 flex items-center justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:bg-blush-50 rounded-lg font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingPhoto}
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-lg flex items-center space-x-1.5 shadow disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{submitting ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

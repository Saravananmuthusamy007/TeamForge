import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { SkillTag } from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ContributionHeatmap from '../components/profile/ContributionHeatmap';
import {
  User,
  Mail,
  BookOpen,
  GraduationCap,
  Github,
  Linkedin,
  Save,
  Plus,
  CheckCircle,
  FolderGit2,
} from 'lucide-react';

export default function ProfilePage() {
  const { user, updateUserProfile } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  // New skill input
  const [newSkill, setNewSkill] = useState('');
  const [availableSkills, setAvailableSkills] = useState([]);

  // Activity streak data
  const [streaks, setStreaks] = useState(null);
  const [loadingStreaks, setLoadingStreaks] = useState(true);

  useEffect(() => {
    fetchProfile();
    fetchMasterSkills();
    fetchStreaks();
  }, []);

  const fetchStreaks = async () => {
    setLoadingStreaks(true);
    try {
      const res = await api.get('/users/profile/activity-streaks');
      if (res.data.success) {
        setStreaks(res.data.streaks);
      }
    } catch (err) {
      console.error('Failed to load activity streaks', err);
    } finally {
      setLoadingStreaks(false);
    }
  };

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users/profile');
      if (res.data.success) {
        setProfile(res.data.profile);
      }
    } catch (err) {
      setError('Unable to load profile data.');
    } finally {
      setLoading(false);
    }
  };

  const fetchMasterSkills = async () => {
    try {
      const res = await api.get('/skills');
      if (res.data.success) {
        setAvailableSkills(res.data.skills.map(s => s.name));
      }
    } catch (err) {
      // ignore
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const res = await api.put('/users/profile', {
        name: profile.name,
        department: profile.department,
        study_year: profile.study_year,
        bio: profile.bio,
        github_url: profile.github_url,
        linkedin_url: profile.linkedin_url,
      });

      if (res.data.success) {
        setProfile(res.data.profile);
        updateUserProfile(res.data.profile);
        setMessage('Profile updated successfully!');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = async (skillName) => {
    const nameToAdd = (skillName || newSkill).trim();
    if (!nameToAdd) return;

    try {
      const res = await api.post('/skills/user', { name: nameToAdd });
      if (res.data.success) {
        setProfile(prev => ({ ...prev, skills: res.data.skills }));
        setNewSkill('');
      }
    } catch (err) {
      setError('Failed to add skill.');
    }
  };

  const handleRemoveSkill = async (skillId) => {
    try {
      const res = await api.delete(`/skills/user/${skillId}`);
      if (res.data.success) {
        setProfile(prev => ({ ...prev, skills: res.data.skills }));
      }
    } catch (err) {
      setError('Failed to remove skill.');
    }
  };

  if (loading) return <LoadingSpinner message="Loading your profile..." />;

  const userSkillsList = profile?.skills || [];
  const unselectedMasterSkills = availableSkills.filter(
    s => !userSkillsList.some(us => us.name.toLowerCase() === s.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Your Profile & Skillset</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Manage your student credentials, collaboration bio, and technical competencies
        </p>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 font-semibold rounded-lg flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          {message}
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 font-medium rounded-lg">
          {error}
        </div>
      )}

      {/* Main Profile Editor Card */}
      <div className="tf-card p-6 sm:p-8">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4 pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
          <User className="w-4 h-4 text-primary-600 dark:text-primary-400" />
          Academic Information
        </h3>

        <form onSubmit={handleUpdate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={profile?.name || ''}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="tf-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
              <input
                type="email"
                disabled
                value={profile?.email || ''}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Department</label>
              <input
                type="text"
                value={profile?.department || ''}
                onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                placeholder="e.g. Computer Science"
                className="tf-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Study Year</label>
              <input
                type="text"
                value={profile?.study_year || ''}
                onChange={(e) => setProfile({ ...profile, study_year: e.target.value })}
                placeholder="e.g. 3rd Year (Junior)"
                className="tf-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Collaboration Bio</label>
            <textarea
              rows={3}
              value={profile?.bio || ''}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              placeholder="Tell teammates about your interests, past projects, or hackathon ambitions..."
              className="tf-textarea"
            />
          </div>

          {/* External Links */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                <Github className="w-3.5 h-3.5" />
                GitHub Profile URL
              </label>
              <input
                type="url"
                value={profile?.github_url || ''}
                onChange={(e) => setProfile({ ...profile, github_url: e.target.value })}
                placeholder="https://github.com/username"
                className="tf-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                <Linkedin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                LinkedIn Profile URL
              </label>
              <input
                type="url"
                value={profile?.linkedin_url || ''}
                onChange={(e) => setProfile({ ...profile, linkedin_url: e.target.value })}
                placeholder="https://linkedin.com/in/username"
                className="tf-input"
              />
            </div>
          </div>

          <div className="flex justify-end pt-3">
            <button
              type="submit"
              disabled={saving}
              className="btn-primary py-2 px-5 text-xs flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving Changes...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Skills Manager Card */}
      <div className="tf-card p-6 sm:p-8">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1 pb-2 border-b border-slate-100 dark:border-slate-800">
          Your Technical Skills ({userSkillsList.length})
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          These competencies are directly matched against project requirements by our explainable matching algorithm.
        </p>

        {/* Current skills */}
        <div className="flex flex-wrap gap-2 min-h-[48px] p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 mb-4">
          {userSkillsList.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-slate-500 self-center">No skills added yet. Add your technical stack below!</p>
          ) : (
            userSkillsList.map((skill) => (
              <SkillTag
                key={skill.id}
                name={skill.name}
                onRemove={() => handleRemoveSkill(skill.id)}
              />
            ))
          )}
        </div>

        {/* Add custom skill input */}
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddSkill();
              }
            }}
            placeholder="Type skill name (e.g. Next.js, PyTorch, GraphQL)..."
            className="tf-input flex-1 text-xs py-2"
          />
          <button
            type="button"
            onClick={() => handleAddSkill()}
            className="btn-primary text-xs px-4 py-2 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Skill
          </button>
        </div>

        {/* Popular master suggestions */}
        {unselectedMasterSkills.length > 0 && (
          <div>
            <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
              Suggested Skills from Platform
            </p>
            <div className="flex flex-wrap gap-1.5">
              {unselectedMasterSkills.slice(0, 10).map((skillName) => (
                <button
                  key={skillName}
                  type="button"
                  onClick={() => handleAddSkill(skillName)}
                  className="px-2.5 py-1 text-xs rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-primary-50 dark:hover:bg-primary-950/40 hover:text-primary-700 dark:hover:text-primary-300 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors"
                >
                  + {skillName}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Project History Summary */}
      <div className="tf-card p-6">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
          <FolderGit2 className="w-4 h-4 text-primary-600 dark:text-primary-400" />
          Collaboration History
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-700">
            <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-1">
              Projects Led: {profile?.ownedProjects?.length || 0}
            </span>
            <p className="text-slate-500 dark:text-slate-400">Initiatives you created as project owner</p>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-700">
            <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-1">
              Projects Joined: {profile?.memberProjects?.length || 0}
            </span>
            <p className="text-slate-500 dark:text-slate-400">Teams you joined as a collaborator</p>
          </div>
        </div>
      </div>

      {/* Student Activity Streak Heatmap */}
      <ContributionHeatmap
        streaks={streaks}
        loading={loadingStreaks}
        userName={profile?.name}
      />
    </div>
  );
}

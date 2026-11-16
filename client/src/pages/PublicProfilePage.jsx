import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { SkillTag, CategoryBadge, StatusBadge } from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ContributionHeatmap from '../components/profile/ContributionHeatmap';
import {
  User,
  GraduationCap,
  BookOpen,
  Mail,
  Github,
  Linkedin,
  FolderGit2,
  Calendar,
  ArrowLeft,
  ExternalLink,
} from 'lucide-react';

export default function PublicProfilePage() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [streaks, setStreaks] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingStreaks, setLoadingStreaks] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPublicProfile();
    fetchActivityStreaks();
  }, [id]);

  const fetchPublicProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/users/${id}`);
      if (res.data.success) {
        setProfile(res.data.user);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load student profile.');
    } finally {
      setLoading(false);
    }
  };

  const fetchActivityStreaks = async () => {
    setLoadingStreaks(true);
    try {
      const res = await api.get(`/users/${id}/activity-streaks`);
      if (res.data.success) {
        setStreaks(res.data.streaks);
      }
    } catch (err) {
      console.error('Failed to load student activity streaks:', err);
    } finally {
      setLoadingStreaks(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading student collaborator profile..." />;
  }

  if (error || !profile) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 bg-rose-100 dark:bg-rose-950/60 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
          <User className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Profile Not Found</h2>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          {error || 'The requested student profile could not be found or is private.'}
        </p>
        <Link to="/projects" className="btn-primary text-xs px-4 py-2 inline-flex items-center gap-1.5">
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Projects
        </Link>
      </div>
    );
  }

  const initials = profile.name
    ? profile.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
    : 'U';

  const skills = profile.skills || [];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Back button */}
      <div>
        <button
          onClick={() => window.history.back()}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
      </div>

      {/* Main Student Header Card */}
      <div className="tf-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-primary-600 to-primary-500 text-white flex items-center justify-center font-bold text-2xl shadow-md shadow-primary-500/20 shrink-0">
              {initials}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {profile.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-primary-500" />
                <span>{profile.department || 'Student'}</span>
                <span>•</span>
                <span>{profile.study_year || 'Undergraduate'}</span>
              </p>
              {profile.email && (
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" />
                  <span>{profile.email}</span>
                </p>
              )}
            </div>
          </div>

          {/* Social Links */}
          <div className="flex items-center gap-2">
            {profile.github_url && (
              <a
                href={profile.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
                title="GitHub Profile"
              >
                <Github className="w-4 h-4" />
              </a>
            )}
            {profile.linkedin_url && (
              <a
                href={profile.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
                title="LinkedIn Profile"
              >
                <Linkedin className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>

        {/* Bio */}
        {profile.bio && (
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
              Collaborator Statement
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed italic bg-slate-50 dark:bg-slate-850/60 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
              "{profile.bio}"
            </p>
          </div>
        )}

        {/* Verified Technical Competencies */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5">
            Technical Competencies ({skills.length})
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {skills.length > 0 ? (
              skills.map((s) => (
                <SkillTag key={s.id || s.name} name={s.name} />
              ))
            ) : (
              <span className="text-xs text-slate-400 italic">No skills listed yet</span>
            )}
          </div>
        </div>
      </div>

      {/* Public Activity Heatmap & Streaks */}
      <ContributionHeatmap
        streaks={streaks}
        loading={loadingStreaks}
        userName={profile.name}
      />

      {/* Public Projects Led & Joined */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Projects Led */}
        <div className="tf-card p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <span className="flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-primary-500" />
              Projects Led ({profile.ownedProjects?.length || 0})
            </span>
          </h3>

          <div className="space-y-3">
            {!profile.ownedProjects || profile.ownedProjects.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-2">No projects created yet</p>
            ) : (
              profile.ownedProjects.map((p) => (
                <Link
                  key={p.id}
                  to={`/projects/${p.id}`}
                  className="block p-3 rounded-xl bg-slate-50 dark:bg-slate-850/80 hover:bg-primary-50/40 dark:hover:bg-primary-950/30 border border-slate-200/80 dark:border-slate-800 transition-all group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 truncate">
                      {p.title}
                    </h4>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <CategoryBadge category={p.category} />
                    <span>Capacity: {p.required_team_size} members</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Projects Collaborating On */}
        <div className="tf-card p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <span className="flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-500" />
              Team Collaborations ({profile.memberProjects?.length || 0})
            </span>
          </h3>

          <div className="space-y-3">
            {!profile.memberProjects || profile.memberProjects.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-2">No joined teams yet</p>
            ) : (
              profile.memberProjects.map((p) => (
                <Link
                  key={p.id}
                  to={`/projects/${p.id}`}
                  className="block p-3 rounded-xl bg-slate-50 dark:bg-slate-850/80 hover:bg-primary-50/40 dark:hover:bg-primary-950/30 border border-slate-200/80 dark:border-slate-800 transition-all group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 truncate">
                      {p.title}
                    </h4>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                      {p.member_role || 'Member'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <CategoryBadge category={p.category} />
                    <span>Joined: {new Date(p.joined_at).toLocaleDateString()}</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Modal from './Modal';
import { SkillTag } from './Badge';
import api from '../../services/api';
import ContributionHeatmap from '../profile/ContributionHeatmap';
import {
  User,
  Mail,
  GraduationCap,
  BookOpen,
  Github,
  Linkedin,
  Calendar,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Sparkles,
} from 'lucide-react';

export default function UserProfileModal({
  isOpen,
  onClose,
  profile,
  projectContext = null,
  invitationId = null,
  invitationStatus = null,
  onAccept = null,
  onDecline = null,
  actionLoading = false,
}) {
  const [streaks, setStreaks] = useState(null);
  const [loadingStreaks, setLoadingStreaks] = useState(false);

  const profileUserId = profile ? profile.id || profile.sender_id || profile.user_id : null;

  useEffect(() => {
    if (isOpen && profileUserId) {
      fetchUserStreaks(profileUserId);
    }
  }, [isOpen, profileUserId]);

  const fetchUserStreaks = async (uid) => {
    setLoadingStreaks(true);
    try {
      const res = await api.get(`/users/${uid}/activity-streaks`);
      if (res.data.success) {
        setStreaks(res.data.streaks);
      }
    } catch (err) {
      console.error('Failed to fetch modal streaks:', err);
    } finally {
      setLoadingStreaks(false);
    }
  };

  if (!profile) return null;

  const initials = profile.name
    ? profile.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
    : 'U';

  const skills = profile.skills || profile.sender_skills || [];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Student Collaborator Profile"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-6 text-slate-800 dark:text-slate-100">
        {/* Header: Avatar, Name, Department */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-850">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary-600 to-primary-500 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-primary-500/20 shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white truncate">
                {profile.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {profile.department || 'Student'} • {profile.study_year || 'Undergraduate'}
              </p>
              {profile.email && (
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {profile.email}
                </p>
              )}
            </div>
          </div>

          {profileUserId && (
            <Link
              to={`/profile/${profileUserId}`}
              onClick={onClose}
              className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5 shrink-0"
              title="Open full profile"
            >
              <span>Full Profile</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {/* Bio */}
        {profile.bio && (
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
              About
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 italic leading-relaxed bg-slate-50 dark:bg-slate-850 p-3 rounded-lg border border-slate-100 dark:border-slate-800">
              "{profile.bio}"
            </p>
          </div>
        )}

        {/* Skills */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
            Technical Competencies ({skills.length})
          </h4>
          <div className="flex flex-wrap gap-1">
            {skills.length > 0 ? (
              skills.map((s) => (
                <SkillTag key={s.id || s.name} name={s.name} />
              ))
            ) : (
              <span className="text-xs text-slate-400 italic">No skills listed</span>
            )}
          </div>
        </div>

        {/* Contribution Heatmap & Streaks */}
        <div className="pt-2">
          <ContributionHeatmap
            streaks={streaks}
            loading={loadingStreaks}
            userName={profile.name}
          />
        </div>

        {/* Links */}
        {(profile.github_url || profile.linkedin_url) && (
          <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {profile.github_url && (
              <a
                href={profile.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
              >
                <Github className="w-3.5 h-3.5" />
                GitHub
              </a>
            )}
            {profile.linkedin_url && (
              <a
                href={profile.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
              >
                <Linkedin className="w-3.5 h-3.5" />
                LinkedIn
              </a>
            )}
          </div>
        )}

        {/* Footer Actions: Close or Accept/Decline */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary text-xs px-4 py-2"
          >
            Close
          </button>

          {invitationStatus === 'pending' && onAccept && onDecline && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => onDecline(invitationId)}
                className="btn-secondary text-xs py-2 px-3.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900/60"
              >
                <XCircle className="w-3.5 h-3.5 mr-1 inline" />
                Decline
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => onAccept(invitationId)}
                className="btn-primary text-xs py-2 px-4 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 shadow-sm"
              >
                <CheckCircle2 className="w-3.5 h-3.5 mr-1 inline" />
                {actionLoading ? 'Joining...' : 'Accept & Join Team'}
              </button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

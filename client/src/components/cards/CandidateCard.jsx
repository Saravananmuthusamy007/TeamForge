import React, { useState } from 'react';
import { SkillTag } from '../common/Badge';
import { Mail, Send, CheckCircle2, Clock } from 'lucide-react';

export default function CandidateCard({ candidate, onInvite }) {
  const [inviting, setInviting] = useState(false);
  const [message, setMessage] = useState('');
  const [showInviteInput, setShowInviteInput] = useState(false);

  const handleSend = async () => {
    setInviting(true);
    await onInvite(candidate.id, message);
    setInviting(false);
    setShowInviteInput(false);
  };

  const initials = candidate.name
    ? candidate.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
    : 'S';

  const matchColor = candidate.matchPercentage >= 70
    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
    : candidate.matchPercentage >= 40
    ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800'
    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700';

  return (
    <div className="tf-card p-5 flex flex-col justify-between hover:border-primary-300 dark:hover:border-primary-500/60 transition-all">
      <div>
        {/* Top: Candidate profile header & Match percentage */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-800 dark:bg-slate-700 text-white flex items-center justify-center font-bold text-sm shadow-sm">
              {initials}
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">{candidate.name}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {candidate.department || 'Student'} • {candidate.study_year || 'Undergraduate'}
              </p>
            </div>
          </div>

          <div className={`px-2.5 py-1 rounded-lg text-xs font-bold border text-center ${matchColor}`}>
            <div>{candidate.matchPercentage}%</div>
            <div className="text-[9px] font-medium opacity-80 uppercase tracking-wider">Match</div>
          </div>
        </div>

        {/* Bio */}
        {candidate.bio && (
          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 italic mb-3">
            "{candidate.bio}"
          </p>
        )}

        {/* Matched Skills */}
        <div className="mb-2">
          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-1">
            Matching Skills ({candidate.matchedCount || 0})
          </p>
          <div className="flex flex-wrap gap-1">
            {candidate.matchedSkills && candidate.matchedSkills.length > 0 ? (
              candidate.matchedSkills.map(s => (
                <SkillTag key={s.id || s.name} name={s.name} matched={true} />
              ))
            ) : (
              <span className="text-[11px] text-slate-400">None</span>
            )}
          </div>
        </div>

        {/* Missing Skills */}
        {candidate.missingSkills && candidate.missingSkills.length > 0 && (
          <div className="mb-4">
            <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
              Missing Skills
            </p>
            <div className="flex flex-wrap gap-1">
              {candidate.missingSkills.map(s => (
                <SkillTag key={s.id || s.name} name={s.name} matched={false} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Action: Send Invitation */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
        {candidate.invitation_status === 'pending' ? (
          <div className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 font-medium bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 rounded-lg border border-amber-200 dark:border-amber-800">
            <Clock className="w-4 h-4" />
            Invitation Pending Response
          </div>
        ) : candidate.invitation_status === 'accepted' ? (
          <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-4 h-4" />
            Team Member
          </div>
        ) : showInviteInput ? (
          <div className="space-y-2">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Add a personalized invitation message (e.g., We'd love your React expertise on our frontend!)..."
              rows={2}
              className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-primary-500"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowInviteInput(false)}
                className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 px-2 py-1"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={inviting}
                onClick={handleSend}
                className="btn-primary text-xs py-1 px-3"
              >
                <Send className="w-3.5 h-3.5 mr-1" />
                {inviting ? 'Sending...' : 'Confirm Invite'}
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowInviteInput(true)}
            className="w-full btn-secondary text-xs flex items-center justify-center gap-1.5 py-1.5"
          >
            <Mail className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
            Invite to Project
          </button>
        )}
      </div>
    </div>
  );
}

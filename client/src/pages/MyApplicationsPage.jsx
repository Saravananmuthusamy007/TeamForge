import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { StatusBadge, CategoryBadge, SkillTag } from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import UserProfileModal from '../components/common/UserProfileModal';
import {
  Send,
  Mail,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  User,
  Sparkles,
  AlertCircle,
} from 'lucide-react';

export default function MyApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('invitations');

  // Modal inspection state
  const [inspectedSender, setInspectedSender] = useState(null);
  const [inspectedInvitation, setInspectedInvitation] = useState(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Action status state
  const [respondingId, setRespondingId] = useState(null);
  const [alertFeedback, setAlertFeedback] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [appRes, invRes] = await Promise.all([
        api.get('/applications/my-applications'),
        api.get('/invitations/received'),
      ]);

      if (appRes.data.success) setApplications(appRes.data.applications);
      if (invRes.data.success) setInvitations(invRes.data.invitations);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRespondInvitation = async (invitationId, status) => {
    setRespondingId(invitationId);
    setAlertFeedback(null);
    try {
      const res = await api.patch(`/invitations/${invitationId}/status`, { status });
      if (res.data.success) {
        setAlertFeedback({
          type: 'success',
          text: `Invitation ${status === 'accepted' ? 'accepted! You are now a team member 🎉' : 'declined.'}`,
        });
        if (profileModalOpen) setProfileModalOpen(false);
        fetchData();
      }
    } catch (err) {
      setAlertFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update invitation status.',
      });
    } finally {
      setRespondingId(null);
    }
  };

  const openSenderProfile = (invitation) => {
    setInspectedSender({
      id: invitation.sender_id,
      name: invitation.sender_name,
      email: invitation.sender_email,
      department: invitation.sender_department,
      study_year: invitation.sender_study_year,
      bio: invitation.sender_bio,
      github_url: invitation.sender_github_url,
      linkedin_url: invitation.sender_linkedin_url,
      skills: invitation.sender_skills || [],
    });
    setInspectedInvitation(invitation);
    setProfileModalOpen(true);
  };

  if (loading) return <LoadingSpinner message="Loading your applications & invitations..." />;

  const pendingInvitationsCount = invitations.filter(i => i.status === 'pending').length;
  const pendingAppsCount = applications.filter(a => a.status === 'pending').length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <Send className="w-6 h-6 text-primary-600 dark:text-primary-400" />
          Applications & Invitations
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Track submitted project proposals and review invitations sent by project leads
        </p>
      </div>

      {alertFeedback && (
        <div className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
          alertFeedback.type === 'success'
            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
            : 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800'
        }`}>
          {alertFeedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          )}
          <span>{alertFeedback.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 text-sm font-semibold">
        <button
          onClick={() => setActiveTab('invitations')}
          className={`pb-3 transition-colors flex items-center gap-2 ${
            activeTab === 'invitations'
              ? 'text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Received Invitations
          {pendingInvitationsCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-primary-100 dark:bg-primary-950/70 text-primary-700 dark:text-primary-300 text-xs font-bold">
              {pendingInvitationsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('applications')}
          className={`pb-3 transition-colors flex items-center gap-2 ${
            activeTab === 'applications'
              ? 'text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Sent Applications
          <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs">
            {applications.length}
          </span>
        </button>
      </div>

      {/* Tab 1: Received Invitations */}
      {activeTab === 'invitations' && (
        <div className="space-y-4">
          {invitations.length === 0 ? (
            <EmptyState
              title="No invitations received yet"
              description="When a project lead discovers your skillset and invites you to collaborate, their invitation and profile will appear here."
            />
          ) : (
            invitations.map((inv) => {
              const senderInitials = inv.sender_name
                ? inv.sender_name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
                : 'S';

              const isResponding = respondingId === inv.id;

              return (
                <div key={inv.id} className="tf-card p-6 space-y-4">
                  {/* Top Bar: Project title & Status */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <CategoryBadge category={inv.project_category} />
                        <StatusBadge status={inv.status} />
                      </div>
                      <Link
                        to={`/projects/${inv.project_id}`}
                        className="text-base font-bold text-slate-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 transition-colors flex items-center gap-1.5"
                      >
                        {inv.project_title}
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                      </Link>
                    </div>

                    <div className="text-xs text-slate-400 sm:text-right">
                      <span>Invited {new Date(inv.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Sender Profile Snippet Card (Phase 5 Feature) */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-full bg-slate-800 dark:bg-slate-700 text-white flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
                        {senderInitials}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">{inv.sender_name}</h4>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary-100 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 font-semibold">
                            Project Lead
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {inv.sender_department || 'Student'} • {inv.sender_study_year || 'Undergraduate'}
                        </p>
                        {inv.sender_bio && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-1 italic">
                            "{inv.sender_bio}"
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openSenderProfile(inv)}
                      className="btn-secondary text-xs px-3.5 py-1.5 flex items-center justify-center gap-1.5 self-start md:self-auto shrink-0 shadow-2xs"
                    >
                      <User className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                      View Profile
                    </button>
                  </div>

                  {/* Sender skills tags */}
                  {inv.sender_skills && inv.sender_skills.length > 0 && (
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                        Lead's Technical Competencies:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {inv.sender_skills.slice(0, 6).map((s) => (
                          <SkillTag key={s.id || s.name} name={s.name} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Personalized invitation message */}
                  {inv.message && (
                    <div className="p-3 bg-primary-50/40 dark:bg-primary-950/20 rounded-lg text-xs text-slate-700 dark:text-slate-300 italic border border-primary-100 dark:border-primary-900/50">
                      <span className="font-semibold block not-italic text-slate-800 dark:text-slate-200 mb-0.5">Invitation Message:</span>
                      "{inv.message}"
                    </div>
                  )}

                  {/* Action Buttons if status is pending */}
                  {inv.status === 'pending' && (
                    <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <button
                        disabled={isResponding}
                        onClick={() => handleRespondInvitation(inv.id, 'rejected')}
                        className="btn-secondary text-xs py-2 px-4 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900/50 disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5 mr-1 text-rose-500 inline" />
                        Decline
                      </button>
                      <button
                        disabled={isResponding}
                        onClick={() => handleRespondInvitation(inv.id, 'accepted')}
                        className="btn-primary text-xs py-2 px-5 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 shadow-sm disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1 inline" />
                        {isResponding ? 'Processing...' : 'Accept & Join Team'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Sent Applications */}
      {activeTab === 'applications' && (
        <div className="space-y-4">
          {applications.length === 0 ? (
            <EmptyState
              title="You haven't applied to any projects yet"
              description="Browse open opportunities and apply to teams seeking your technical background."
              actionText="Discover Projects"
              onAction={() => window.location.href = '/projects'}
            />
          ) : (
            applications.map((app) => (
              <div key={app.id} className="tf-card p-6 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <CategoryBadge category={app.project_category} />
                      <StatusBadge status={app.status} />
                    </div>
                    <Link
                      to={`/projects/${app.project_id}`}
                      className="text-base font-bold text-slate-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 transition-colors flex items-center gap-1.5"
                    >
                      {app.project_title}
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    </Link>
                  </div>

                  <div className="text-xs text-slate-500 dark:text-slate-400 sm:text-right">
                    <span>Lead: <strong className="text-slate-800 dark:text-slate-200">{app.owner_name}</strong></span>
                    <span className="block text-[11px] text-slate-400">
                      Applied {new Date(app.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {app.message && (
                  <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-lg text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-semibold block mb-0.5 text-slate-700 dark:text-slate-200">Your Statement of Interest:</span>
                    "{app.message}"
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Sender Profile Inspection Modal */}
      <UserProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        profile={inspectedSender}
        projectContext={inspectedInvitation ? {
          title: inspectedInvitation.project_title,
          message: inspectedInvitation.message,
        } : null}
        invitationId={inspectedInvitation?.id}
        invitationStatus={inspectedInvitation?.status}
        onAccept={(id) => handleRespondInvitation(id, 'accepted')}
        onDecline={(id) => handleRespondInvitation(id, 'rejected')}
        actionLoading={Boolean(respondingId)}
      />
    </div>
  );
}

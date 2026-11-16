import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { CategoryBadge, StatusBadge, SkillTag } from '../components/common/Badge';
import Modal from '../components/common/Modal';
import CandidateCard from '../components/cards/CandidateCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import {
  Users,
  Github,
  Calendar,
  Send,
  KanbanSquare,
  Sparkles,
  CheckCircle2,
  XCircle,
  Clock,
  Edit,
  UserCheck,
  ShieldAlert,
} from 'lucide-react';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin } = useAuth();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'applications' | 'candidates'

  // Application modal
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [applyMessage, setApplyMessage] = useState('');
  const [submittingApp, setSubmittingApp] = useState(false);
  const [appAlert, setAppAlert] = useState(null);

  // Applications list for owner
  const [applications, setApplications] = useState([]);
  const [loadingApps, setLoadingApps] = useState(false);

  // Candidate matches for owner
  const [candidates, setCandidates] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);

  useEffect(() => {
    fetchProjectDetails();
  }, [id]);

  const fetchProjectDetails = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/projects/${id}`);
      if (res.data.success) {
        setProject(res.data.project);
        if (res.data.project.isOwner || isAdmin) {
          fetchProjectApplications();
          fetchCandidateMatches();
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProjectApplications = async () => {
    setLoadingApps(true);
    try {
      const res = await api.get(`/applications/projects/${id}`);
      if (res.data.success) {
        setApplications(res.data.applications);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingApps(false);
    }
  };

  const fetchCandidateMatches = async () => {
    setLoadingCandidates(true);
    try {
      const res = await api.get(`/projects/${id}/matches`);
      if (res.data.success) {
        setCandidates(res.data.candidates);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingCandidates(false);
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    setSubmittingApp(true);
    setAppAlert(null);

    try {
      const res = await api.post(`/applications/projects/${id}/apply`, {
        message: applyMessage,
      });

      if (res.data.success) {
        setAppAlert({ type: 'success', text: 'Application submitted successfully!' });
        setProject(prev => ({
          ...prev,
          userApplication: res.data.application,
        }));
        setTimeout(() => setApplyModalOpen(false), 1500);
      }
    } catch (err) {
      setAppAlert({ type: 'error', text: err.response?.data?.message || 'Failed to submit application.' });
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleApplicationStatus = async (appId, status, role = 'Collaborator') => {
    try {
      const res = await api.patch(`/applications/${appId}/status`, { status, member_role: role });
      if (res.data.success) {
        fetchProjectDetails();
        fetchProjectApplications();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update application.');
    }
  };

  const handleInviteCandidate = async (candidateId, inviteMsg) => {
    try {
      const res = await api.post('/invitations', {
        project_id: project.id,
        recipient_id: candidateId,
        message: inviteMsg,
      });
      if (res.data.success) {
        fetchCandidateMatches();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send invitation.');
    }
  };

  if (loading) return <LoadingSpinner message="Loading project workspace..." />;
  if (!project) return <EmptyState title="Project Not Found" description="This project may have been removed or does not exist." />;

  const isOwner = project.isOwner || isAdmin;
  const isMember = project.isMember;
  const currentTeamSize = project.current_team_size || 1;
  const maxTeamSize = project.required_team_size || 1;
  const isFull = currentTeamSize >= maxTeamSize;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Banner: Project Title, Category, and Controls */}
      <div className="tf-card p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CategoryBadge category={project.category} />
            <StatusBadge status={project.status} />
          </div>

          <div className="flex items-center gap-2">
            {isMember && (
              <Link
                to={`/projects/${project.id}/tasks`}
                className="btn-primary text-xs px-3.5 py-1.5 flex items-center gap-1.5 shadow-sm"
              >
                <KanbanSquare className="w-4 h-4" />
                Kanban Task Board
              </Link>
            )}

            {isOwner && (
              <Link
                to={`/projects/${project.id}/edit`}
                className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1"
              >
                <Edit className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                Edit Project
              </Link>
            )}
          </div>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {project.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mt-2">
            <span className="flex items-center gap-1">
              <UserCheck className="w-4 h-4 text-primary-600 dark:text-primary-400" />
              Lead:{' '}
              {project.owner_id ? (
                <Link
                  to={`/profile/${project.owner_id}`}
                  className="font-bold text-slate-800 dark:text-slate-200 hover:text-primary-600 dark:hover:text-primary-400 transition-colors ml-1 hover:underline"
                  title={`View ${project.owner_name}'s profile`}
                >
                  {project.owner_name}
                </Link>
              ) : (
                <strong className="text-slate-800 dark:text-slate-200 ml-1">{project.owner_name}</strong>
              )}{' '}
              ({project.owner_department || 'Student'})
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4 text-slate-400" />
              Posted on {new Date(project.created_at).toLocaleDateString()}
            </span>
            {project.repo_url && (
              <a
                href={project.repo_url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 font-medium"
              >
                <Github className="w-4 h-4" />
                Source Repository
              </a>
            )}
          </div>
        </div>

        {/* Team Capacity Progress Bar */}
        <div className="pt-2">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-slate-600 dark:text-slate-300 font-semibold flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              Team Roster Capacity
            </span>
            <span className={`font-bold ${isFull ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}`}>
              {currentTeamSize} / {maxTeamSize} Members {isFull && '(Full)'}
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isFull ? 'bg-amber-500' : 'bg-primary-600'
              }`}
              style={{ width: `${Math.min(100, (currentTeamSize / maxTeamSize) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Owner Control Tabs (Overview / Applications / Candidates) */}
      {isOwner && (
        <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 text-sm font-semibold">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-3 transition-colors ${
              activeTab === 'overview'
                ? 'text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400 font-bold'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Project Overview
          </button>
          <button
            onClick={() => setActiveTab('applications')}
            className={`pb-3 transition-colors flex items-center gap-2 ${
              activeTab === 'applications'
                ? 'text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400 font-bold'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Review Applications
            {applications.filter(a => a.status === 'pending').length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-primary-100 dark:bg-primary-900/60 text-primary-700 dark:text-primary-300 text-xs">
                {applications.filter(a => a.status === 'pending').length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('candidates')}
            className={`pb-3 transition-colors flex items-center gap-1.5 ${
              activeTab === 'candidates'
                ? 'text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400 font-bold'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-4 h-4 text-primary-600 dark:text-primary-400" />
            Candidate Discovery
          </button>
        </div>
      )}

      {/* Tab 1: Project Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Description & Required Skills */}
          <div className="lg:col-span-2 space-y-6">
            <div className="tf-card p-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">Project Description & Scope</h3>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {project.description}
              </p>
            </div>

            <div className="tf-card p-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">Target Technical Competencies</h3>
              <div className="flex flex-wrap gap-2">
                {project.skills && project.skills.length > 0 ? (
                  project.skills.map((s) => (
                    <SkillTag key={s.id || s.name} name={s.name} />
                  ))
                ) : (
                  <span className="text-xs text-slate-400 dark:text-slate-500">All student skillsets welcome</span>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Team Roster & Apply CTA */}
          <div className="space-y-6">
            {/* Join Project CTA card (if not owner and not member) */}
            {!isMember && (
              <div className="tf-card p-6 bg-gradient-to-br from-primary-50/50 to-white dark:from-primary-950/30 dark:to-slate-900 border-primary-200 dark:border-primary-900/60">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Interested in Collaborating?</h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
                  {isFull
                    ? 'This team has currently filled all allocated positions.'
                    : 'Submit your statement of interest and showcase how your skills fit this team.'}
                </p>

                {project.userApplication ? (
                  <div className="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-xs flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300 font-medium flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-500" />
                      Application Status:
                    </span>
                    <StatusBadge status={project.userApplication.status} />
                  </div>
                ) : (
                  <button
                    disabled={isFull || !isAuthenticated}
                    onClick={() => {
                      if (!isAuthenticated) navigate('/login');
                      else setApplyModalOpen(true);
                    }}
                    className="w-full btn-primary text-xs py-2.5 flex items-center justify-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {isFull ? 'Team Capacity Reached' : 'Apply to Join Team'}
                  </button>
                )}
              </div>
            )}

            {/* Team Members Roster */}
            <div className="tf-card p-6">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center justify-between">
                <span>Team Members ({project.members?.length || 1})</span>
                <Users className="w-4 h-4 text-slate-400 dark:text-slate-500" />
              </h4>

              <div className="space-y-3">
                {project.members?.map((member) => (
                  <Link
                    key={member.user_id}
                    to={`/profile/${member.user_id}`}
                    id={`team-member-item-${member.user_id}`}
                    className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/80 hover:bg-primary-50/70 dark:hover:bg-slate-800 border border-slate-200/50 dark:border-slate-700/50 hover:border-primary-300 dark:hover:border-primary-700/70 rounded-lg text-xs transition-all group focus:outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer shadow-2xs hover:shadow-xs"
                    title={`View ${member.name}'s profile`}
                    aria-label={`View ${member.name}'s student profile`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-slate-700 dark:bg-slate-600 text-white flex items-center justify-center font-bold text-xs shrink-0 group-hover:bg-primary-600 dark:group-hover:bg-primary-500 transition-colors shadow-2xs">
                        {member.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 dark:text-white block truncate max-w-[130px] group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                          {member.name}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                          {member.department || 'Student'}
                        </span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-semibold text-[11px] shrink-0 group-hover:border-primary-300 dark:group-hover:border-primary-600 transition-colors">
                      {member.member_role}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Owner - Applications Review */}
      {isOwner && activeTab === 'applications' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Applicant Submissions</h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Capacity: {currentTeamSize} of {maxTeamSize} accepted
            </span>
          </div>

          {loadingApps ? (
            <LoadingSpinner message="Loading applications..." />
          ) : applications.length === 0 ? (
            <EmptyState
              title="No applications received yet"
              description="Candidates who apply to your project will appear here for review."
            />
          ) : (
            <div className="space-y-4">
              {applications.map((app) => (
                <div key={app.id} className="tf-card p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{app.applicant_name}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {app.department || 'Student'} • {app.study_year || 'Undergraduate'} • {app.applicant_email}
                      </p>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>

                  {app.message && (
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-lg text-xs text-slate-700 dark:text-slate-300 italic border border-slate-100 dark:border-slate-750">
                      "{app.message}"
                    </div>
                  )}

                  {/* Applicant skills */}
                  <div>
                    <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                      Applicant Skills:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {app.skills && app.skills.map((s) => (
                        <SkillTag key={s.id || s.name} name={s.name} />
                      ))}
                    </div>
                  </div>

                  {/* Actions if pending */}
                  {app.status === 'pending' && (
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        onClick={() => handleApplicationStatus(app.id, 'rejected')}
                        className="btn-secondary text-xs py-1.5 px-3 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900/60"
                      >
                        <XCircle className="w-3.5 h-3.5 mr-1 text-rose-500 inline" />
                        Decline
                      </button>
                      <button
                        disabled={isFull}
                        onClick={() => handleApplicationStatus(app.id, 'accepted', 'Teammate')}
                        className="btn-primary text-xs py-1.5 px-4 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1 inline" />
                        {isFull ? 'Team Full' : 'Accept & Add to Team'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Owner - Candidate Discovery Engine */}
      {isOwner && activeTab === 'candidates' && (
        <div className="space-y-4">
          <div className="bg-primary-50/60 dark:bg-primary-950/40 border border-primary-200 dark:border-primary-900/60 p-4 rounded-xl text-xs text-primary-900 dark:text-primary-200 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-primary-600 dark:text-primary-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Explainable Skill-Matching Candidate Discovery</p>
              <p className="text-primary-800 dark:text-primary-300 mt-0.5">
                Eligible students across campus scored by overlap against your required skills ({project.skills?.map(s => s.name).join(', ') || 'Any'}).
              </p>
            </div>
          </div>

          {loadingCandidates ? (
            <LoadingSpinner message="Running matching algorithm across candidate pool..." />
          ) : candidates.length === 0 ? (
            <EmptyState
              title="No eligible candidates found"
              description="All students matching requirements may already be in your team."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {candidates.map((candidate) => (
                <CandidateCard
                  key={candidate.id}
                  candidate={candidate}
                  onInvite={handleInviteCandidate}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Application Submission Modal */}
      <Modal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        title={`Apply to "${project.title}"`}
      >
        <form onSubmit={handleApply} className="space-y-4">
          {appAlert && (
            <div className={`p-3 rounded-lg text-xs font-semibold ${
              appAlert.type === 'success' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
            }`}>
              {appAlert.text}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Statement of Interest / Personal Note
            </label>
            <textarea
              required
              rows={4}
              value={applyMessage}
              onChange={(e) => setApplyMessage(e.target.value)}
              placeholder="Introduce yourself, mention which parts of the project you'd like to work on, and highlight your technical experience..."
              className="tf-textarea p-3 text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setApplyModalOpen(false)}
              className="btn-secondary text-xs px-3 py-1.5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingApp}
              className="btn-primary text-xs px-4 py-1.5"
            >
              {submittingApp ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import ProjectCard from '../components/cards/ProjectCard';
import { CategoryBadge, StatusBadge } from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import { FolderGit2, Plus, Users, KanbanSquare, Sparkles, Send } from 'lucide-react';

export default function MyProjectsPage() {
  const [ownedProjects, setOwnedProjects] = useState([]);
  const [joinedProjects, setJoinedProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('owned'); // 'owned' | 'joined'

  useEffect(() => {
    fetchMyProjects();
  }, []);

  const fetchMyProjects = async () => {
    setLoading(true);
    try {
      const res = await api.get('/projects/user/my-projects');
      if (res.data.success) {
        setOwnedProjects(res.data.ownedProjects);
        setJoinedProjects(res.data.joinedProjects);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading your project workspaces..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <FolderGit2 className="w-6 h-6 text-primary-600 dark:text-primary-400" />
            My Project Workspaces
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage your project squads, review applications, and coordinate Kanban sprints
          </p>
        </div>

        <Link to="/projects/create" className="btn-primary text-xs px-4 py-2 flex items-center gap-1.5 self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          Create New Project
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 text-sm font-semibold">
        <button
          onClick={() => setActiveTab('owned')}
          className={`pb-3 transition-colors flex items-center gap-2 ${
            activeTab === 'owned'
              ? 'text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400 font-bold'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Projects I Lead
          <span className="px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium">
            {ownedProjects.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('joined')}
          className={`pb-3 transition-colors flex items-center gap-2 ${
            activeTab === 'joined'
              ? 'text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400 font-bold'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Teams I've Joined
          <span className="px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium">
            {joinedProjects.length}
          </span>
        </button>
      </div>

      {/* Tab Content: Owned */}
      {activeTab === 'owned' && (
        <div>
          {ownedProjects.length === 0 ? (
            <EmptyState
              title="You haven't created any projects yet"
              description="Post a project to recruit teammates and coordinate development."
              actionText="Create Project"
              onAction={() => window.location.href = '/projects/create'}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {ownedProjects.map((project) => (
                <div key={project.id} className="tf-card flex flex-col justify-between p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <CategoryBadge category={project.category} />
                      <StatusBadge status={project.status} />
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {project.current_team_size || 1}/{project.required_team_size || 1} members
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-1 mb-1">
                      {project.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {project.description}
                    </p>
                  </div>

                  {/* Owner quick action controls */}
                  <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <Link
                      to={`/projects/${project.id}/tasks`}
                      className="btn-primary text-xs py-1.5 flex items-center justify-center gap-1 shadow-xs"
                    >
                      <KanbanSquare className="w-3.5 h-3.5" />
                      Kanban Board
                    </Link>
                    <Link
                      to={`/projects/${project.id}`}
                      className="btn-secondary text-xs py-1.5 flex items-center justify-center gap-1 shadow-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                      Find Teammates
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab Content: Joined */}
      {activeTab === 'joined' && (
        <div>
          {joinedProjects.length === 0 ? (
            <EmptyState
              title="You haven't joined any project teams yet"
              description="Explore open projects and discover opportunities matching your skill competencies."
              actionText="Browse Projects"
              onAction={() => window.location.href = '/projects'}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {joinedProjects.map((project) => (
                <div key={project.id} className="tf-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                      {project.member_role || 'Teammate'}
                    </span>
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                      Joined {new Date(project.joined_at).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-1">
                    {project.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {project.description}
                  </p>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      Lead: <strong className="text-slate-800 dark:text-slate-200">{project.owner_name}</strong>
                    </span>
                    <Link
                      to={`/projects/${project.id}/tasks`}
                      className="btn-primary text-xs py-1 px-3 flex items-center gap-1"
                    >
                      <KanbanSquare className="w-3.5 h-3.5" />
                      Tasks
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import ProjectCard from '../components/cards/ProjectCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import {
  FolderGit2,
  Mail,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Plus,
  KanbanSquare,
  Calendar,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
} from 'recharts';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await api.get('/dashboard/stats');
      if (res.data.success) {
        setData(res.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load dashboard analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner message="Calculating dashboard statistics..." />;

  const stats = data?.stats || {};
  const taskDistribution = data?.taskDistribution || [];
  const recentProjects = data?.recentProjects || [];
  const upcomingDeadlines = data?.upcomingDeadlines || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-primary-950 via-slate-900 to-slate-900 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl border border-slate-750/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 periodic-glow">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-500/20 border border-primary-500/30 text-primary-300 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Student Collaboration Hub</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-sm text-slate-300 dark:text-slate-400 mt-1 max-w-xl">
            {user?.department || 'Student'} • {user?.study_year || 'Undergraduate'} • {user?.skills?.length || 0} registered skills
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/recommendations" className="text-xs px-4 py-2.5 flex items-center gap-1.5 font-semibold rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all">
            <Sparkles className="w-4 h-4 text-primary-300" />
            Skill Matches
          </Link>
          <Link to="/projects/create" className="btn-primary text-xs px-4 py-2.5 flex items-center gap-1.5 shadow-md periodic-glow-btn">
            <Plus className="w-4 h-4" />
            New Project
          </Link>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Metric 1 */}
        <div className="tf-card p-4">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Projects</span>
            <FolderGit2 className="w-4 h-4 text-primary-600 dark:text-primary-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.totalProjects}</p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{stats.ownedProjects} lead, {stats.joinedProjects} joined</p>
        </div>

        {/* Metric 2 */}
        <div className="tf-card p-4">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Invitations</span>
            <Mail className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.pendingInvitations}</p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Pending responses</p>
        </div>

        {/* Metric 3 */}
        <div className="tf-card p-4">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Assigned</span>
            <KanbanSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.assignedTasks}</p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Active sprint tasks</p>
        </div>

        {/* Metric 4 */}
        <div className="tf-card p-4">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Completed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.completedTasks}</p>
          <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">{stats.completionPercentage}% completion rate</p>
        </div>

        {/* Metric 5 */}
        <div className="tf-card p-4">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Overdue</span>
            <AlertTriangle className="w-4 h-4 text-rose-500 dark:text-rose-400" />
          </div>
          <p className={`text-2xl font-bold ${stats.overdueTasks > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
            {stats.overdueTasks}
          </p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Requires attention</p>
        </div>

        {/* Metric 6 */}
        <div className="tf-card p-4">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Applications</span>
            <Clock className="w-4 h-4 text-amber-500 dark:text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.pendingApplications}</p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Pending decisions</p>
        </div>
      </div>

      {/* Visual Analytics & Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recharts Analytics Panel */}
        <div className="lg:col-span-2 tf-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Sprint Task Distribution</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Live breakdown of tasks assigned across your project workflows</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-700 dark:text-slate-200">
              Total: {stats.assignedTasks}
            </span>
          </div>

          {stats.assignedTasks === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-6 bg-slate-50 dark:bg-slate-850 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
              <KanbanSquare className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-2" />
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">No tasks currently assigned to you</p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 max-w-xs">
                Join a project or create new tasks on your project's Kanban board to track sprint velocity.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={taskDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={4}
                    >
                      {taskDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        color: '#f8fafc',
                        fontSize: '12px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-3">
                {taskDistribution.map((item) => (
                  <div key={item.name} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="font-medium text-slate-700 dark:text-slate-200">{item.name}</span>
                    </div>
                    <span className="font-bold text-slate-900 dark:text-white">{item.value} tasks</span>
                  </div>
                ))}

                {/* Progress bar */}
                <div className="pt-2">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Task Velocity</span>
                    <span className="text-slate-900 dark:text-white font-bold">{stats.completionPercentage}% Done</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${stats.completionPercentage}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Upcoming Deadlines Panel */}
        <div className="tf-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                Upcoming Deadlines
              </h3>
            </div>

            {upcomingDeadlines.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400 dark:text-slate-500">
                No upcoming deadlines on your assigned tasks.
              </div>
            ) : (
              <div className="space-y-2.5">
                {upcomingDeadlines.map((task) => (
                  <div
                    key={task.id}
                    className={`p-3 rounded-lg border text-xs flex flex-col justify-between transition-colors ${
                      task.is_overdue
                        ? 'bg-rose-50/60 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60 text-rose-900 dark:text-rose-200'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/60 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold truncate">{task.title}</span>
                      {task.is_overdue && (
                        <span className="px-1.5 py-0.2 rounded bg-rose-200 dark:bg-rose-900/80 text-rose-800 dark:text-rose-200 text-[9px] font-bold">
                          OVERDUE
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="truncate">{task.project_title}</span>
                      <span>{new Date(task.due_date).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/my-projects"
            className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 flex items-center justify-between"
          >
            <span>Open Kanban Task Boards</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Recent Projects Workspace Strip */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Your Active Project Workspaces</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Quick access to projects you lead or collaborate on</p>
          </div>
          <Link to="/my-projects" className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300">
            View All ({stats.totalProjects})
          </Link>
        </div>

        {recentProjects.length === 0 ? (
          <div className="tf-card p-8 text-center bg-slate-50 dark:bg-slate-850">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">You haven't joined or created any projects yet</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Discover exciting initiatives or post your own academic project.</p>
            <div className="flex items-center justify-center gap-3">
              <Link to="/projects" className="btn-secondary text-xs">Browse Open Projects</Link>
              <Link to="/projects/create" className="btn-primary text-xs">Create Project</Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentProjects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

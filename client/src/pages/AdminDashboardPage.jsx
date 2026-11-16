import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { StatusBadge, CategoryBadge, SkillTag } from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import {
  ShieldAlert,
  Users,
  FolderGit2,
  Send,
  KanbanSquare,
  Search,
  CheckCircle,
  AlertTriangle,
  UserCheck,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'users' | 'projects'
  const [userSearch, setUserSearch] = useState('');
  const [projectSearch, setProjectSearch] = useState('');

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, projRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/projects'),
      ]);

      if (statsRes.data.success) {
        setStats(statsRes.data.stats);
        setCategoryBreakdown(statsRes.data.projectsByCategory || []);
      }
      if (usersRes.data.success) setUsers(usersRes.data.users);
      if (projRes.data.success) setProjects(projRes.data.projects);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleToggle = async (userId, currentRole) => {
    const targetRole = currentRole === 'admin' ? 'student' : 'admin';
    if (!window.confirm(`Are you sure you want to change this user's role to ${targetRole}?`)) return;

    try {
      const res = await api.patch(`/admin/users/${userId}/role`, { role: targetRole });
      if (res.data.success) {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: targetRole } : u));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update user role.');
    }
  };

  if (loading) return <LoadingSpinner message="Loading administrative management console..." />;

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
    (u.department && u.department.toLowerCase().includes(userSearch.toLowerCase()))
  );

  const filteredProjects = projects.filter(p =>
    p.title.toLowerCase().includes(projectSearch.toLowerCase()) ||
    p.owner_name.toLowerCase().includes(projectSearch.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl flex items-center justify-between">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-300 text-xs font-semibold mb-2">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Administrator Control Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Campus Collaboration Analytics & Moderation
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Protected endpoint authorized for academic coordinators and platform oversight
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 text-sm font-semibold">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-3 transition-colors ${
            activeTab === 'overview'
              ? 'text-purple-700 dark:text-purple-400 border-b-2 border-purple-700 dark:border-purple-400 font-bold'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Platform Overview
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3 transition-colors flex items-center gap-1.5 ${
            activeTab === 'users'
              ? 'text-purple-700 dark:text-purple-400 border-b-2 border-purple-700 dark:border-purple-400 font-bold'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Manage Users ({users.length})
        </button>
        <button
          onClick={() => setActiveTab('projects')}
          className={`pb-3 transition-colors flex items-center gap-1.5 ${
            activeTab === 'projects'
              ? 'text-purple-700 dark:text-purple-400 border-b-2 border-purple-700 dark:border-purple-400 font-bold'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Moderate Projects ({projects.length})
        </button>
      </div>

      {/* Tab 1: Platform Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Key Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="tf-card p-4">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                Registered Students
              </span>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats?.totalStudents || 0}</p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500">{stats?.totalAdmins || 0} administrators</p>
            </div>

            <div className="tf-card p-4">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <FolderGit2 className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                Active Projects
              </span>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats?.totalProjects || 0}</p>
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">{stats?.openProjects || 0} recruiting</p>
            </div>

            <div className="tf-card p-4">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Send className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Total Applications
              </span>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats?.totalApplications || 0}</p>
              <p className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">{stats?.acceptanceRate || 0}% acceptance rate</p>
            </div>

            <div className="tf-card p-4">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <KanbanSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Tasks Managed
              </span>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats?.totalTasks || 0}</p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500">{stats?.completedTasks || 0} completed</p>
            </div>
          </div>

          {/* Category Distribution Chart */}
          <div className="tf-card p-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">Projects by Academic Category</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Distribution of capstones, hackathons, and research squads</p>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryBreakdown}>
                  <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      borderColor: '#334155',
                      borderRadius: '0.5rem',
                      color: '#f8fafc',
                      fontSize: '12px'
                    }}
                  />
                  <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Users Management Table */}
      {activeTab === 'users' && (
        <div className="tf-card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by student name, email, or department..."
                className="tf-input pl-9 pr-3 py-1.5 text-xs"
              />
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-2" />
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Showing {filteredUsers.length} users</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 font-semibold uppercase text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="p-3">User</th>
                  <th className="p-3">Department & Year</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Skills Registered</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                    <td className="p-3">
                      <div className="font-bold text-slate-900 dark:text-white">{u.name}</div>
                      <div className="text-slate-400 dark:text-slate-500 text-[11px]">{u.email}</div>
                    </td>
                    <td className="p-3">
                      <div>{u.department || 'Not specified'}</div>
                      <div className="text-slate-400 dark:text-slate-500 text-[11px]">{u.study_year || 'Undergraduate'}</div>
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        u.role === 'admin' ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300' : 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      }`}>
                        {u.role.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {u.skills?.slice(0, 3).map(s => (
                          <span key={s.id || s.name} className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px]">
                            {s.name}
                          </span>
                        ))}
                        {u.skills?.length > 3 && (
                          <span className="text-[10px] text-slate-400 dark:text-slate-500">+{u.skills.length - 3}</span>
                        )}
                      </div>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => handleRoleToggle(u.id, u.role)}
                        className="btn-secondary text-[11px] py-1 px-2.5"
                      >
                        {u.role === 'admin' ? 'Demote to Student' : 'Promote to Admin'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Projects Moderation Table */}
      {activeTab === 'projects' && (
        <div className="tf-card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <input
                type="text"
                value={projectSearch}
                onChange={(e) => setProjectSearch(e.target.value)}
                placeholder="Search projects by title or lead..."
                className="tf-input pl-9 pr-3 py-1.5 text-xs"
              />
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-2" />
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Showing {filteredProjects.length} projects</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 font-semibold uppercase text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="p-3">Project Title</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Owner / Lead</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Team Size</th>
                  <th className="p-3 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredProjects.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                    <td className="p-3 font-bold text-slate-900 dark:text-white">
                      {p.title}
                    </td>
                    <td className="p-3">
                      <CategoryBadge category={p.category} />
                    </td>
                    <td className="p-3">
                      <div className="text-slate-900 dark:text-slate-200">{p.owner_name}</div>
                      <div className="text-slate-400 dark:text-slate-500 text-[11px]">{p.owner_email}</div>
                    </td>
                    <td className="p-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="p-3">
                      {p.current_team_size || 1} / {p.required_team_size} members
                    </td>
                    <td className="p-3 text-right">
                      <a
                        href={`/projects/${p.id}`}
                        className="text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 font-semibold text-xs"
                      >
                        View ➔
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

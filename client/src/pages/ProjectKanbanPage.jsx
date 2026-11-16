import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { PriorityBadge } from '../components/common/Badge';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import {
  KanbanSquare,
  Plus,
  ArrowLeft,
  Calendar,
  AlertTriangle,
  User,
  Trash2,
  Edit2,
  ArrowRight,
  ArrowLeft as ArrowLeftIcon,
  Search,
  Lock,
  Play,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Check,
  Clock,
} from 'lucide-react';

export default function ProjectKanbanPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const highlightedTaskId = searchParams.get('taskId');
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  // Status transition loading state to prevent rapid duplicate clicks
  const [transitioningTaskId, setTransitioningTaskId] = useState(null);

  // Filters & Search
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [assigneeFilter, setAssigneeFilter] = useState('All');

  // Drag and drop state
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  // Task Modal state
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'Medium',
    status: 'To Do',
    assigned_to: '',
    due_date: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState(null);

  useEffect(() => {
    fetchKanbanData();
  }, [id]);

  const fetchKanbanData = async () => {
    setLoading(true);
    setAccessDenied(false);
    setErrorMessage(null);
    try {
      const [projRes, tasksRes, membersRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/tasks/projects/${id}`),
        api.get(`/teams/projects/${id}/members`),
      ]);

      if (projRes.data.success) setProject(projRes.data.project);
      if (tasksRes.data.success) setTasks(tasksRes.data.tasks);
      if (membersRes.data.success) setMembers(membersRes.data.members);
    } catch (err) {
      if (err.response?.status === 403) {
        setAccessDenied(true);
      } else {
        setErrorMessage(err.response?.data?.message || 'Unable to load project sprint board.');
      }
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = (defaultStatus = 'To Do') => {
    setEditingTask(null);
    setTaskForm({
      title: '',
      description: '',
      priority: 'Medium',
      status: defaultStatus,
      assigned_to: '',
      due_date: '',
    });
    setModalError(null);
    setTaskModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setTaskForm({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      status: task.status,
      assigned_to: task.assigned_to || '',
      due_date: task.due_date ? task.due_date.split('T')[0] : '',
    });
    setModalError(null);
    setTaskModalOpen(true);
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setModalError(null);

    try {
      const payload = {
        project_id: parseInt(id, 10),
        title: taskForm.title.trim(),
        description: taskForm.description ? taskForm.description.trim() : null,
        priority: taskForm.priority,
        status: taskForm.status,
        assigned_to: taskForm.assigned_to ? parseInt(taskForm.assigned_to, 10) : null,
        due_date: taskForm.due_date || null,
      };

      if (editingTask) {
        const res = await api.put(`/tasks/${editingTask.id}`, payload);
        if (res.data.success && res.data.task) {
          setTasks(prev => prev.map(t => (t.id === editingTask.id ? res.data.task : t)));
        }
      } else {
        const res = await api.post('/tasks', payload);
        if (res.data.success && res.data.task) {
          setTasks(prev => [res.data.task, ...prev]);
        }
      }

      setTaskModalOpen(false);
    } catch (err) {
      setModalError(err.response?.data?.message || 'Failed to save task.');
    } finally {
      setSubmitting(false);
    }
  };

  // Explicit status transition handler (Accept/Start, Complete, Reopen, Move)
  const handleStatusMove = async (task, targetStatus) => {
    if (task.status === targetStatus || transitioningTaskId === task.id) return;

    setTransitioningTaskId(task.id);

    try {
      const res = await api.put(`/tasks/${task.id}`, { status: targetStatus });
      if (res.data.success && res.data.task) {
        // Update task and trigger column count recalculation on database success
        setTasks(prev => prev.map(t => (t.id === task.id ? res.data.task : t)));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to transition task status.');
    } finally {
      setTransitioningTaskId(null);
    }
  };

  // Drag and drop handlers
  const handleDragStart = (e, taskId) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData('text/plain', String(taskId));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, columnKey) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== columnKey) {
      setDragOverColumn(columnKey);
    }
  };

  const handleDragLeave = (e, columnKey) => {
    if (dragOverColumn === columnKey) {
      setDragOverColumn(null);
    }
  };

  const handleDrop = async (e, targetStatus) => {
    e.preventDefault();
    setDragOverColumn(null);
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    if (!taskId) return;

    const task = tasks.find(t => String(t.id) === String(taskId));
    if (task && task.status !== targetStatus) {
      await handleStatusMove(task, targetStatus);
    }
    setDraggedTaskId(null);
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this sprint task?')) return;
    try {
      setTasks(prev => prev.filter(t => t.id !== taskId));
      await api.delete(`/tasks/${taskId}`);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete task.');
      fetchKanbanData();
    }
  };

  if (loading) return <LoadingSpinner message="Loading team sprint board..." />;

  // Unauthorized access warning
  if (accessDenied) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-14 h-14 bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center mx-auto border border-amber-200 dark:border-amber-800">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Sprint Board Access Restricted
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
          Sprint task management is private to accepted project collaborators. You are currently viewing this project as an outside student.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link to={`/projects/${id}`} className="btn-primary text-xs px-4 py-2">
            View Project Overview & Apply
          </Link>
          <Link to="/projects" className="btn-secondary text-xs px-4 py-2">
            Browse Other Projects
          </Link>
        </div>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 bg-rose-100 dark:bg-rose-950/60 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Unable to Load Tasks</h2>
        <p className="text-xs text-slate-500">{errorMessage}</p>
        <button onClick={fetchKanbanData} className="btn-primary text-xs px-4 py-2">
          Retry
        </button>
      </div>
    );
  }

  const columns = [
    {
      key: 'To Do',
      title: 'To Do',
      headerColor: 'text-sky-600 dark:text-sky-400',
      badgeColor: 'bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300',
      dot: 'bg-sky-500',
      description: 'Backlog sprint items waiting to be accepted or started',
    },
    {
      key: 'In Progress',
      title: 'In Progress',
      headerColor: 'text-amber-600 dark:text-amber-400',
      badgeColor: 'bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300',
      dot: 'bg-amber-500',
      description: 'Tasks currently actively worked on by team members',
    },
    {
      key: 'Completed',
      title: 'Completed',
      headerColor: 'text-emerald-600 dark:text-emerald-400',
      badgeColor: 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300',
      dot: 'bg-emerald-500',
      description: 'Finished sprint deliverables with verified completion dates',
    },
  ];

  const filteredTasks = tasks.filter(t => {
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchTitle = t.title.toLowerCase().includes(q);
      const matchDesc = t.description && t.description.toLowerCase().includes(q);
      const matchAssignee = t.assignee_name && t.assignee_name.toLowerCase().includes(q);
      if (!matchTitle && !matchDesc && !matchAssignee) return false;
    }
    if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
    if (assigneeFilter !== 'All') {
      if (assigneeFilter === 'unassigned' && t.assigned_to) return false;
      if (assigneeFilter !== 'unassigned' && String(t.assigned_to) !== assigneeFilter) return false;
    }
    return true;
  });

  const isProjectOwner = project?.owner_id === user?.id || isAdmin;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to={`/projects/${id}`}
            className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-2xs"
            title="Back to Project Overview"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <KanbanSquare className="w-6 h-6 text-primary-600 dark:text-primary-400" />
              {project?.title || 'Project'} — Sprint Board
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Assigned collaborators can start and complete tasks directly. Drag cards or use explicit workflow controls.
            </p>
          </div>
        </div>

        <button
          id="add-sprint-task-btn"
          onClick={() => openCreateModal('To Do')}
          className="btn-primary text-xs px-4 py-2.5 flex items-center gap-1.5 self-start sm:self-auto shadow-sm periodic-glow-btn"
        >
          <Plus className="w-4 h-4" />
          Add Sprint Task
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="tf-card p-3.5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          {/* Keyword Search */}
          <div className="relative flex-1 min-w-[180px] max-w-sm">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter tasks by title or assignee..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-850 text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-primary-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
          </div>

          {/* Priority filter */}
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-400 dark:text-slate-500 uppercase text-[10px]">Priority:</span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="p-1.5 border border-slate-300 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-850 text-slate-700 dark:text-slate-200"
            >
              <option value="All">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          {/* Assignee filter */}
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-400 dark:text-slate-500 uppercase text-[10px]">Assignee:</span>
            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="p-1.5 border border-slate-300 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-850 text-slate-700 dark:text-slate-200"
            >
              <option value="All">All Members</option>
              <option value="unassigned">Unassigned</option>
              {members.map(m => (
                <option key={m.user_id} value={String(m.user_id)}>{m.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-slate-500 dark:text-slate-400 font-medium text-xs">
          Showing <span className="font-bold text-slate-900 dark:text-white">{filteredTasks.length}</span> of {tasks.length} tasks
        </div>
      </div>

      {/* 3-Column Kanban Board Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {columns.map((col) => {
          const colTasks = filteredTasks.filter(t => t.status === col.key);
          const isOver = dragOverColumn === col.key;

          return (
            <div
              key={col.key}
              onDragOver={(e) => handleDragOver(e, col.key)}
              onDragLeave={(e) => handleDragLeave(e, col.key)}
              onDrop={(e) => handleDrop(e, col.key)}
              className={`flex flex-col bg-slate-100/70 dark:bg-slate-900/60 rounded-2xl p-4 border transition-all min-h-[540px] ${
                isOver
                  ? 'border-primary-500 ring-2 ring-primary-500/20 bg-primary-50/20 dark:bg-primary-950/20'
                  : 'border-slate-200/80 dark:border-slate-800'
              }`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${col.dot}`} />
                  <h3 className={`text-sm font-bold ${col.headerColor}`}>{col.title}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold border border-slate-200 dark:border-slate-700 ${col.badgeColor}`}>
                    {colTasks.length}
                  </span>
                </div>

                <button
                  onClick={() => openCreateModal(col.key)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                  title={`Add task to ${col.title}`}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Task Cards Column */}
              <div className="flex-1 space-y-3 overflow-y-auto">
                {colTasks.length === 0 ? (
                  <div className="h-40 flex flex-col items-center justify-center text-center text-xs text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-4">
                    <p className="font-medium">No tasks in {col.title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{col.description}</p>
                    <button
                      onClick={() => openCreateModal(col.key)}
                      className="mt-3 text-primary-600 dark:text-primary-400 hover:underline font-semibold"
                    >
                      + Create task
                    </button>
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const isAssignee = task.assigned_to === user?.id;
                    const canAct = isProjectOwner || isAssignee;
                    const isHighlighted = highlightedTaskId && String(task.id) === String(highlightedTaskId);
                    const isTransitioning = transitioningTaskId === task.id;

                    const assigneeInitials = task.assignee_name
                      ? task.assignee_name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
                      : null;

                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task.id)}
                        className={`tf-task-card p-4 space-y-3 group cursor-grab active:cursor-grabbing transition-all ${
                          isHighlighted
                            ? 'ring-2 ring-primary-500 shadow-md border-primary-400 dark:border-primary-500'
                            : ''
                        }`}
                      >
                        {/* Top: Priority, Assignee Chip & Top Controls */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <PriorityBadge priority={task.priority} />
                            {isAssignee && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary-100 text-primary-700 dark:bg-primary-950/80 dark:text-primary-300 border border-primary-200 dark:border-primary-800">
                                You
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                            {/* Edit: Available to Lead or Assignee */}
                            {(isProjectOwner || isAssignee) && (
                              <button
                                onClick={() => openEditModal(task)}
                                className="p-1 rounded text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                title="Edit Task"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Delete: Available to Lead or Creator */}
                            {(isProjectOwner || task.created_by === user?.id) && (
                              <button
                                onClick={() => handleDeleteTask(task.id)}
                                className="p-1 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                title="Delete Task"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Title & Description */}
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                            {task.title}
                          </h4>
                          {task.description && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                              {task.description}
                            </p>
                          )}
                        </div>

                        {/* Due Date & Overdue Indicator */}
                        {task.due_date && (
                          <div className={`flex items-center gap-1 text-[11px] font-medium ${
                            task.is_overdue
                              ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 px-2 py-0.5 rounded border border-rose-200 dark:border-rose-900 inline-flex'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}>
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Due: {new Date(task.due_date).toLocaleDateString()}</span>
                            {task.is_overdue && <span className="font-bold ml-1">(OVERDUE)</span>}
                          </div>
                        )}

                        {/* PHASE 3: Explicit Action Controls for Task Workflow */}
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                          {/* 1. In 'To Do' column: Explicit 'Accept / Start Task' Action */}
                          {col.key === 'To Do' && (
                            <div className="flex items-center justify-between gap-2">
                              {canAct ? (
                                <button
                                  id={`accept-task-btn-${task.id}`}
                                  type="button"
                                  disabled={isTransitioning}
                                  onClick={() => handleStatusMove(task, 'In Progress')}
                                  className="w-full btn-primary text-xs py-1.5 px-3 flex items-center justify-center gap-1.5 shadow-sm"
                                  title="Accept and move task to In Progress"
                                >
                                  <Play className="w-3 h-3 fill-current" />
                                  <span>{isTransitioning ? 'Starting...' : 'Accept / Start Task'}</span>
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-400 italic">
                                  Awaiting assignee action
                                </span>
                              )}
                            </div>
                          )}

                          {/* 2. In 'In Progress' column: Explicit 'Complete Task' Action */}
                          {col.key === 'In Progress' && (
                            <div className="flex items-center justify-between gap-2">
                              {canAct ? (
                                <div className="flex items-center gap-2 w-full">
                                  <button
                                    id={`complete-task-btn-${task.id}`}
                                    type="button"
                                    disabled={isTransitioning}
                                    onClick={() => handleStatusMove(task, 'Completed')}
                                    className="flex-1 btn-success text-xs py-1.5 px-3 flex items-center justify-center gap-1.5"
                                    title="Mark task as Completed"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>{isTransitioning ? 'Completing...' : 'Complete Task'}</span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isTransitioning}
                                    onClick={() => handleStatusMove(task, 'To Do')}
                                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    title="Move back to To Do"
                                  >
                                    <ArrowLeftIcon className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400 italic">
                                  In progress by collaborator
                                </span>
                              )}
                            </div>
                          )}

                          {/* 3. In 'Completed' column: Completed Badge and Reopen Action */}
                          {col.key === 'Completed' && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{task.completed_at ? `Done ${new Date(task.completed_at).toLocaleDateString()}` : 'Completed'}</span>
                              </span>

                              {canAct && (
                                <button
                                  id={`reopen-task-btn-${task.id}`}
                                  type="button"
                                  disabled={isTransitioning}
                                  onClick={() => handleStatusMove(task, 'In Progress')}
                                  className="text-[11px] text-slate-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 flex items-center gap-1 font-medium transition-colors"
                                  title="Reopen task and move to In Progress"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>Reopen</span>
                                </button>
                              )}
                            </div>
                          )}

                          {/* Bottom Row: Assignee Avatar & Info */}
                          <div className="flex items-center justify-between text-xs pt-1">
                            <div
                              className="flex items-center gap-1.5"
                              title={task.assignee_name ? `Assigned to: ${task.assignee_name}` : 'Unassigned'}
                            >
                              {assigneeInitials ? (
                                <div className="w-6 h-6 rounded-full bg-primary-700 text-white flex items-center justify-center font-bold text-[10px] shadow-2xs">
                                  {assigneeInitials}
                                </div>
                              ) : (
                                <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center text-[10px]">
                                  <User className="w-3 h-3" />
                                </div>
                              )}
                              <span className="text-[11px] text-slate-600 dark:text-slate-400 truncate max-w-[120px]">
                                {task.assignee_name || 'Unassigned'}
                              </span>
                            </div>

                            {/* Shift arrow buttons */}
                            <div className="flex items-center gap-1">
                              {col.key !== 'To Do' && canAct && (
                                <button
                                  onClick={() => handleStatusMove(task, col.key === 'Completed' ? 'In Progress' : 'To Do')}
                                  disabled={isTransitioning}
                                  className="p-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                                  title="Shift Left"
                                >
                                  <ArrowLeftIcon className="w-3 h-3" />
                                </button>
                              )}
                              {col.key !== 'Completed' && canAct && (
                                <button
                                  onClick={() => handleStatusMove(task, col.key === 'To Do' ? 'In Progress' : 'Completed')}
                                  disabled={isTransitioning}
                                  className="p-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                                  title="Shift Right"
                                >
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Task Modal */}
      <Modal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title={editingTask ? 'Edit Sprint Task' : 'Create Sprint Task'}
      >
        <form onSubmit={handleTaskSubmit} className="space-y-4">
          {modalError && (
            <div className="p-2.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 font-medium rounded-lg">
              {modalError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Task Title *
            </label>
            <input
              id="task-title-input"
              type="text"
              required
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              placeholder="e.g. Implement real-time task notifications"
              className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Task Description
            </label>
            <textarea
              id="task-desc-input"
              rows={3}
              value={taskForm.description}
              onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
              placeholder="Add technical requirements, sprint scope, or acceptance criteria..."
              className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Priority
              </label>
              <select
                id="task-priority-select"
                value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Sprint Column Status
              </label>
              <select
                id="task-status-select"
                value={taskForm.status}
                onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}
                className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="To Do">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Assign to Team Member
              </label>
              <select
                id="task-assignee-select"
                value={taskForm.assigned_to}
                onChange={(e) => setTaskForm({ ...taskForm, assigned_to: e.target.value })}
                className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="">Unassigned</option>
                {members.map(m => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.name} ({m.member_role})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Due Date
              </label>
              <input
                id="task-due-date-input"
                type="date"
                value={taskForm.due_date}
                onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
                className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setTaskModalOpen(false)}
              className="btn-secondary text-xs px-3 py-1.5"
            >
              Cancel
            </button>
            <button
              id="task-submit-btn"
              type="submit"
              disabled={submitting}
              className="btn-primary text-xs px-4 py-1.5"
            >
              {submitting ? 'Saving...' : editingTask ? 'Update Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

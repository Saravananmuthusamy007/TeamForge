import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { SkillTag } from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { Plus, ArrowLeft, Save, FolderGit2 } from 'lucide-react';

export default function ProjectFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Academic',
    required_team_size: 4,
    status: 'open',
    repo_url: '',
  });

  const [skills, setSkills] = useState(['React', 'Node.js']);
  const [skillInput, setSkillInput] = useState('');
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isEditing) {
      fetchProject();
    }
  }, [id]);

  const fetchProject = async () => {
    try {
      const res = await api.get(`/projects/${id}`);
      if (res.data.success) {
        const p = res.data.project;
        setFormData({
          title: p.title,
          description: p.description,
          category: p.category,
          required_team_size: p.required_team_size,
          status: p.status,
          repo_url: p.repo_url || '',
        });
        setSkills(p.skills.map(s => s.name));
      }
    } catch (err) {
      setError('Unable to load project for editing.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddSkill = (skillName) => {
    const trimmed = (skillName || skillInput).trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills(prev => [...prev, trimmed]);
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills(prev => prev.filter(s => s !== skillToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const payload = {
        ...formData,
        required_team_size: parseInt(formData.required_team_size, 10),
        skills,
      };

      let res;
      if (isEditing) {
        res = await api.put(`/projects/${id}`, payload);
      } else {
        res = await api.post('/projects', payload);
      }

      if (res.data.success) {
        const targetId = isEditing ? id : res.data.project.id;
        navigate(`/projects/${targetId}`);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save project.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading project details..." />;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {isEditing ? 'Edit Project Workspace' : 'Create New Student Project'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isEditing ? 'Update requirements and team preferences' : 'Post your academic project, hackathon team, or research squad'}
          </p>
        </div>
      </div>

      <div className="tf-card p-6 sm:p-8">
        {error && (
          <div className="mb-6 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Project Title *
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. Distributed Campus Food Sharing Platform"
              className="tf-input"
            />
          </div>

          {/* Category & Team Size */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Project Category *
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="tf-select"
              >
                <option value="Academic">Academic Capstone</option>
                <option value="Hackathon">Hackathon</option>
                <option value="Research">Research Initiative</option>
                <option value="Internship">Internship / Industry Simulation</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Target Team Size Limit * (including lead)
              </label>
              <input
                type="number"
                required
                min={1}
                max={20}
                value={formData.required_team_size}
                onChange={(e) => setFormData({ ...formData, required_team_size: e.target.value })}
                className="tf-input"
              />
            </div>
          </div>

          {/* Status (if editing) */}
          {isEditing && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Project Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="tf-select"
              >
                <option value="open">Open (Recruiting Teammates)</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          )}

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Project Description & Goals *
            </label>
            <textarea
              required
              rows={5}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Explain the problem statement, target deliverables, architecture, and what roles you need filled..."
              className="tf-textarea"
            />
          </div>

          {/* Repository URL */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Code Repository URL (Optional)
            </label>
            <input
              type="url"
              value={formData.repo_url}
              onChange={(e) => setFormData({ ...formData, repo_url: e.target.value })}
              placeholder="https://github.com/organization/repository"
              className="tf-input"
            />
          </div>

          {/* Required Skills Management */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Required Technical Competencies * (used by matching engine)
            </label>

            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Type skill tag (e.g. React, PostgreSQL, Python)..."
                className="tf-input flex-1 text-xs py-2"
              />
              <button
                type="button"
                onClick={() => handleAddSkill()}
                className="btn-secondary text-xs px-4 py-2 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Skill
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 min-h-[48px]">
              {skills.length === 0 ? (
                <span className="text-xs text-slate-400 dark:text-slate-500 self-center">Add at least one required skill tag</span>
              ) : (
                skills.map((s) => (
                  <SkillTag
                    key={s}
                    name={s}
                    onRemove={() => handleRemoveSkill(s)}
                  />
                ))
              )}
            </div>
          </div>

          {/* Submit CTA */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="btn-secondary text-xs py-2 px-4"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary text-xs py-2 px-5 flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {submitting ? 'Saving Project...' : isEditing ? 'Update Project' : 'Publish Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

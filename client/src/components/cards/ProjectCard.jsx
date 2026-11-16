import React from 'react';
import { Link } from 'react-router-dom';
import { CategoryBadge, StatusBadge, SkillTag } from '../common/Badge';
import { Users, ArrowRight, UserCheck } from 'lucide-react';

export default function ProjectCard({ project, matchPercentage = null }) {
  const currentSize = project.current_team_size || 1;
  const targetSize = project.required_team_size || 1;
  const isFull = currentSize >= targetSize;

  return (
    <div className="tf-card-interactive flex flex-col justify-between p-5 group relative">
      <div>
        {/* Top bar: Category, Status, and Match % if present */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <CategoryBadge category={project.category} />
            <StatusBadge status={project.status} />
          </div>

          {matchPercentage !== null && (
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold ${
              matchPercentage >= 70
                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                : matchPercentage >= 40
                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}>
              {matchPercentage}% Match
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors line-clamp-1 mb-2">
          {project.title}
        </h3>

        {/* Description */}
        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed mb-4">
          {project.description}
        </p>

        {/* Required Skills tags */}
        <div className="mb-4">
          <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
            Required Skills
          </p>
          <div className="flex flex-wrap gap-1">
            {project.skills && project.skills.length > 0 ? (
              project.skills.slice(0, 4).map((skill) => (
                <SkillTag key={skill.id || skill.name} name={skill.name} />
              ))
            ) : (
              <span className="text-xs text-slate-400 dark:text-slate-500">Open to all skillsets</span>
            )}
            {project.skills && project.skills.length > 4 && (
              <span className="text-[10px] text-slate-400 dark:text-slate-500 self-center pl-1">
                +{project.skills.length - 4} more
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Footer Info: Team Size, Owner, and CTA */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1" title="Team Members">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            <span className={`font-medium ${isFull ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-slate-600 dark:text-slate-400'}`}>
              {currentSize}/{targetSize}
            </span>
          </div>

          <div className="flex items-center gap-1 truncate max-w-[120px]" title={`Owner: ${project.owner_name || 'Student'}`}>
            <UserCheck className="w-3.5 h-3.5 text-slate-400" />
            <span className="truncate">{project.owner_name || 'Lead'}</span>
          </div>
        </div>

        <Link
          to={`/projects/${project.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 group-hover:text-primary-700 dark:group-hover:text-primary-300 group-hover:translate-x-0.5 transition-all"
        >
          View Details
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}

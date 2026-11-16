import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { CategoryBadge, StatusBadge, SkillTag } from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import { Sparkles, BrainCircuit, Users, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';

export default function RecommendationsPage() {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState([]);
  const [userSkillCount, setUserSkillCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/recommendations');
      if (res.data.success) {
        setRecommendations(res.data.recommendations);
        setUserSkillCount(res.data.userSkillCount);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner message="Calculating skill-overlap recommendations..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Algorithm Transparency Banner */}
      <div className="bg-gradient-to-r from-primary-900 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-500/20 border border-primary-500/30 text-primary-300 text-xs font-semibold mb-3">
            <BrainCircuit className="w-4 h-4 text-primary-400" />
            <span>Deterministic Rule-Based Matching Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Skill-Matched Project Opportunities
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-2 max-w-2xl leading-relaxed">
            Recommendations calculated by comparing your registered competencies ({userSkillCount} skills) directly with required project technologies. 
            Formula: <code className="bg-slate-800 px-2 py-0.5 rounded text-primary-300">Match % = (Matched Skills / Total Required) × 100</code>.
          </p>
        </div>

        <Link
          to="/profile"
          className="btn-secondary text-xs px-4 py-2 bg-white/10 hover:bg-white/20 text-white border-white/20 whitespace-nowrap self-start md:self-auto"
        >
          Update My Skills
        </Link>
      </div>

      {userSkillCount === 0 && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>You haven't added any skills to your profile yet! Add your programming languages and frameworks to see personalized match scores.</span>
          </div>
          <Link to="/profile" className="btn-primary text-xs py-1 px-3 bg-amber-600 hover:bg-amber-700 shrink-0">
            Add Skills
          </Link>
        </div>
      )}

      {recommendations.length === 0 ? (
        <EmptyState
          title="No open projects eligible for matching"
          description="Check back later or browse all projects on the discovery page."
          actionText="Browse All Projects"
          onAction={() => window.location.href = '/projects'}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recommendations.map((rec) => {
            const matchColor = rec.matchPercentage >= 70
              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
              : rec.matchPercentage >= 40
              ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800'
              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700';

            return (
              <div key={rec.id} className="tf-card-interactive p-6 flex flex-col justify-between space-y-4">
                <div>
                  {/* Top Bar */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <CategoryBadge category={rec.category} />
                    <div className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${matchColor}`}>
                      {rec.matchPercentage}% Overlap
                    </div>
                  </div>

                  {/* Title & Desc */}
                  <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-1 mb-1.5">
                    {rec.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed mb-4">
                    {rec.description}
                  </p>

                  {/* Matched Skills Breakdown */}
                  <div className="space-y-2 mb-3">
                    <div>
                      <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                        Your Matching Skills ({rec.matchedCount}/{rec.totalRequired})
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {rec.matchedSkills && rec.matchedSkills.length > 0 ? (
                          rec.matchedSkills.map(s => (
                            <SkillTag key={s.id || s.name} name={s.name} matched={true} />
                          ))
                        ) : (
                          <span className="text-[11px] text-slate-400 dark:text-slate-500">0 overlapping skills</span>
                        )}
                      </div>
                    </div>

                    {rec.missingSkills && rec.missingSkills.length > 0 && (
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                          Missing Requirements
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {rec.missingSkills.map(s => (
                            <SkillTag key={s.id || s.name} name={s.name} matched={false} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer with Team and CTA */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    <span>{rec.current_team_size}/{rec.required_team_size} members</span>
                  </div>

                  <Link
                    to={`/projects/${rec.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
                  >
                    View & Apply
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Compass,
  Sparkles,
  KanbanSquare,
  Users2,
  ShieldCheck,
  ArrowRight,
  CheckCircle,
  Code2,
  Trophy,
  BrainCircuit,
} from 'lucide-react';

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-24 lg:pt-24 lg:pb-32 bg-gradient-to-b from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-950/60 border border-primary-200 dark:border-primary-800 text-primary-700 dark:text-primary-300 text-xs font-semibold mb-6">
            <Sparkles className="w-4 h-4 text-primary-600 dark:text-primary-400" />
            <span>Explainable Skill-Matched Teammate Discovery</span>
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight max-w-4xl mx-auto leading-tight sm:leading-none mb-6">
            Forge Complementary Teams for <span className="text-primary-600 dark:text-primary-400">Academic & Hackathon</span> Projects
          </h1>

          {/* Subheading */}
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed">
            TeamForge connects university students through transparent skill matching, team recruitment, application tracking, and real-time Kanban collaboration.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to={isAuthenticated ? "/dashboard" : "/register"}
              className="w-full sm:w-auto btn-primary px-8 py-3.5 text-sm font-semibold shadow-lg shadow-primary-500/25 flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-all periodic-glow-btn"
            >
              {isAuthenticated ? "Go to Dashboard" : "Start Collaborating — It's Free"}
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/projects"
              className="w-full sm:w-auto btn-secondary px-8 py-3.5 text-sm font-semibold flex items-center justify-center gap-2"
            >
              <Compass className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              Explore Open Projects
            </Link>
          </div>

          {/* Trust badges */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs font-medium text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-500" />
              <span>Zero Black-Box AI — 100% Explainable Overlap</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-500" />
              <span>PostgreSQL 17 Relational Integrity</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-500" />
              <span>Built-in Kanban Task Management</span>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="py-20 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400 mb-2">Engineered for Students</h2>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Everything You Need to Build High-Impact Teams</p>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-3">From discovering cross-departmental partners to tracking sprint deadlines, TeamForge covers the full project lifecycle.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="tf-card p-6 flex flex-col justify-between hover:border-primary-300 dark:hover:border-primary-500">
              <div>
                <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-5 border border-blue-100 dark:border-blue-900/60">
                  <BrainCircuit className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Explainable Skill Matching</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Deterministic algorithm that compares project requirements with student skills. View exact match percentages, matched competencies, and missing requirements with zero AI hallucinations.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-primary-600 dark:text-primary-400 font-semibold flex items-center gap-1">
                <span>View algorithm details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Feature 2 */}
            <div className="tf-card p-6 flex flex-col justify-between hover:border-primary-300 dark:hover:border-primary-500">
              <div>
                <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-5 border border-purple-100 dark:border-purple-900/60">
                  <KanbanSquare className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Integrated Kanban Boards</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Collaborate smoothly with your accepted teammates. Create tasks, set priorities, assign teammates, track status across To Do, In Progress, and Completed, and flag overdue deadlines.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-primary-600 dark:text-primary-400 font-semibold flex items-center gap-1">
                <span>Explore task workflows</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Feature 3 */}
            <div className="tf-card p-6 flex flex-col justify-between hover:border-primary-300 dark:hover:border-primary-500">
              <div>
                <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-5 border border-emerald-100 dark:border-emerald-900/60">
                  <Users2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Secure Team Recruitment</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Both direct applications and personalized invitations are backed by atomic PostgreSQL transactions, strictly enforcing team size capacities and duplicate-membership prevention.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-primary-600 dark:text-primary-400 font-semibold flex items-center gap-1">
                <span>Safe acceptance flow</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section className="py-20 bg-slate-50 dark:bg-slate-900/60 border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400 mb-2">Simple 4-Step Process</h2>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">How TeamForge Works</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Create Profile', desc: 'Register with your student email, department, and add your technical skill tags.' },
              { step: '02', title: 'Discover Projects', desc: 'Browse projects or get tailored recommendations with high skill compatibility.' },
              { step: '03', title: 'Form the Team', desc: 'Apply to join open roles or send direct invites to complement your squad.' },
              { step: '04', title: 'Build & Manage', desc: 'Use the Kanban task board to assign tasks, track deadlines, and deliver results.' },
            ].map((item) => (
              <div key={item.step} className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-sm relative">
                <span className="text-3xl font-black text-slate-200 dark:text-slate-800 mb-2 block">{item.step}</span>
                <h4 className="text-base font-bold text-slate-900 dark:text-white mb-2">{item.title}</h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Demo Credentials & Quick Test Strip */}
      <section className="py-12 bg-slate-100 dark:bg-slate-925 text-slate-900 dark:text-white border-t border-slate-200 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Testing Demo Accounts Available</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Try pre-configured student and admin accounts with demo skills and projects:
              <span className="text-primary-600 dark:text-primary-400 font-mono ml-2 font-semibold">alex@teamforge.edu / Student@123</span> or 
              <span className="text-primary-600 dark:text-primary-400 font-mono ml-2 font-semibold">admin@teamforge.edu / Admin@123</span>
            </p>
          </div>

          <Link
            to="/login"
            className="btn-primary text-xs px-5 py-2.5 whitespace-nowrap shadow-md"
          >
            Sign In with Demo Account
          </Link>
        </div>
      </section>
    </div>
  );
}

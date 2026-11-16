import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Mail, Phone, Code2, Sparkles, User, ExternalLink } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 py-12 border-t border-slate-200 dark:border-slate-800 transition-colors duration-150">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Column 1 & 2: Platform Branding & Mission */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary-600 to-primary-500 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                TF
              </div>
              <span className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">TeamForge</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
              TeamForge is a student collaboration platform designed to help students discover projects, connect with teammates, coordinate tasks, and collaborate on academic projects, hackathons, and research initiatives.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
              <span>Full-Stack Architecture: React 18 • Vite • Node.js • Express • PostgreSQL 17 • Tailwind CSS</span>
            </div>
          </div>

          {/* Column 3: Platform Navigation */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200 mb-3.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary-500" />
              Platform
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link to="/projects" className="hover:text-primary-600 dark:hover:text-white transition-colors">
                  Discover Projects
                </Link>
              </li>
              <li>
                <Link to="/recommendations" className="hover:text-primary-600 dark:hover:text-white transition-colors">
                  Skill-Based Matching
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-primary-600 dark:hover:text-white transition-colors">
                  Student Dashboard
                </Link>
              </li>
              <li>
                <Link to="/my-projects" className="hover:text-primary-600 dark:hover:text-white transition-colors">
                  Project Workspaces
                </Link>
              </li>
              <li>
                <Link to="/my-applications" className="hover:text-primary-600 dark:hover:text-white transition-colors">
                  Applications & Invitations
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Collaboration Scope */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200 mb-3.5">
              Collaboration Scope
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              <li>Academic Capstone Teams</li>
              <li>Interdisciplinary Projects</li>
              <li>Hackathon Squads</li>
              <li>University Research Labs</li>
              <li>Sprint Kanban Boards</li>
            </ul>
          </div>
        </div>

        {/* Polished "About Us" Card */}
        <div className="p-5 sm:p-6 rounded-2xl bg-slate-50/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 transition-all hover:border-primary-200 dark:hover:border-primary-900/60 periodic-glow">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-primary-600 dark:text-primary-400" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                About Us
              </h4>
            </div>
            <div>
              <div className="text-base font-bold text-slate-900 dark:text-white">
                Saravanan M
              </div>
              <div className="text-xs text-primary-600 dark:text-primary-400 font-medium">
                Student Developer
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
              <div className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>Contact email:</span>
                <a
                  href="mailto:saravananmuthsamy137@gmail.com"
                  className="font-medium text-primary-600 dark:text-primary-400 hover:underline"
                >
                  saravananmuthsamy137@gmail.com
                </a>
              </div>
              <div className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>Contact number:</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">34527680</span>
              </div>
            </div>
          </div>

          <a
            href="mailto:saravananmuthsamy137@gmail.com"
            className="btn-primary text-xs px-4 py-2.5 flex items-center gap-2 shrink-0 shadow-xs hover:shadow-md periodic-glow-btn"
            aria-label="Contact Developer Saravanan M via Email"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Send Email</span>
          </a>
        </div>

        {/* Bottom Copyright & Status */}
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-3">
          <p>© {new Date().getFullYear()} TeamForge — Student Collaboration Platform. All rights reserved.</p>
          <div className="flex items-center gap-2">
            <span>Engineered by Saravanan M for student success</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

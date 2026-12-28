import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Zap,
  ArrowRight,
  Activity,
  Sparkles,
  Trophy,
  Users,
  ShieldCheck,
  Video,
  Moon,
  Sun,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useTheme } from '../context/ThemeContext';

const previewData = [
  { week: 'W1', readiness: 72, percentile: 64 },
  { week: 'W2', readiness: 76, percentile: 71 },
  { week: 'W3', readiness: 79, percentile: 75 },
  { week: 'W4', readiness: 84, percentile: 81 },
  { week: 'W5', readiness: 86, percentile: 86 },
  { week: 'W6', readiness: 91, percentile: 90 },
];

const features = [
  {
    icon: Activity,
    title: 'Precision Performance Analytics',
    description: 'Log speed, power, endurance, and agility metrics with automated benchmark percentiles and historical trendlines.',
  },
  {
    icon: Sparkles,
    title: 'AI Training Intelligence',
    description: 'Compute Acute:Chronic Workload Ratios (ACWR), pinpoint weakest percentile gaps, and generate tailored coaching plans.',
  },
  {
    icon: Video,
    title: 'Pose & Posture Telemetry',
    description: 'Upload sprint or strength clips for MediaPipe joint-angle evaluation with transparent engine status reporting.',
  },
  {
    icon: Users,
    title: 'Recruiter Discovery Hub',
    description: 'Coaches and scouts filter discoverable talent by sport, career level, position, and readiness score.',
  },
  {
    icon: Trophy,
    title: 'Verified Career Portfolio',
    description: 'Build a permanent record of competition medals, regional records, and coach-verified achievements.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Security',
    description: 'Dedicated athlete, coach, and recruiter permissions secured by JWT rotation and PostgreSQL relational integrity.',
  },
];

export const LandingPage: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Zap className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">AthletiQ</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <Link to="/login" className="btn-secondary hidden sm:inline-flex">
              Sign In
            </Link>
            <Link to="/register" className="btn-primary">
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:border-brand-800/70 dark:bg-brand-950/60 dark:text-brand-300">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Powered Sports Performance & Career OS
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[54px] lg:leading-[1.08] dark:text-white">
              Train smarter. Prove progress. Get scouted.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
              AthletiQ unifies performance analytics, ACWR load management, AI coaching plans, and verified athlete discovery in one platform built for athletes, coaches, and recruiters.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="btn-primary px-6 py-3 text-base">
                Create Athlete Profile
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-base">
                Open Demo Dashboard
              </Link>
            </div>
            <div className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t border-slate-200 pt-6 dark:border-slate-800">
              <div>
                <p className="text-xl font-bold text-slate-900 dark:text-white">5+ Sports</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Custom KPI tracking</p>
              </div>
              <div>
                <p className="text-xl font-bold text-slate-900 dark:text-white">ACWR AI</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Injury-risk modeling</p>
              </div>
              <div>
                <p className="text-xl font-bold text-slate-900 dark:text-white">3 Roles</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Athlete · Coach · Scout</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="card p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Live Preview</p>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Readiness & Percentile Trajectory</h3>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  +19 pts (6 wks)
                </span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={previewData}>
                    <defs>
                      <linearGradient id="readinessGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                    <XAxis dataKey="week" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis domain={[55, 100]} stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.92)',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#fff',
                        fontSize: '12px',
                      }}
                    />
                    <Area type="monotone" dataKey="readiness" name="Readiness" stroke="#059669" strokeWidth={2.5} fill="url(#readinessGrad)" />
                    <Area type="monotone" dataKey="percentile" name="Percentile" stroke="#0284c7" strokeWidth={2} fillOpacity={0} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Readiness</p>
                  <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">91 / 100</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">ACWR Ratio</p>
                  <p className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">1.08</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">100m Rank</p>
                  <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">90th %ile</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="border-t border-slate-200 bg-white py-20 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Everything modern athletic teams need
            </h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400">
              Built end-to-end with React, Express, PostgreSQL, Prisma, and optional Python computer vision.
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{f.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-8 dark:border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8 dark:text-slate-400">
          <p>© {new Date().getFullYear()} AthletiQ — AI Sports Performance & Career Platform.</p>
          <div className="flex gap-4">
            <Link to="/login" className="hover:text-slate-900 dark:hover:text-white">Sign In</Link>
            <Link to="/register" className="hover:text-slate-900 dark:hover:text-white">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

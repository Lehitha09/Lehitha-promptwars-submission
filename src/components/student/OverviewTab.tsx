import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  CheckSquare,
  Square,
  Plus,
  Sparkles,
  ArrowUpRight,
  Award,
  Calendar,
  Briefcase,
  Target,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';

export type StudentSection =
  | 'overview'
  | 'career-studio'
  | 'roadmap'
  | 'skills-hub'
  | 'resume-interview'
  | 'projects-certs'
  | 'mentorship'
  | 'opportunities'
  | 'reports-coach'
  | 'profile';

interface OverviewTabProps {
  userName: string;
  onNavigate: (section: StudentSection) => void;
}

interface DashboardData {
  readiness: {
    overallScore: number;
    roadmapPct: number;
    categories: Array<{ name: string; score: number }>;
    strengths: string[];
    improvementAreas: string[];
    methodologyNote: string;
  };
  streakDays: number;
  currentGoal: string;
  roadmap: {
    id: number;
    target_role: string;
    summary: string;
    milestones: Array<{ id: number; stage: string; title: string; completed: number }>;
  } | null;
  tasks: Array<{ id: number; title: string; category: string; completed: number }>;
  recommendedMentors: Array<{
    id: number;
    full_name: string;
    avatar_url: string;
    designation: string;
    organization: string;
    industry: string;
    rating_avg: number;
    verification_status: string;
    is_sample_demo: number;
  }>;
  sessions: Array<{
    id: number;
    title: string;
    mentor_name: string;
    scheduled_at: string;
    session_type: string;
    status: string;
  }>;
  applications: Array<{
    id: number;
    title: string;
    company: string;
    status: string;
    deadline: string;
    is_sample_demo: number;
  }>;
  opportunities: Array<{
    id: number;
    title: string;
    company: string;
    location: string;
    type: string;
    deadline: string;
    is_sample_demo: number;
  }>;
  projects: Array<{ id: number; title: string; level: string; status: string }>;
  achievements: Array<{ id: number; title: string; description: string; earned_at: string }>;
}

export default function OverviewTab({ userName, onNavigate }: OverviewTabProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [generatingTasks, setGeneratingTasks] = useState(false);

  const loadDashboard = async () => {
    try {
      const res = await apiFetch<DashboardData>('/api/student/dashboard');
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const toggleTask = async (taskId: number) => {
    try {
      await apiFetch(`/api/tasks/${taskId}/toggle`, { method: 'POST' });
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update task.');
    }
  };

  const addTask = async () => {
    if (!newTaskTitle.trim()) return;
    try {
      await apiFetch('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({ title: newTaskTitle.trim(), category: 'Self-Assigned' }),
      });
      setNewTaskTitle('');
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add task.');
    }
  };

  const generateDailyTasks = async () => {
    setGeneratingTasks(true);
    setError(null);
    try {
      await apiFetch('/api/tasks/generate', { method: 'POST' });
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate AI tasks.');
    } finally {
      setGeneratingTasks(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
        {error || 'Unable to load dashboard.'}
      </div>
    );
  }

  const completedTasksCount = data.tasks.filter((t) => t.completed === 1).length;

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
      )}

      {/* Welcome & Top KPI Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-indigo-700 mb-1">
            Active Focus · {data.currentGoal || 'Define your target career goal'}
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-950">
            Welcome back, {userName.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track your preparation across skills, projects, resume alignment, and mentorship in one place.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('reports-coach')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Ask AI Career Coach
          </button>
          <button
            type="button"
            onClick={() => onNavigate('career-studio')}
            className="px-4 py-2 text-xs font-semibold text-slate-800 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Explore Career Paths
          </button>
        </div>
      </div>

      {/* 4 Metric Summary Row */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 mb-1">Career Readiness Index</p>
          <p className="font-mono text-2xl font-bold text-slate-950 tabular-nums">
            {data.readiness.overallScore}
            <span className="text-sm font-normal text-slate-400"> / 100</span>
          </p>
          <p className="text-xs text-slate-600 mt-2">Weighted preparation rubric</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 mb-1">Roadmap Completion</p>
          <p className="font-mono text-2xl font-bold text-slate-950 tabular-nums">
            {data.readiness.roadmapPct}%
          </p>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2.5 overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full"
              style={{ width: `${data.readiness.roadmapPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 mb-1">Daily Learning Streak</p>
          <p className="font-mono text-2xl font-bold text-slate-950 tabular-nums">
            {data.streakDays} <span className="text-sm font-normal text-slate-500">days</span>
          </p>
          <p className="text-xs text-slate-600 mt-2 tabular-nums">
            {completedTasksCount} of {data.tasks.length} tasks done
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 mb-1">Active Applications & Projects</p>
          <p className="font-mono text-2xl font-bold text-slate-950 tabular-nums">
            {data.applications.length} <span className="text-sm font-normal text-slate-400">/</span> {data.projects.length}
          </p>
          <p className="text-xs text-slate-600 mt-2">Tracked roles / saved projects</p>
        </div>
      </div>

      {/* Main Grid: Readiness Chart + Daily Career Tasks */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-950">Career Readiness Breakdown</h2>
              <p className="text-xs text-slate-500">Category-wise preparation metrics (non-predictive)</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports-coach')}
              className="text-xs font-semibold text-indigo-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Full Report <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.readiness.categories}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
              >
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={145}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip
                  formatter={(value) => [`${value} / 100`, 'Readiness']}
                  contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#E2E8F0' }}
                />
                <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={16}>
                  {data.readiness.categories.map((entry, idx) => (
                    <Cell key={entry.name} fill={idx % 2 === 0 ? '#4F46E5' : '#0F172A'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
            {data.readiness.methodologyNote}
          </p>
        </div>

        {/* Daily Career Tasks */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-950">Daily Career Tasks</h2>
                <p className="text-xs text-slate-500">Small daily actions compound readiness</p>
              </div>
              <button
                type="button"
                disabled={generatingTasks}
                onClick={generateDailyTasks}
                className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
              >
                {generatingTasks ? 'Generating...' : 'AI Suggest'}
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {data.tasks.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  No tasks yet. Add one below or click AI Suggest.
                </p>
              ) : (
                data.tasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    className="w-full text-left flex items-start gap-3 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    {task.completed ? (
                      <CheckSquare className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm ${
                          task.completed ? 'line-through text-slate-400' : 'text-slate-900 font-medium'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-500">{task.category}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTask()}
              placeholder="Add custom daily task..."
              className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={addTask}
              aria-label="Add task"
              className="p-2 bg-slate-950 text-white rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Middle Grid: Roadmap Snapshot, Mentors, Opportunities */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Roadmap Progress */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-indigo-600" />
              <h2 className="font-display text-base font-bold text-slate-950">Roadmap Milestones</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
            >
              Manage
            </button>
          </div>
          {data.roadmap ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-700">{data.roadmap.target_role}</p>
              {data.roadmap.milestones.slice(0, 4).map((m) => (
                <div key={m.id} className="text-xs border-b border-slate-100 pb-2 last:border-0">
                  <p className={m.completed ? 'line-through text-slate-400' : 'text-slate-800 font-medium'}>
                    {m.title}
                  </p>
                  <p className="text-slate-500 mt-0.5">
                    {m.stage} · {m.completed ? 'Completed' : 'In queue'}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-6 text-center">
              <p className="text-xs text-slate-500 mb-3">No active career roadmap generated yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="px-3 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg cursor-pointer"
              >
                Generate AI Roadmap
              </button>
            </div>
          )}
        </div>

        {/* Recommended Mentors */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600" />
              <h2 className="font-display text-base font-bold text-slate-950">Mentors & Sessions</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('mentorship')}
              className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
            >
              Connect
            </button>
          </div>
          <div className="space-y-3">
            {data.recommendedMentors.map((m) => (
              <div key={m.id} className="flex items-center gap-3 pb-2.5 border-b border-slate-100 last:border-0">
                <div className="w-9 h-9 rounded-full bg-slate-200 overflow-hidden shrink-0">
                  {m.avatar_url ? (
                    <img src={m.avatar_url} alt={m.full_name} className="w-full h-full object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 truncate">{m.full_name}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {m.designation} · {m.is_sample_demo ? 'Sample Profile' : m.verification_status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Opportunities & Applications */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-indigo-600" />
              <h2 className="font-display text-base font-bold text-slate-950">Opportunities & Tracker</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('opportunities')}
              className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
            >
              Explore All
            </button>
          </div>
          <div className="space-y-3">
            {data.opportunities.map((op) => (
              <div key={op.id} className="pb-2.5 border-b border-slate-100 last:border-0">
                <p className="text-sm font-semibold text-slate-900">{op.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {op.company} · {op.location} · Due {op.deadline}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Earned Achievements Row */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-indigo-600" />
            <h2 className="font-display text-base font-bold text-slate-950">Verified Milestone Achievements</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('projects-certs')}
            className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
          >
            Certifications & Projects
          </button>
        </div>
        {data.achievements.length === 0 ? (
          <p className="text-xs text-slate-500">
            Badges are awarded strictly when you complete roadmap milestones, mock interviews, projects, or verified certifications.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.achievements.map((a) => (
              <div key={a.id} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
                <p className="text-sm font-bold text-slate-900">{a.title}</p>
                <p className="text-xs text-slate-600 mt-1">{a.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

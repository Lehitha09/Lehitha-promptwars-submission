import { useEffect, useState } from 'react';
import { Map, BookOpen, Clock, CheckSquare, Square, Loader2, RefreshCw } from 'lucide-react';
import { apiFetch } from '../../lib/api';

type SubTab = 'roadmap' | 'bridge' | 'timeline';

interface Milestone {
  id: number;
  stage: 'Beginner' | 'Intermediate' | 'Advanced' | 'Job-Readiness';
  title: string;
  description: string;
  category: string;
  resource_title: string;
  estimated_hours: number;
  completed: number;
}

interface Roadmap {
  id: number;
  target_role: string;
  summary: string;
  milestones: Milestone[];
}

interface BridgeResponse {
  overview: string;
  mappings: Array<{
    subject: string;
    industryRoles: string[];
    realWorldApplications: string[];
    interviewRelevance: string;
    practicalProjectIdea: string;
  }>;
}

interface TimelineResponse {
  graduationYear: number;
  collegeName: string;
  qualification: string;
  internshipExperience: string;
  items: Array<{ type: string; title: string; subtitle: string; date: string }>;
}

const STAGES: Array<'Beginner' | 'Intermediate' | 'Advanced' | 'Job-Readiness'> = [
  'Beginner',
  'Intermediate',
  'Advanced',
  'Job-Readiness',
];

export default function RoadmapBridgeTab() {
  const [subTab, setSubTab] = useState<SubTab>('roadmap');
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);
  const [targetRole, setTargetRole] = useState('Full-Stack AI Product Engineer');
  const [timeline, setTimeline] = useState('6 months');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Academic bridge state
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [subjectsText, setSubjectsText] = useState(
    'Data Structures, Database Management, Operating Systems, Computer Networks, Discrete Mathematics'
  );
  const [bridgeRole, setBridgeRole] = useState('Backend & Cloud Engineer');
  const [bridgeResult, setBridgeResult] = useState<BridgeResponse | null>(null);

  // Personal growth timeline
  const [growthTimeline, setGrowthTimeline] = useState<TimelineResponse | null>(null);

  const loadRoadmaps = async () => {
    try {
      const res = await apiFetch<{ roadmaps: Roadmap[] }>('/api/roadmaps');
      setRoadmaps(res.roadmaps);
      if (res.roadmaps[0]?.target_role) {
        setTargetRole(res.roadmaps[0].target_role);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load roadmaps.');
    }
  };

  const loadTimeline = async () => {
    try {
      const res = await apiFetch<TimelineResponse>('/api/student/timeline');
      setGrowthTimeline(res);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadRoadmaps();
    loadTimeline();
  }, []);

  const generateRoadmap = async () => {
    setLoading(true);
    setError(null);
    try {
      await apiFetch('/api/roadmaps/generate', {
        method: 'POST',
        body: JSON.stringify({ targetRole, timeline }),
      });
      await loadRoadmaps();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate roadmap.');
    } finally {
      setLoading(false);
    }
  };

  const toggleMilestone = async (milestoneId: number) => {
    try {
      await apiFetch(`/api/roadmaps/milestones/${milestoneId}/toggle`, { method: 'POST' });
      await loadRoadmaps();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update milestone.');
    }
  };

  const runBridge = async () => {
    setLoading(true);
    setError(null);
    try {
      const subjects = subjectsText.split(',').map((s) => s.trim()).filter(Boolean);
      const res = await apiFetch<BridgeResponse>('/api/ai/academic-bridge', {
        method: 'POST',
        body: JSON.stringify({ department, subjects, targetRole: bridgeRole }),
      });
      setBridgeResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to map subjects.');
    } finally {
      setLoading(false);
    }
  };

  const activeRoadmap = roadmaps[0] || null;
  const completedCount = activeRoadmap ? activeRoadmap.milestones.filter((m) => m.completed === 1).length : 0;
  const totalCount = activeRoadmap ? activeRoadmap.milestones.length : 0;
  const pct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="font-display text-xl font-bold text-slate-950">Roadmap, Academic Bridge & Growth Timeline</h1>
        <p className="text-sm text-slate-600 mt-1">
          Build your 4-stage milestone plan, translate college courses into industry capabilities, and view your multi-year progression.
        </p>

        <div className="mt-5 flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {[
            { id: 'roadmap', label: 'AI Career Roadmap', icon: Map },
            { id: 'bridge', label: 'Bridge the Gap', icon: BookOpen },
            { id: 'timeline', label: 'Personal Growth Timeline', icon: Clock },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSubTab(t.id as SubTab);
                  if (t.id === 'timeline') loadTimeline();
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  subTab === t.id ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      {subTab === 'roadmap' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-950">Generate or Update Goal Roadmap</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Dream Job or Desired Career Path</label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g., Machine Learning Engineer, Product Analyst"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Timeline</label>
                <select
                  value={timeline}
                  onChange={(e) => setTimeline(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="3 months">3 months (Sprint)</option>
                  <option value="6 months">6 months (Semester)</option>
                  <option value="12 months">12 months (Full Year)</option>
                </select>
              </div>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={generateRoadmap}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              {activeRoadmap ? 'Regenerate Roadmap for Updated Goal' : 'Generate 4-Stage AI Roadmap'}
            </button>
          </div>

          {activeRoadmap && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-950">{activeRoadmap.target_role}</h3>
                    <p className="text-sm text-slate-600 mt-0.5">{activeRoadmap.summary}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xl font-bold text-indigo-700 tabular-nums">{pct}%</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {completedCount} of {totalCount} milestones
                    </p>
                  </div>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600 transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {STAGES.map((stage) => {
                  const stageMilestones = activeRoadmap.milestones.filter((m) => m.stage === stage);
                  return (
                    <div key={stage} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <h4 className="font-display text-base font-bold text-slate-950">{stage} Stage</h4>
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          {stageMilestones.filter((m) => m.completed).length}/{stageMilestones.length}
                        </span>
                      </div>
                      {stageMilestones.length === 0 ? (
                        <p className="text-xs text-slate-500">No milestones in this stage.</p>
                      ) : (
                        <div className="space-y-3">
                          {stageMilestones.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => toggleMilestone(m.id)}
                              className="w-full text-left flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                            >
                              {m.completed ? (
                                <CheckSquare className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                              )}
                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-sm font-semibold ${
                                    m.completed ? 'line-through text-slate-400' : 'text-slate-900'
                                  }`}
                                >
                                  {m.title}
                                </p>
                                <p className="text-xs text-slate-600 mt-1">{m.description}</p>
                                <p className="text-xs text-slate-500 mt-1.5">
                                  {m.category} · {m.resource_title || 'Self-study'} · ~{m.estimated_hours}h
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'bridge' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-950">Academic-to-Industry Skill Mapper</h2>
            <p className="text-xs text-slate-600">
              See how core university coursework translates directly into industry responsibilities, interviews, and portfolio projects.
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Department</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Industry Role</label>
                <input
                  type="text"
                  value={bridgeRole}
                  onChange={(e) => setBridgeRole(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">College Subjects (comma-separated)</label>
              <input
                type="text"
                value={subjectsText}
                onChange={(e) => setSubjectsText(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={runBridge}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Map Academic Subjects to Industry
            </button>
          </div>

          {bridgeResult && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-700">
                {bridgeResult.overview}
              </div>
              <div className="grid md:grid-cols-2 gap-5">
                {bridgeResult.mappings.map((m) => (
                  <div key={m.subject} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                    <h3 className="font-display text-base font-bold text-slate-950">{m.subject}</h3>
                    <p className="text-xs text-indigo-700 font-medium">
                      Relevant Roles: {m.industryRoles.join(' · ')}
                    </p>
                    <div className="text-xs text-slate-600 space-y-1.5">
                      <p className="font-semibold text-slate-900">Production Applications</p>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {m.realWorldApplications.map((a) => <li key={a}>{a}</li>)}
                      </ul>
                      <p className="pt-1"><span className="font-semibold text-slate-900">Interview Link:</span> {m.interviewRelevance}</p>
                      <p><span className="font-semibold text-slate-900">Project Idea:</span> {m.practicalProjectIdea}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'timeline' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-950">Personal Growth Timeline</h2>
            <p className="text-xs text-slate-600 mt-1">
              {growthTimeline?.qualification || 'Undergraduate Degree'} · {growthTimeline?.collegeName || 'University'} · Class of{' '}
              {growthTimeline?.graduationYear || 2027}
            </p>
          </div>

          {growthTimeline?.internshipExperience && (
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
              <span className="font-semibold text-slate-900">Practical Experience Logged:</span>{' '}
              {growthTimeline.internshipExperience}
            </div>
          )}

          {!growthTimeline || growthTimeline.items.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Your timeline populates automatically as you complete roadmap milestones, build projects, log certifications, attend mentorship sessions, and submit applications.
            </p>
          ) : (
            <div className="space-y-3">
              {growthTimeline.items.map((item, idx) => (
                <div
                  key={`${item.type}-${idx}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 rounded-lg border border-slate-200"
                >
                  <div>
                    <p className="text-xs font-mono text-indigo-700 font-semibold">{item.type}</p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">{item.title}</p>
                    <p className="text-xs text-slate-600">{item.subtitle}</p>
                  </div>
                  <span className="font-mono text-xs text-slate-500 shrink-0">{item.date}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

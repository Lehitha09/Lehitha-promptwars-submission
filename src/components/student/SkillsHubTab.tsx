import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { BarChart3, BookOpenCheck, BrainCircuit, TrendingUp, Loader2, Plus } from 'lucide-react';
import { apiFetch } from '../../lib/api';

type SubTab = 'gap' | 'hub' | 'assessments' | 'trends';

interface SkillRow {
  id: number;
  skill_name: string;
  category: 'technical' | 'soft';
  proficiency: number;
  target_level: number;
}

interface GapAnalysis {
  overview: string;
  missingTechnicalSkills: string[];
  missingSoftSkills: string[];
  knowledgeGaps: string[];
  requiredCertifications: string[];
  experienceGaps: string[];
  skillComparisons: Array<{
    skill: string;
    category: string;
    currentScore: number;
    targetScore: number;
    priority: string;
  }>;
  improvementPlan: Array<{
    priority: string;
    action: string;
    timeframe: string;
    recommendedResource: string;
  }>;
}

interface LearningResource {
  id: number;
  title: string;
  category: 'technical' | 'soft';
  skill_area: string;
  difficulty: string;
  format: string;
  duration_mins: number;
  description: string;
  quiz_json: string;
  user_status: string | null;
  progress_pct: number | null;
  quiz_score: number | null;
}

interface Assessment {
  id: number;
  title: string;
  type: 'communication' | 'aptitude' | 'technical';
  sub_area: string;
  difficulty: string;
  questions_json: string;
}

interface AssessmentResult {
  id: number;
  title: string;
  type: string;
  score: number;
  total: number;
  created_at: string;
}

interface IndustryTrends {
  industry: string;
  sourceAttribution: string;
  asOfContext: string;
  emergingTechnologies: string[];
  inDemandSkills: string[];
  growingRoles: Array<{ role: string; demandDriver: string; entryLevelPath: string }>;
  relevantCertifications: string[];
  industryDevelopments: string[];
}

export default function SkillsHubTab() {
  const [subTab, setSubTab] = useState<SubTab>('gap');
  const [skills, setSkills] = useState<SkillRow[]>([]);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCat, setNewSkillCat] = useState<'technical' | 'soft'>('technical');
  const [newSkillProf, setNewSkillProf] = useState(65);
  const [targetRole, setTargetRole] = useState('Full-Stack AI Engineer');
  const [gapResult, setGapResult] = useState<GapAnalysis | null>(null);

  // Learning Hub
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [resourceFilter, setResourceFilter] = useState<'all' | 'technical' | 'soft'>('all');
  const [activeQuizResource, setActiveQuizResource] = useState<LearningResource | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);

  // Assessments
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [assessmentResults, setAssessmentResults] = useState<AssessmentResult[]>([]);
  const [activeAssessment, setActiveAssessment] = useState<Assessment | null>(null);
  const [assessAnswers, setAssessAnswers] = useState<Record<number, number>>({});
  const [assessReview, setAssessReview] = useState<{
    score: number;
    total: number;
    review: Array<{ isCorrect: boolean; explanation: string }>;
  } | null>(null);

  // Trends
  const [trendIndustry, setTrendIndustry] = useState('AI & Cloud Software Engineering');
  const [trends, setTrends] = useState<IndustryTrends | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSkills = async () => {
    try {
      const res = await apiFetch<{ skills: SkillRow[] }>('/api/skills');
      setSkills(res.skills);
    } catch {
      // ignore
    }
  };

  const loadResources = async () => {
    try {
      const res = await apiFetch<{ resources: LearningResource[] }>('/api/learning/resources');
      setResources(res.resources);
    } catch {
      // ignore
    }
  };

  const loadAssessments = async () => {
    try {
      const res = await apiFetch<{ assessments: Assessment[]; results: AssessmentResult[] }>('/api/assessments');
      setAssessments(res.assessments);
      setAssessmentResults(res.results);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadSkills();
    loadResources();
    loadAssessments();
  }, []);

  const addOrUpdateSkill = async () => {
    if (!newSkillName.trim()) return;
    setError(null);
    try {
      const res = await apiFetch<{ skills: SkillRow[] }>('/api/skills', {
        method: 'POST',
        body: JSON.stringify({
          skillName: newSkillName.trim(),
          category: newSkillCat,
          proficiency: newSkillProf,
        }),
      });
      setSkills(res.skills);
      setNewSkillName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save skill.');
    }
  };

  const runGapAnalysis = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ analysis: GapAnalysis }>('/api/skills/gap-analyze', {
        method: 'POST',
        body: JSON.stringify({ targetRole }),
      });
      setGapResult(res.analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze skill gaps.');
    } finally {
      setLoading(false);
    }
  };

  const submitResourceQuiz = async () => {
    if (!activeQuizResource) return;
    const questions = JSON.parse(activeQuizResource.quiz_json || '[]') as Array<{
      q: string;
      options: string[];
      answer: number;
      explanation: string;
    }>;
    let correct = 0;
    questions.forEach((q, idx) => {
      if (quizAnswers[idx] === q.answer) correct++;
    });
    const pct = questions.length ? Math.round((correct / questions.length) * 100) : 100;
    await apiFetch('/api/learning/progress', {
      method: 'POST',
      body: JSON.stringify({
        resourceId: activeQuizResource.id,
        status: 'completed',
        progressPct: 100,
        quizScore: pct,
      }),
    });
    setQuizFeedback(`Completed with score ${correct}/${questions.length} (${pct}%). Module progress saved.`);
    await loadResources();
  };

  const submitAssessment = async () => {
    if (!activeAssessment) return;
    const questions = JSON.parse(activeAssessment.questions_json || '[]') as Array<unknown>;
    const answers = questions.map((_, idx) => assessAnswers[idx] ?? -1);
    const res = await apiFetch<{
      score: number;
      total: number;
      review: Array<{ isCorrect: boolean; explanation: string }>;
    }>('/api/assessments/submit', {
      method: 'POST',
      body: JSON.stringify({ assessmentId: activeAssessment.id, answers }),
    });
    setAssessReview(res);
    await loadAssessments();
  };

  const fetchTrends = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<IndustryTrends>('/api/ai/trends', {
        method: 'POST',
        body: JSON.stringify({ industry: trendIndustry }),
      });
      setTrends(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load industry trends.');
    } finally {
      setLoading(false);
    }
  };

  const filteredResources = resources.filter((r) => resourceFilter === 'all' || r.category === resourceFilter);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="font-display text-xl font-bold text-slate-950">Skill Hub, Diagnostics & Industry Trends</h1>
        <p className="text-sm text-slate-600 mt-1">
          Measure current vs. target role readiness, complete interactive technical and soft-skill modules, practice aptitude & communication, and inspect industry demand.
        </p>

        <div className="mt-5 flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {[
            { id: 'gap', label: 'Skill Gap Analyzer', icon: BarChart3 },
            { id: 'hub', label: 'Learning Hub', icon: BookOpenCheck },
            { id: 'assessments', label: 'Aptitude & Communication', icon: BrainCircuit },
            { id: 'trends', label: 'Industry Trends', icon: TrendingUp },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSubTab(t.id as SubTab);
                  setError(null);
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

      {subTab === 'gap' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-950">Your Current Skill Inventory</h2>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {skills.map((s) => (
                  <div key={s.id} className="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{s.skill_name}</p>
                      <p className="text-slate-500 capitalize">{s.category}</p>
                    </div>
                    <span className="font-mono font-semibold text-indigo-700 tabular-nums">{s.proficiency}%</span>
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <p className="text-xs font-semibold text-slate-700">Add or Update Skill Proficiency</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    placeholder="e.g., Docker, Public Speaking"
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <select
                    value={newSkillCat}
                    onChange={(e) => setNewSkillCat(e.target.value as 'technical' | 'soft')}
                    className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="technical">Technical</option>
                    <option value="soft">Soft</option>
                  </select>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={newSkillProf}
                    onChange={(e) => setNewSkillProf(Number(e.target.value))}
                    className="flex-1"
                  />
                  <span className="font-mono text-xs w-10 text-right tabular-nums">{newSkillProf}%</span>
                  <button
                    type="button"
                    onClick={addOrUpdateSkill}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-slate-950 text-white rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Save
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-950">Run AI Skill Gap Comparison</h2>
              <p className="text-xs text-slate-600">
                Compare your recorded skills against target industry expectations for any role.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="Target Job Role"
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={runGapAnalysis}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Analyze Skill Gaps
                </button>
              </div>

              {gapResult ? (
                <div className="space-y-4 pt-2">
                  <p className="text-xs text-slate-700 leading-relaxed">{gapResult.overview}</p>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={gapResult.skillComparisons} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                        <XAxis dataKey="skill" tick={{ fontSize: 10, fill: '#475569' }} interval={0} angle={-15} textAnchor="end" />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="currentScore" name="Current Level" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="targetScore" name="Target Benchmark" fill="#0F172A" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : (
                <div className="h-52 flex items-center justify-center border border-dashed border-slate-200 rounded-lg text-xs text-slate-500">
                  Enter a target job role and click Analyze Skill Gaps to view your comparison chart.
                </div>
              )}
            </div>
          </div>

          {gapResult && (
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 text-xs">
                <h3 className="font-display text-base font-bold text-slate-950">Identified Gaps</h3>
                <p><span className="font-semibold text-slate-900">Missing Technical Skills:</span> {gapResult.missingTechnicalSkills.join(', ') || 'None'}</p>
                <p><span className="font-semibold text-slate-900">Missing Soft Skills:</span> {gapResult.missingSoftSkills.join(', ') || 'None'}</p>
                <p><span className="font-semibold text-slate-900">Knowledge Gaps:</span> {gapResult.knowledgeGaps.join(', ')}</p>
                <p><span className="font-semibold text-slate-900">Recommended Certifications:</span> {gapResult.requiredCertifications.join(', ')}</p>
                <p><span className="font-semibold text-slate-900">Practical Experience Gaps:</span> {gapResult.experienceGaps.join(', ')}</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h3 className="font-display text-base font-bold text-slate-950">Prioritized Improvement Plan</h3>
                <div className="space-y-2.5">
                  {gapResult.improvementPlan.map((step) => (
                    <div key={step.action} className="p-3 rounded-lg border border-slate-200 text-xs">
                      <p className="font-semibold text-slate-900">{step.action}</p>
                      <p className="text-slate-500 mt-0.5">
                        Priority: {step.priority} · {step.timeframe} · {step.recommendedResource}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'hub' && (
        <div className="space-y-6">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
            {(['all', 'technical', 'soft'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setResourceFilter(f)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize cursor-pointer ${
                  resourceFilter === f ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
                }`}
              >
                {f === 'all' ? 'All Skills' : `${f} Skills`}
              </button>
            ))}
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredResources.map((r) => (
              <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-slate-500 mb-1">
                    {r.skill_area} · {r.difficulty} · {r.duration_mins} min
                  </p>
                  <h3 className="font-display text-base font-bold text-slate-950">{r.title}</h3>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{r.description}</p>
                </div>
                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-600">
                    {r.user_status === 'completed'
                      ? `Completed (${r.quiz_score ?? 100}%)`
                      : r.format}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveQuizResource(r);
                      setQuizAnswers({});
                      setQuizFeedback(null);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
                  >
                    {r.user_status === 'completed' ? 'Retake Quiz' : 'Start Module Quiz'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {activeQuizResource && (
            <div className="bg-white border border-indigo-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-slate-950">
                  Interactive Check: {activeQuizResource.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveQuizResource(null)}
                  className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Close
                </button>
              </div>
              {(JSON.parse(activeQuizResource.quiz_json || '[]') as Array<{
                q: string;
                options: string[];
                answer: number;
                explanation: string;
              }>).map((q, qIdx) => (
                <div key={q.q} className="space-y-2 p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-sm font-semibold text-slate-900">
                    {qIdx + 1}. {q.q}
                  </p>
                  <div className="space-y-1.5">
                    {q.options.map((opt, oIdx) => (
                      <label key={opt} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="radio"
                          name={`quiz-${qIdx}`}
                          checked={quizAnswers[qIdx] === oIdx}
                          onChange={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                  {quizFeedback && (
                    <p className="text-xs text-indigo-700 pt-1">Explanation: {q.explanation}</p>
                  )}
                </div>
              ))}
              {quizFeedback && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
                  {quizFeedback}
                </div>
              )}
              <button
                type="button"
                onClick={submitResourceQuiz}
                className="px-5 py-2 text-xs font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Submit & Record Progress
              </button>
            </div>
          )}
        </div>
      )}

      {subTab === 'assessments' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-slate-950">Communication & Aptitude Practice</h2>
              {assessments.map((a) => (
                <div key={a.id} className="p-4 rounded-lg border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-indigo-700 font-semibold capitalize">{a.type} · {a.sub_area}</p>
                    <p className="text-sm font-bold text-slate-900">{a.title}</p>
                    <p className="text-xs text-slate-500">{a.difficulty}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveAssessment(a);
                      setAssessAnswers({});
                      setAssessReview(null);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg shrink-0 cursor-pointer"
                  >
                    Practice
                  </button>
                </div>
              ))}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h3 className="font-display text-sm font-bold text-slate-950">Recent Assessment History</h3>
              {assessmentResults.length === 0 ? (
                <p className="text-xs text-slate-500">Complete a practice module to record your score history.</p>
              ) : (
                assessmentResults.map((res) => (
                  <div key={res.id} className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
                    <div>
                      <p className="font-semibold text-slate-900">{res.title}</p>
                      <p className="text-slate-500 capitalize">{res.type}</p>
                    </div>
                    <span className="font-mono font-bold text-indigo-700 tabular-nums">
                      {res.score}/{res.total}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            {activeAssessment ? (
              <div className="space-y-4">
                <h3 className="font-display text-lg font-bold text-slate-950">{activeAssessment.title}</h3>
                {(JSON.parse(activeAssessment.questions_json) as Array<{
                  id: number;
                  prompt: string;
                  options: string[];
                }>).map((q, idx) => (
                  <div key={q.id} className="p-4 rounded-lg border border-slate-200 space-y-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {idx + 1}. {q.prompt}
                    </p>
                    <div className="space-y-1.5">
                      {q.options.map((opt, oIdx) => (
                        <label key={opt} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="radio"
                            name={`assess-${idx}`}
                            checked={assessAnswers[idx] === oIdx}
                            onChange={() => setAssessAnswers((prev) => ({ ...prev, [idx]: oIdx }))}
                          />
                          {opt}
                        </label>
                      ))}
                    </div>
                    {assessReview?.review[idx] && (
                      <p
                        className={`text-xs pt-1 font-medium ${
                          assessReview.review[idx].isCorrect ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {assessReview.review[idx].isCorrect ? 'Correct: ' : 'Review: '}
                        {assessReview.review[idx].explanation}
                      </p>
                    )}
                  </div>
                ))}
                {assessReview && (
                  <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-900">
                    Score: {assessReview.score} / {assessReview.total}
                  </div>
                )}
                <button
                  type="button"
                  onClick={submitAssessment}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Submit Assessment
                </button>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-xs text-slate-500">
                Select a Communication or Aptitude practice drill on the left to start.
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'trends' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-950">Industry Trend Analyzer</h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={trendIndustry}
                onChange={(e) => setTrendIndustry(e.target.value)}
                placeholder="e.g., AI & Software Engineering, FinTech, Cybersecurity"
                className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                disabled={loading}
                onClick={fetchTrends}
                className="inline-flex items-center justify-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Analyze Industry Trends
              </button>
            </div>
          </div>

          {trends && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <h3 className="font-display text-lg font-bold text-slate-950">{trends.industry}</h3>
                <span className="text-xs text-slate-500">
                  Source: {trends.sourceAttribution} · Context: {trends.asOfContext}
                </span>
              </div>
              <div className="grid md:grid-cols-2 gap-6 text-xs">
                <div>
                  <p className="font-semibold text-slate-900 mb-1.5">Emerging Technologies</p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600">
                    {trends.emergingTechnologies.map((t) => <li key={t}>{t}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1.5">In-Demand Skills</p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600">
                    {trends.inDemandSkills.map((s) => <li key={s}>{s}</li>)}
                  </ul>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900 mb-2">Growing Early-Career Roles</p>
                <div className="grid md:grid-cols-3 gap-4">
                  {trends.growingRoles.map((r) => (
                    <div key={r.role} className="p-4 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-1">
                      <p className="font-bold text-slate-900">{r.role}</p>
                      <p className="text-slate-600">{r.demandDriver}</p>
                      <p className="text-indigo-700 font-medium pt-1">Entry Path: {r.entryLevelPath}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-6 pt-3 border-t border-slate-100 text-xs">
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Relevant Certifications</p>
                  <p className="text-slate-600">{trends.relevantCertifications.join(' · ')}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Key Industry Developments</p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600">
                    {trends.industryDevelopments.map((d) => <li key={d}>{d}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

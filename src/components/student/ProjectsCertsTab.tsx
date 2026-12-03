import { useEffect, useState, type FormEvent } from 'react';
import { FolderGit2, Award, Loader2, Plus, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';

type SubTab = 'projects' | 'certifications';

interface ProjectItem {
  id: number;
  title: string;
  description: string;
  problem_statement: string;
  tech_stack_json: string;
  features_json: string;
  roadmap_json: string;
  level: string;
  status: 'planned' | 'in_progress' | 'completed';
  portfolio_visible: number;
}

interface GeneratedIdea {
  title: string;
  description: string;
  problemStatement: string;
  objectives: string[];
  requiredTechnologies: string[];
  features: string[];
  implementationRoadmap: string[];
  expectedOutcome: string;
  level: string;
}

interface Certification {
  id: number;
  title: string;
  issuer: string;
  issue_date: string;
  credential_url: string;
  file_name: string;
  status: string;
}

interface Achievement {
  id: number;
  title: string;
  description: string;
  earned_at: string;
}

export default function ProjectsCertsTab() {
  const [subTab, setSubTab] = useState<SubTab>('projects');
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [generatedIdeas, setGeneratedIdeas] = useState<GeneratedIdea[]>([]);
  const [interestArea, setInterestArea] = useState('Applied AI & Developer Tools');
  const [skillLevel, setSkillLevel] = useState('Intermediate');
  const [preferredTech, setPreferredTech] = useState('TypeScript, React, Python, SQL');
  const [careerGoal, setCareerGoal] = useState('Software Engineering Internship');

  // Certifications
  const [certs, setCerts] = useState<Certification[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certDate, setCertDate] = useState('2026-11-15');
  const [certUrl, setCertUrl] = useState('');
  const [certFileName, setCertFileName] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [pRes, cRes] = await Promise.all([
        apiFetch<{ projects: ProjectItem[] }>('/api/projects'),
        apiFetch<{ certifications: Certification[]; achievements: Achievement[] }>('/api/certifications'),
      ]);
      setProjects(pRes.projects);
      setCerts(cRes.certifications);
      setAchievements(cRes.achievements);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const generateIdeas = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ projects: GeneratedIdea[] }>('/api/projects/generate', {
        method: 'POST',
        body: JSON.stringify({ interestArea, skillLevel, preferredTech, careerGoal }),
      });
      setGeneratedIdeas(res.projects);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate project ideas.');
    } finally {
      setLoading(false);
    }
  };

  const saveIdea = async (idea: GeneratedIdea) => {
    await apiFetch('/api/projects', {
      method: 'POST',
      body: JSON.stringify(idea),
    });
    await loadAll();
  };

  const updateProject = async (id: number, status?: string, portfolioVisible?: boolean) => {
    await apiFetch(`/api/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, portfolioVisible }),
    });
    await loadAll();
  };

  const addCertification = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/api/certifications', {
        method: 'POST',
        body: JSON.stringify({
          title: certTitle,
          issuer: certIssuer,
          issueDate: certDate,
          credentialUrl: certUrl,
          fileName: certFileName,
        }),
      });
      setCertTitle('');
      setCertIssuer('');
      setCertUrl('');
      setCertFileName('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save certification.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="font-display text-xl font-bold text-slate-950">Projects, Portfolio & Verified Achievements</h1>
        <p className="text-sm text-slate-600 mt-1">
          Generate scoped real-world project blueprints, track build milestones into your portfolio, and log completed certifications.
        </p>

        <div className="mt-5 flex gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setSubTab('projects')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              subTab === 'projects' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            <FolderGit2 className="w-3.5 h-3.5" /> AI Project Generator & Portfolio
          </button>
          <button
            type="button"
            onClick={() => setSubTab('certifications')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              subTab === 'certifications' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Award className="w-3.5 h-3.5" /> Certifications & Badges
          </button>
        </div>
      </div>

      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}

      {subTab === 'projects' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-950">AI Project Idea Generator</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                value={interestArea}
                onChange={(e) => setInterestArea(e.target.value)}
                placeholder="Interest Area"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <select
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <input
                type="text"
                value={preferredTech}
                onChange={(e) => setPreferredTech(e.target.value)}
                placeholder="Preferred Tech"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={careerGoal}
                onChange={(e) => setCareerGoal(e.target.value)}
                placeholder="Career Goal"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={generateIdeas}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Generate Tailored Project Ideas
            </button>
          </div>

          {generatedIdeas.length > 0 && (
            <div className="grid md:grid-cols-3 gap-5">
              {generatedIdeas.map((idea) => (
                <div key={idea.title} className="bg-white border border-indigo-200 rounded-xl p-5 flex flex-col justify-between space-y-3">
                  <div className="space-y-2 text-xs">
                    <p className="font-mono text-indigo-700 font-semibold">{idea.level}</p>
                    <h3 className="font-display text-base font-bold text-slate-950">{idea.title}</h3>
                    <p className="text-slate-600">{idea.description}</p>
                    <p><span className="font-semibold text-slate-900">Problem:</span> {idea.problemStatement}</p>
                    <p><span className="font-semibold text-slate-900">Stack:</span> {idea.requiredTechnologies.join(', ')}</p>
                    <p><span className="font-semibold text-slate-900">Outcome:</span> {idea.expectedOutcome}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => saveIdea(idea)}
                    className="w-full py-2 text-xs font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-lg cursor-pointer"
                  >
                    Save to My Projects
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-950">Saved & Portfolio Projects</h2>
            {projects.length === 0 ? (
              <p className="text-xs text-slate-500">No projects saved yet.</p>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {projects.map((p) => (
                  <div key={p.id} className="p-4 rounded-lg border border-slate-200 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-indigo-700 font-semibold">{p.level}</p>
                        <h3 className="font-display text-base font-bold text-slate-950">{p.title}</h3>
                      </div>
                      <select
                        value={p.status}
                        onChange={(e) => updateProject(p.id, e.target.value, undefined)}
                        className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                      >
                        <option value="planned">Planned</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>
                    <p className="text-xs text-slate-600">{p.description}</p>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      <span className="text-slate-500">
                        {(JSON.parse(p.tech_stack_json || '[]') as string[]).join(' · ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateProject(p.id, undefined, !p.portfolio_visible)}
                        className={`font-semibold cursor-pointer ${
                          p.portfolio_visible ? 'text-emerald-700' : 'text-slate-600 hover:text-indigo-700'
                        }`}
                      >
                        {p.portfolio_visible ? 'In Portfolio' : 'Add to Portfolio'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'certifications' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-950">Add Completed Certification</h2>
            <form onSubmit={addCertification} className="space-y-3 text-xs">
              <input
                type="text"
                required
                value={certTitle}
                onChange={(e) => setCertTitle(e.target.value)}
                placeholder="Certification Name (e.g., AWS Cloud Practitioner)"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                value={certIssuer}
                onChange={(e) => setCertIssuer(e.target.value)}
                placeholder="Issuing Organization"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="date"
                required
                value={certDate}
                onChange={(e) => setCertDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="url"
                value={certUrl}
                onChange={(e) => setCertUrl(e.target.value)}
                placeholder="Credential Verification URL (optional)"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <div>
                <label className="block text-slate-600 mb-1">Attach Certificate Proof (optional)</label>
                <input
                  type="file"
                  onChange={(e) => setCertFileName(e.target.files?.[0]?.name || '')}
                  className="text-xs text-slate-600"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Record Certification
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-slate-950">Certification History</h2>
              {certs.length === 0 ? (
                <p className="text-xs text-slate-500">No certifications logged yet.</p>
              ) : (
                certs.map((c) => (
                  <div key={c.id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{c.title}</p>
                      <p className="text-slate-500">
                        {c.issuer} · Issued {c.issue_date} {c.file_name ? `· File: ${c.file_name}` : ''}
                      </p>
                    </div>
                    <span className="font-mono text-emerald-700 font-semibold capitalize">{c.status}</span>
                  </div>
                ))
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-slate-950">Earned Milestone Badges</h2>
              <p className="text-xs text-slate-500">
                Awarded strictly upon completing real activities (onboarding, 3+ roadmap milestones, 2+ Learning Hub quizzes, mock interview loop, completed project, or logged certification).
              </p>
              {achievements.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">Complete activities across CareerOS to unlock badges.</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {achievements.map((a) => (
                    <div key={a.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex items-start gap-2.5 text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-bold text-slate-900">{a.title}</p>
                        <p className="text-slate-600 mt-0.5">{a.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

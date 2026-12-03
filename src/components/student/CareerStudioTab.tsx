import { useState } from 'react';
import { Compass, GitCompare, FlaskConical, LifeBuoy, Loader2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';

type SubTab = 'discovery' | 'confusion' | 'what-if' | 'backup';

interface DiscoveryResponse {
  summary: string;
  recommendedPaths: Array<{
    title: string;
    fitReason: string;
    jobRoles: string[];
    responsibilities: string[];
    emergingOpportunities: string[];
    suitableIndustries: string[];
    higherEducationOptions: string[];
    requiredQualifications: string;
    relevantCertifications: string[];
    nextLearningSteps: string[];
  }>;
}

interface ConfusionResponse {
  overlappingSkills: string[];
  claritySummary: string;
  pathComparisons: Array<{
    pathName: string;
    bestFor: string;
    advantages: string[];
    limitations: string[];
    requiredSkills: string[];
    beginnerExperiment: string;
  }>;
}

interface WhatIfResponse {
  disclaimer: string;
  scenarioTitle: string;
  impactSummary: string;
  unlockedRoles: string[];
  newSkillsRequired: string[];
  roadmapChanges: string[];
  estimatedRampWeeks: number;
  tradeoffs: string[];
}

interface BackupResponse {
  transferableStrengths: string[];
  backupOptions: Array<{
    roleTitle: string;
    industry: string;
    whyItFits: string;
    bridgeSkillsNeeded: string[];
    transitionSteps: string[];
    estimatedTransitionWeeks: number;
  }>;
}

export default function CareerStudioTab() {
  const [subTab, setSubTab] = useState<SubTab>('discovery');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Discovery state
  const [unsureMode, setUnsureMode] = useState(false);
  const [explorationPrompt, setExplorationPrompt] = useState('');
  const [discoveryResult, setDiscoveryResult] = useState<DiscoveryResponse | null>(null);

  // Confusion detector state
  const [confusionInterests, setConfusionInterests] = useState('Software Engineering, Data Analytics, Product Management');
  const [confusionConcerns, setConfusionConcerns] = useState('');
  const [confusionResult, setConfusionResult] = useState<ConfusionResponse | null>(null);

  // What-If state
  const [scenario, setScenario] = useState('What if I learn Python and SQL for data analytics over the next 10 weeks?');
  const [whatIfResult, setWhatIfResult] = useState<WhatIfResponse | null>(null);

  // Backup planner state
  const [originalGoal, setOriginalGoal] = useState('Software Development Engineer');
  const [pivotReason, setPivotReason] = useState('Looking for adjacent roles with strong analytical overlap');
  const [backupResult, setBackupResult] = useState<BackupResponse | null>(null);

  const runDiscovery = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<DiscoveryResponse>('/api/ai/discover', {
        method: 'POST',
        body: JSON.stringify({ unsureMode, explorationPrompt }),
      });
      setDiscoveryResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate recommendations.');
    } finally {
      setLoading(false);
    }
  };

  const runConfusion = async () => {
    setLoading(true);
    setError(null);
    try {
      const interests = confusionInterests.split(',').map((s) => s.trim()).filter(Boolean);
      const res = await apiFetch<ConfusionResponse>('/api/ai/confusion', {
        method: 'POST',
        body: JSON.stringify({ interests, concerns: confusionConcerns }),
      });
      setConfusionResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run comparison.');
    } finally {
      setLoading(false);
    }
  };

  const runWhatIf = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<WhatIfResponse>('/api/ai/what-if', {
        method: 'POST',
        body: JSON.stringify({ scenario }),
      });
      setWhatIfResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run What-If simulation.');
    } finally {
      setLoading(false);
    }
  };

  const runBackup = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<BackupResponse>('/api/ai/backup-plan', {
        method: 'POST',
        body: JSON.stringify({ originalGoal, reasonForPivot: pivotReason }),
      });
      setBackupResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to build backup plan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="font-display text-xl font-bold text-slate-950">AI Career Discovery & Decision Studio</h1>
        <p className="text-sm text-slate-600 mt-1">
          Explore tailored career directions, resolve competing interests, test hypothetical choices, or plan transferable backup pathways.
        </p>

        <div className="mt-5 flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {[
            { id: 'discovery', label: 'Career Discovery', icon: Compass },
            { id: 'confusion', label: 'Confusion Detector', icon: GitCompare },
            { id: 'what-if', label: 'What-If Simulator', icon: FlaskConical },
            { id: 'backup', label: 'Backup Planner', icon: LifeBuoy },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSubTab(tab.id as SubTab);
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  subTab === tab.id ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      {subTab === 'discovery' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <h2 className="font-display text-base font-bold text-slate-950">Personalized Career Recommendation Engine</h2>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={unsureMode}
                  onChange={(e) => setUnsureMode(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                I am unsure about my career interests — help me explore broadly
              </label>
            </div>
            <textarea
              rows={2}
              value={explorationPrompt}
              onChange={(e) => setExplorationPrompt(e.target.value)}
              placeholder="Optional: Tell the AI what you enjoy (e.g., building visual interfaces, solving math puzzles, organizing teams)..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="button"
              disabled={loading}
              onClick={runDiscovery}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {loading ? 'Analyzing Your Profile...' : 'Generate Personalized Career Paths'}
            </button>
          </div>

          {discoveryResult && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-semibold text-indigo-700 mb-1">Profile Assessment</p>
                <p className="text-sm text-slate-700 leading-relaxed">{discoveryResult.summary}</p>
              </div>
              <div className="grid lg:grid-cols-2 gap-6">
                {discoveryResult.recommendedPaths.map((path) => (
                  <div key={path.title} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-950">{path.title}</h3>
                      <p className="text-xs text-slate-600 mt-1">{path.fitReason}</p>
                    </div>
                    <div className="space-y-2 text-xs text-slate-700">
                      <p><span className="font-semibold text-slate-900">Job Roles:</span> {path.jobRoles.join(' · ')}</p>
                      <p><span className="font-semibold text-slate-900">Industries:</span> {path.suitableIndustries.join(' · ')}</p>
                      <p><span className="font-semibold text-slate-900">Qualifications:</span> {path.requiredQualifications}</p>
                      <p><span className="font-semibold text-slate-900">Emerging Opportunities:</span> {path.emergingOpportunities.join(', ')}</p>
                      <p><span className="font-semibold text-slate-900">Higher Education:</span> {path.higherEducationOptions.join(', ')}</p>
                      <p><span className="font-semibold text-slate-900">Certifications:</span> {path.relevantCertifications.join(', ')}</p>
                    </div>
                    <div className="pt-3 border-t border-slate-100">
                      <p className="text-xs font-semibold text-slate-900 mb-1.5">Key Responsibilities & Next Learning</p>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
                        {path.responsibilities.slice(0, 3).map((r) => <li key={r}>{r}</li>)}
                        {path.nextLearningSteps.slice(0, 2).map((s) => <li key={s} className="text-indigo-700">{s}</li>)}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'confusion' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-950">Career Confusion Detector</h2>
            <p className="text-xs text-slate-600">
              List two or more paths you feel pulled between. CareerOS AI identifies overlapping skills, tradeoffs, and low-risk beginner experiments.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Competing Interests (comma-separated)</label>
              <input
                type="text"
                value={confusionInterests}
                onChange={(e) => setConfusionInterests(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">What makes this decision difficult?</label>
              <textarea
                rows={2}
                value={confusionConcerns}
                onChange={(e) => setConfusionConcerns(e.target.value)}
                placeholder="e.g., I enjoy coding but also like user interviews and business strategy..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={runConfusion}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Compare Paths Side-by-Side
            </button>
          </div>

          {confusionResult && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-semibold text-indigo-700 mb-1">Overlapping Foundation Skills</p>
                <p className="text-sm font-semibold text-slate-900 mb-2">
                  {confusionResult.overlappingSkills.join(' · ')}
                </p>
                <p className="text-sm text-slate-600">{confusionResult.claritySummary}</p>
              </div>
              <div className="grid md:grid-cols-3 gap-5">
                {confusionResult.pathComparisons.map((p) => (
                  <div key={p.pathName} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-950">{p.pathName}</h3>
                      <p className="text-xs text-indigo-700 mt-0.5">{p.bestFor}</p>
                    </div>
                    <div className="text-xs space-y-2">
                      <div>
                        <p className="font-semibold text-emerald-800">Advantages</p>
                        <ul className="list-disc pl-4 text-slate-600">{p.advantages.map((a) => <li key={a}>{a}</li>)}</ul>
                      </div>
                      <div>
                        <p className="font-semibold text-amber-800">Limitations</p>
                        <ul className="list-disc pl-4 text-slate-600">{p.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">Required Skills</p>
                        <p className="text-slate-600">{p.requiredSkills.join(', ')}</p>
                      </div>
                      <div className="pt-2 border-t border-slate-100">
                        <p className="font-semibold text-slate-900">1-Week Beginner Experiment</p>
                        <p className="text-slate-600 mt-0.5">{p.beginnerExperiment}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'what-if' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-950">What-If Career Scenario Simulator</h2>
            <p className="text-xs text-slate-600">
              Test hypothetical choices before committing months of effort. Results model hypothetical skill & roadmap changes, never guaranteed employment outcomes.
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                'What if I learn Python and SQL for data analytics?',
                'What if I pivot from backend coding to Cloud Security?',
                'What if I complete an open-source internship before graduation?',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setScenario(preset)}
                  className="px-3 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="button"
              disabled={loading}
              onClick={runWhatIf}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Simulate Hypothetical Scenario
            </button>
          </div>

          {whatIfResult && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                Hypothetical Scenario Notice: {whatIfResult.disclaimer}
              </div>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-display text-lg font-bold text-slate-950">{whatIfResult.scenarioTitle}</h3>
                <span className="font-mono text-xs text-indigo-700 font-semibold">
                  Est. Ramp Effort: ~{whatIfResult.estimatedRampWeeks} weeks
                </span>
              </div>
              <p className="text-sm text-slate-700">{whatIfResult.impactSummary}</p>
              <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-xs">
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Hypothetically Unlocked Roles</p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600">{whatIfResult.unlockedRoles.map((r) => <li key={r}>{r}</li>)}</ul>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Additional Skills Required</p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600">{whatIfResult.newSkillsRequired.map((s) => <li key={s}>{s}</li>)}</ul>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Roadmap Adjustments</p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600">{whatIfResult.roadmapChanges.map((c) => <li key={c}>{c}</li>)}</ul>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1">Key Tradeoffs</p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600">{whatIfResult.tradeoffs.map((t) => <li key={t}>{t}</li>)}</ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'backup' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-950">Career Backup Planner</h2>
            <p className="text-xs text-slate-600">
              If your target goal changes or hiring timelines shift, discover adjacent roles leveraging your existing transferable skills.
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Original Target Role</label>
                <input
                  type="text"
                  value={originalGoal}
                  onChange={(e) => setOriginalGoal(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason for Exploring Alternatives</label>
                <input
                  type="text"
                  value={pivotReason}
                  onChange={(e) => setPivotReason(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={runBackup}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Generate Transferable Backup Plan
            </button>
          </div>

          {backupResult && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-semibold text-indigo-700 mb-1">Your Transferable Strengths</p>
                <p className="text-sm text-slate-800 font-medium">{backupResult.transferableStrengths.join(' · ')}</p>
              </div>
              <div className="grid md:grid-cols-2 gap-5">
                {backupResult.backupOptions.map((opt) => (
                  <div key={opt.roleTitle} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-bold text-slate-950">{opt.roleTitle}</h3>
                        <p className="text-xs text-slate-500">{opt.industry}</p>
                      </div>
                      <span className="font-mono text-xs text-indigo-700">~{opt.estimatedTransitionWeeks} wks</span>
                    </div>
                    <p className="text-xs text-slate-700">{opt.whyItFits}</p>
                    <p className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-900">Bridge Skills:</span> {opt.bridgeSkillsNeeded.join(', ')}
                    </p>
                    <div className="pt-2 border-t border-slate-100">
                      <p className="text-xs font-semibold text-slate-900 mb-1">Transition Steps</p>
                      <ol className="list-decimal pl-4 text-xs text-slate-600 space-y-1">
                        {opt.transitionSteps.map((s) => <li key={s}>{s}</li>)}
                      </ol>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

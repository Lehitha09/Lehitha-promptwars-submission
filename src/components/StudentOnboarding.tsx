import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface StudentOnboardingProps {
  initialName: string;
  onComplete: (updatedName: string) => void;
}

export default function StudentOnboarding({ initialName, onComplete }: StudentOnboardingProps) {
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState(initialName);
  const [qualification, setQualification] = useState('B.Tech / B.S.');
  const [collegeName, setCollegeName] = useState('');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [graduationYear, setGraduationYear] = useState(2027);
  const [techSkillsText, setTechSkillsText] = useState('Python, SQL, TypeScript');
  const [softSkillsText, setSoftSkillsText] = useState('Communication, Problem-Solving, Teamwork');
  const [interestsText, setInterestsText] = useState('Full-Stack Engineering, Applied AI');
  const [industriesText, setIndustriesText] = useState('Software SaaS, FinTech');
  const [certificationsText, setCertificationsText] = useState('');
  const [projectsText, setProjectsText] = useState('');
  const [internshipExperience, setInternshipExperience] = useState('');
  const [careerAspirations, setCareerAspirations] = useState('');
  const [currentCareerGoals, setCurrentCareerGoals] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const splitList = (raw: string) =>
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch<{ ok: boolean; fullName: string }>('/api/student/onboarding', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          qualification,
          collegeName,
          department,
          graduationYear,
          technicalSkills: splitList(techSkillsText),
          nonTechnicalSkills: splitList(softSkillsText),
          interests: splitList(interestsText),
          preferredIndustries: splitList(industriesText),
          certificationsSummary: splitList(certificationsText),
          academicProjects: splitList(projectsText),
          internshipExperience,
          careerAspirations,
          currentCareerGoals: currentCareerGoals || 'Explore best-fit roles and build job readiness',
        }),
      });
      onComplete(res.fullName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save onboarding profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-8 py-6 border-b border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-indigo-700 mb-1">Student Onboarding · Step {step} of 3</p>
            <h1 className="font-display text-2xl font-bold text-slate-950">Calibrate Your CareerOS Profile</h1>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`w-7 h-7 rounded-lg flex items-center justify-center font-semibold ${
                  step === n ? 'bg-indigo-600 text-white' : step > n ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {step > n ? <CheckCircle2 className="w-4 h-4" /> : n}
              </span>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">01. Academic Background</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Educational Qualification</label>
                  <input
                    type="text"
                    required
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    placeholder="e.g., B.Tech Computer Science"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">College / University Name</label>
                  <input
                    type="text"
                    required
                    value={collegeName}
                    onChange={(e) => setCollegeName(e.target.value)}
                    placeholder="Your institution"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Department / Major</label>
                  <input
                    type="text"
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Graduation Year</label>
                  <input
                    type="number"
                    min={2022}
                    max={2032}
                    required
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">02. Skills, Projects & Experience</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Technical Skills (comma-separated)</label>
                <input
                  type="text"
                  value={techSkillsText}
                  onChange={(e) => setTechSkillsText(e.target.value)}
                  placeholder="Python, React, SQL, Data Analysis"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Non-Technical & Soft Skills (comma-separated)</label>
                <input
                  type="text"
                  value={softSkillsText}
                  onChange={(e) => setSoftSkillsText(e.target.value)}
                  placeholder="Communication, Leadership, Critical Thinking"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Certifications (comma-separated)</label>
                  <input
                    type="text"
                    value={certificationsText}
                    onChange={(e) => setCertificationsText(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Projects (comma-separated)</label>
                  <input
                    type="text"
                    value={projectsText}
                    onChange={(e) => setProjectsText(e.target.value)}
                    placeholder="Library DB System, Weather App"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Internship Experience (if any)</label>
                <input
                  type="text"
                  value={internshipExperience}
                  onChange={(e) => setInternshipExperience(e.target.value)}
                  placeholder="e.g., Summer Campus Lab Intern, or leave blank if none yet"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">03. Interests & Career Goals</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Areas of Interest (comma-separated)</label>
                <input
                  type="text"
                  value={interestsText}
                  onChange={(e) => setInterestsText(e.target.value)}
                  placeholder="AI Engineering, Data Analytics, Product Management"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Industries (comma-separated)</label>
                <input
                  type="text"
                  value={industriesText}
                  onChange={(e) => setIndustriesText(e.target.value)}
                  placeholder="Enterprise SaaS, FinTech, HealthTech"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Current Career Goal (or write &ldquo;Unsure — help me explore&rdquo;)</label>
                <input
                  type="text"
                  value={currentCareerGoals}
                  onChange={(e) => setCurrentCareerGoals(e.target.value)}
                  placeholder="e.g., Land a Software Engineering Internship or Unsure"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Long-Term Career Aspirations</label>
                <textarea
                  rows={3}
                  value={careerAspirations}
                  onChange={(e) => setCareerAspirations(e.target.value)}
                  placeholder="Describe where you hope to grow over the next 2-4 years..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Previous
              </button>
            ) : (
              <span />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving Profile...' : 'Enter Student Dashboard'}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

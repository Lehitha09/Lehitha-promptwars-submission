import { useEffect, useState, type FormEvent } from 'react';
import { apiFetch } from '../../lib/api';

interface ProfileSettingsTabProps {
  onNameUpdated: (newName: string) => void;
}

export default function ProfileSettingsTab({ onNameUpdated }: ProfileSettingsTabProps) {
  const [fullName, setFullName] = useState('');
  const [qualification, setQualification] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [department, setDepartment] = useState('');
  const [graduationYear, setGraduationYear] = useState(2027);
  const [techSkills, setTechSkills] = useState('');
  const [softSkills, setSoftSkills] = useState('');
  const [interests, setInterests] = useState('');
  const [industries, setIndustries] = useState('');
  const [internshipExperience, setInternshipExperience] = useState('');
  const [currentCareerGoals, setCurrentCareerGoals] = useState('');
  const [careerAspirations, setCareerAspirations] = useState('');

  const [prefs, setPrefs] = useState({
    daily_tasks: true,
    opportunities: true,
    mentorship: true,
    events: true,
    community: true,
  });

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{
      profile: {
        fullName: string;
        qualification: string;
        collegeName: string;
        department: string;
        graduationYear: number;
        technicalSkills: string[];
        nonTechnicalSkills: string[];
        interests: string[];
        preferredIndustries: string[];
        internshipExperience: string;
        currentCareerGoals: string;
        careerAspirations: string;
      };
    }>('/api/student/profile').then((res) => {
      const p = res.profile;
      setFullName(p.fullName);
      setQualification(p.qualification);
      setCollegeName(p.collegeName);
      setDepartment(p.department);
      setGraduationYear(p.graduationYear);
      setTechSkills(p.technicalSkills.join(', '));
      setSoftSkills(p.nonTechnicalSkills.join(', '));
      setInterests(p.interests.join(', '));
      setIndustries(p.preferredIndustries.join(', '));
      setInternshipExperience(p.internshipExperience);
      setCurrentCareerGoals(p.currentCareerGoals);
      setCareerAspirations(p.careerAspirations);
    });

    apiFetch<{ preferences?: Record<string, number> }>('/api/notifications').then((res) => {
      if (res.preferences) {
        setPrefs({
          daily_tasks: Boolean(res.preferences.daily_tasks),
          opportunities: Boolean(res.preferences.opportunities),
          mentorship: Boolean(res.preferences.mentorship),
          events: Boolean(res.preferences.events),
          community: Boolean(res.preferences.community),
        });
      }
    });
  }, []);

  const splitList = (raw: string) => raw.split(',').map((s) => s.trim()).filter(Boolean);

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    await apiFetch('/api/student/onboarding', {
      method: 'PUT',
      body: JSON.stringify({
        fullName,
        qualification,
        collegeName,
        department,
        graduationYear,
        technicalSkills: splitList(techSkills),
        nonTechnicalSkills: splitList(softSkills),
        interests: splitList(interests),
        preferredIndustries: splitList(industries),
        internshipExperience,
        currentCareerGoals,
        careerAspirations,
      }),
    });
    await apiFetch('/api/notifications/preferences', {
      method: 'PUT',
      body: JSON.stringify(prefs),
    });
    onNameUpdated(fullName);
    setSaving(false);
    setSavedMsg('Profile and notification preferences saved.');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold text-slate-950">Profile & Notification Settings</h1>
        <p className="text-sm text-slate-600 mt-1">
          Keep your academic credentials, skill profile, and alert preferences up to date.
        </p>
      </div>

      {savedMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
          {savedMsg}
        </div>
      )}

      <form onSubmit={saveProfile} className="space-y-4 text-xs">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">College / University</label>
            <input
              type="text"
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Qualification</label>
            <input
              type="text"
              value={qualification}
              onChange={(e) => setQualification(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Department</label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Graduation Year</label>
            <input
              type="number"
              value={graduationYear}
              onChange={(e) => setGraduationYear(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Current Career Goal</label>
            <input
              type="text"
              value={currentCareerGoals}
              onChange={(e) => setCurrentCareerGoals(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">Technical Skills (comma-separated)</label>
          <input
            type="text"
            value={techSkills}
            onChange={(e) => setTechSkills(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Non-Technical Skills (comma-separated)</label>
          <input
            type="text"
            value={softSkills}
            onChange={(e) => setSoftSkills(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Interests & Preferred Industries</label>
          <div className="grid sm:grid-cols-2 gap-4">
            <input
              type="text"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              placeholder="Interests"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              type="text"
              value={industries}
              onChange={(e) => setIndustries(e.target.value)}
              placeholder="Industries"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Internship Experience</label>
          <input
            type="text"
            value={internshipExperience}
            onChange={(e) => setInternshipExperience(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Career Aspirations</label>
          <textarea
            rows={2}
            value={careerAspirations}
            onChange={(e) => setCareerAspirations(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-2">
          <p className="font-semibold text-slate-900">Notification Preferences</p>
          <div className="flex flex-wrap gap-4">
            {([
              ['daily_tasks', 'Daily Tasks & Streaks'],
              ['opportunities', 'Opportunities & Deadlines'],
              ['mentorship', 'Mentorship Updates'],
              ['events', 'Events & Webinars'],
              ['community', 'Community Replies'],
            ] as const).map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={(e) => setPrefs((prev) => ({ ...prev, [key]: e.target.checked }))}
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}

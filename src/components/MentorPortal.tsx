import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, CheckCircle2, Clock, LogOut, Plus, Star, Trash2, Users, XCircle } from 'lucide-react';
import { apiFetch, type ApiUser } from '../lib/api';

interface MentorPortalProps {
  user: ApiUser;
  onLogout: () => void;
}

interface MentorDashboardData {
  profile: {
    designation: string;
    organization: string;
    industry: string;
    education: string;
    years_experience: number;
    expertise_json: string;
    achievements: string;
    mentorship_interests_json: string;
    verification_status: string;
    bio: string;
    rating_avg: number;
    review_count: number;
    privacy_level: string;
  };
  availability: Array<{ id: number; day_label: string; time_slot: string; is_booked: number }>;
  requests: Array<{
    id: number;
    student_name: string;
    student_email: string;
    college_name: string;
    department: string;
    graduation_year: number;
    current_career_goals: string;
    topic: string;
    message: string;
    preferred_slot: string;
    status: string;
  }>;
  sessions: Array<{
    id: number;
    student_name: string | null;
    title: string;
    session_type: string;
    scheduled_at: string;
    status: string;
    meeting_link: string;
    student_goals: string;
    shared_resources: string;
  }>;
  reviews: Array<{ id: number; student_name: string; rating: number; comment: string; created_at: string }>;
}

export default function MentorPortal({ user, onLogout }: MentorPortalProps) {
  const [data, setData] = useState<MentorDashboardData | null>(null);
  const [tab, setTab] = useState<'requests' | 'sessions' | 'availability' | 'profile'>('requests');
  const [dayLabel, setDayLabel] = useState('Thu');
  const [timeSlot, setTimeSlot] = useState('Thu 17:00 - 17:45 UTC');

  // Group session creator
  const [groupTitle, setGroupTitle] = useState('');
  const [groupTime, setGroupTime] = useState('');
  const [groupDesc, setGroupDesc] = useState('');

  // Profile form
  const [designation, setDesignation] = useState('');
  const [organization, setOrganization] = useState('');
  const [industry, setIndustry] = useState('');
  const [education, setEducation] = useState('');
  const [yearsExp, setYearsExp] = useState(5);
  const [expertiseText, setExpertiseText] = useState('');
  const [bio, setBio] = useState('');
  const [privacyLevel, setPrivacyLevel] = useState('students_only');

  const [resourceInputs, setResourceInputs] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const loadDashboard = async () => {
    const res = await apiFetch<MentorDashboardData>('/api/mentor/dashboard');
    setData(res);
    if (res.profile) {
      setDesignation(res.profile.designation);
      setOrganization(res.profile.organization);
      setIndustry(res.profile.industry);
      setEducation(res.profile.education);
      setYearsExp(res.profile.years_experience);
      setExpertiseText((JSON.parse(res.profile.expertise_json || '[]') as string[]).join(', '));
      setBio(res.profile.bio);
      setPrivacyLevel(res.profile.privacy_level || 'students_only');
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const decideRequest = async (id: number, decision: 'accepted' | 'rejected') => {
    await apiFetch(`/api/mentor/requests/${id}`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    setMsg(`Mentorship request ${decision}.`);
    await loadDashboard();
  };

  const addSlot = async (e: FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/mentor/availability', {
      method: 'POST',
      body: JSON.stringify({ dayLabel, timeSlot }),
    });
    await loadDashboard();
  };

  const deleteSlot = async (id: number) => {
    await apiFetch(`/api/mentor/availability/${id}`, { method: 'DELETE' });
    await loadDashboard();
  };

  const createGroupSession = async (e: FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/mentor/sessions', {
      method: 'POST',
      body: JSON.stringify({ title: groupTitle, scheduledAt: groupTime, studentGoals: groupDesc }),
    });
    setGroupTitle('');
    setGroupTime('');
    setGroupDesc('');
    setMsg('Group mentoring session published.');
    await loadDashboard();
  };

  const updateSession = async (id: number, status?: string, sharedResources?: string) => {
    await apiFetch(`/api/mentor/sessions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, sharedResources }),
    });
    await loadDashboard();
  };

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/mentor/profile', {
      method: 'PUT',
      body: JSON.stringify({
        designation,
        organization,
        industry,
        education,
        yearsExperience: yearsExp,
        expertise: expertiseText.split(',').map((s) => s.trim()).filter(Boolean),
        bio,
        privacyLevel,
      }),
    });
    setMsg('Mentor profile updated.');
    await loadDashboard();
  };

  if (!data) {
    return <div className="min-h-screen bg-slate-50 p-10 text-sm text-slate-500">Loading Mentor Portal...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="font-display text-lg font-bold text-slate-950">CareerOS Mentor Portal</span>
          <span className="text-xs text-slate-500">
            Status: <strong className="capitalize text-indigo-700">{data.profile.verification_status}</strong>
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs font-semibold text-slate-700 hidden sm:inline">{user.fullName}</span>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        {msg && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            {msg}
          </div>
        )}

        <div className="grid sm:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Pending Requests</p>
            <p className="font-mono text-2xl font-bold tabular-nums mt-1">
              {data.requests.filter((r) => r.status === 'pending').length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Active Sessions</p>
            <p className="font-mono text-2xl font-bold tabular-nums mt-1">{data.sessions.length}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Open Time Slots</p>
            <p className="font-mono text-2xl font-bold tabular-nums mt-1">{data.availability.length}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Student Rating</p>
            <p className="font-mono text-2xl font-bold tabular-nums mt-1 inline-flex items-center gap-1.5">
              <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
              {data.profile.rating_avg || 5.0}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {[
            { id: 'requests', label: 'Mentorship Requests', icon: Users },
            { id: 'sessions', label: 'Sessions & Group Clinics', icon: Calendar },
            { id: 'availability', label: 'Availability Slots', icon: Clock },
            { id: 'profile', label: 'Profile & Privacy', icon: Star },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as 'requests' | 'sessions' | 'availability' | 'profile')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  tab === t.id ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        {tab === 'requests' && (
          <div className="space-y-4">
            {data.requests.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
                No student mentorship requests yet.
              </div>
            ) : (
              data.requests.map((r) => (
                <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 text-xs">
                    <p className="text-indigo-700 font-semibold capitalize">
                      {r.status} · Requested Slot: {r.preferred_slot}
                    </p>
                    <h3 className="font-display text-base font-bold text-slate-950">{r.topic}</h3>
                    <p className="text-slate-700">
                      Student: <strong>{r.student_name}</strong> ({r.department || 'Student'} · {r.college_name || 'University'})
                    </p>
                    {r.current_career_goals && (
                      <p className="text-slate-600">Student Goal: {r.current_career_goals}</p>
                    )}
                    <p className="text-slate-600 pt-1">{r.message}</p>
                  </div>
                  {r.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => decideRequest(r.id, 'accepted')}
                        className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Accept & Schedule
                      </button>
                      <button
                        type="button"
                        onClick={() => decideRequest(r.id, 'rejected')}
                        className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Decline
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'sessions' && (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 h-fit space-y-4">
              <h2 className="font-display text-base font-bold text-slate-950">Host a Group Mentoring Session</h2>
              <form onSubmit={createGroupSession} className="space-y-3 text-xs">
                <input
                  type="text"
                  required
                  value={groupTitle}
                  onChange={(e) => setGroupTitle(e.target.value)}
                  placeholder="Workshop or Q&A Title"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  required
                  value={groupTime}
                  onChange={(e) => setGroupTime(e.target.value)}
                  placeholder="Schedule (e.g., 2026-12-21 18:00 UTC)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
                <textarea
                  rows={3}
                  value={groupDesc}
                  onChange={(e) => setGroupDesc(e.target.value)}
                  placeholder="Topics & audience..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 font-semibold text-white bg-indigo-600 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Publish Group Session
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {data.sessions.map((s) => (
                <div key={s.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-indigo-700 font-semibold capitalize">
                        {s.session_type.replace('_', ' ')} · {s.scheduled_at} · {s.status}
                      </p>
                      <h3 className="font-display text-base font-bold text-slate-950">{s.title}</h3>
                      {s.student_name && <p className="text-slate-600">Student: {s.student_name}</p>}
                    </div>
                    {s.status === 'upcoming' && (
                      <button
                        type="button"
                        onClick={() => updateSession(s.id, 'completed')}
                        className="px-3 py-1.5 font-semibold bg-slate-950 text-white rounded-lg cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={resourceInputs[s.id] ?? s.shared_resources ?? ''}
                      onChange={(e) => setResourceInputs((prev) => ({ ...prev, [s.id]: e.target.value }))}
                      placeholder="Share links or reading notes with the student..."
                      className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => updateSession(s.id, undefined, resourceInputs[s.id] ?? '')}
                      className="px-3 py-1.5 font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      Share Resource
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'availability' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-2xl space-y-4">
            <h2 className="font-display text-base font-bold text-slate-950">Manage Available Time Slots</h2>
            <form onSubmit={addSlot} className="flex flex-col sm:flex-row gap-3 text-xs">
              <input
                type="text"
                value={dayLabel}
                onChange={(e) => setDayLabel(e.target.value)}
                placeholder="Day (e.g., Thu)"
                className="w-28 px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                placeholder="e.g., Thu 17:00 - 17:45 UTC"
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-2 font-semibold text-white bg-indigo-600 rounded-lg cursor-pointer"
              >
                Add Slot
              </button>
            </form>
            <div className="space-y-2 pt-2">
              {data.availability.map((slot) => (
                <div key={slot.id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-800">{slot.time_slot}</span>
                  <button
                    type="button"
                    onClick={() => deleteSlot(slot.id)}
                    className="text-slate-500 hover:text-red-600 cursor-pointer"
                    aria-label="Remove slot"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <form onSubmit={saveProfile} className="bg-white border border-slate-200 rounded-xl p-6 max-w-3xl space-y-4 text-xs">
            <h2 className="font-display text-base font-bold text-slate-950">Mentor Profile & Consent Controls</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="Designation"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="Organization"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="Industry"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="text"
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                placeholder="Education Background"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="number"
                value={yearsExp}
                onChange={(e) => setYearsExp(Number(e.target.value))}
                placeholder="Years Experience"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <select
                value={privacyLevel}
                onChange={(e) => setPrivacyLevel(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="students_only">Visible to Signed-In Students Only</option>
                <option value="public_directory">Visible in Public Mentor Showcase</option>
              </select>
            </div>
            <input
              type="text"
              value={expertiseText}
              onChange={(e) => setExpertiseText(e.target.value)}
              placeholder="Technical Expertise (comma-separated)"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Mentoring focus & bio"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2.5 font-semibold text-white bg-indigo-600 rounded-lg cursor-pointer"
            >
              Save Mentor Settings
            </button>
          </form>
        )}
      </main>
    </div>
  );
}

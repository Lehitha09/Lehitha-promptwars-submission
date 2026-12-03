import { useEffect, useState, type FormEvent } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ShieldCheck, Users, Briefcase, Calendar, Flag, LogOut, Trash2, CheckCircle2 } from 'lucide-react';
import { apiFetch, type ApiUser } from '../lib/api';

interface AdminPortalProps {
  user: ApiUser;
  onLogout: () => void;
}

interface AdminOverview {
  stats: {
    totalStudents: number;
    totalMentors: number;
    pendingMentors: number;
    totalSessions: number;
    totalApplications: number;
    openReports: number;
  };
  users: Array<{
    id: number;
    email: string;
    full_name: string;
    role: string;
    status: string;
    is_sample_demo: number;
    verification_status: string | null;
    designation: string | null;
    organization: string | null;
  }>;
  reports: Array<{
    id: number;
    reporter_name: string;
    target_type: string;
    target_id: number;
    reason: string;
    status: string;
  }>;
  opportunities: Array<{
    id: number;
    title: string;
    company: string;
    type: string;
    deadline: string;
    source_label: string;
  }>;
  events: Array<{ id: number; title: string; event_type: string; speaker_name: string; scheduled_at: string }>;
  posts: Array<{ id: number; author_name: string; channel: string; title: string }>;
  reviews: Array<{ id: number; student_name: string; mentor_name: string; rating: number; comment: string }>;
}

export default function AdminPortal({ user, onLogout }: AdminPortalProps) {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<'analytics' | 'users' | 'content' | 'moderation'>('analytics');

  // New Opportunity form
  const [jobTitle, setJobTitle] = useState('');
  const [jobCompany, setJobCompany] = useState('');
  const [jobType, setJobType] = useState('internship');
  const [jobLocation, setJobLocation] = useState('Remote');
  const [jobDeadline, setJobDeadline] = useState('2027-01-31');
  const [jobDesc, setJobDesc] = useState('');

  // New Event form
  const [evTitle, setEvTitle] = useState('');
  const [evType, setEvType] = useState('campus');
  const [evSpeaker, setEvSpeaker] = useState('');
  const [evSchedule, setEvSchedule] = useState('');
  const [evDesc, setEvDesc] = useState('');

  const [msg, setMsg] = useState<string | null>(null);

  const loadOverview = async () => {
    const res = await apiFetch<AdminOverview>('/api/admin/overview');
    setData(res);
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const verifyMentor = async (id: number, status: 'verified' | 'rejected') => {
    await apiFetch(`/api/admin/mentors/${id}/verify`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    setMsg(`Mentor verification marked ${status}.`);
    await loadOverview();
  };

  const toggleUserStatus = async (id: number, current: string) => {
    const next = current === 'active' ? 'suspended' : 'active';
    await apiFetch(`/api/admin/users/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: next }),
    });
    await loadOverview();
  };

  const createOpportunity = async (e: FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/opportunities', {
      method: 'POST',
      body: JSON.stringify({
        title: jobTitle,
        company: jobCompany,
        type: jobType,
        location: jobLocation,
        deadline: jobDeadline,
        description: jobDesc,
      }),
    });
    setJobTitle('');
    setJobCompany('');
    setJobDesc('');
    setMsg('Verified opportunity listing published.');
    await loadOverview();
  };

  const deleteOpportunity = async (id: number) => {
    await apiFetch(`/api/admin/opportunities/${id}`, { method: 'DELETE' });
    await loadOverview();
  };

  const createEvent = async (e: FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/events', {
      method: 'POST',
      body: JSON.stringify({
        title: evTitle,
        eventType: evType,
        speakerName: evSpeaker,
        scheduledAt: evSchedule,
        description: evDesc,
      }),
    });
    setEvTitle('');
    setEvSpeaker('');
    setEvSchedule('');
    setEvDesc('');
    setMsg('Career event published.');
    await loadOverview();
  };

  const resolveReport = async (id: number, status: 'resolved' | 'dismissed') => {
    await apiFetch(`/api/admin/reports/${id}`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    await loadOverview();
  };

  const deletePost = async (id: number) => {
    await apiFetch(`/api/admin/posts/${id}`, { method: 'DELETE' });
    await loadOverview();
  };

  if (!data) {
    return <div className="min-h-screen bg-slate-50 p-10 text-sm text-slate-500">Loading Admin Portal...</div>;
  }

  const chartData = [
    { metric: 'Students', count: data.stats.totalStudents },
    { metric: 'Mentors', count: data.stats.totalMentors },
    { metric: 'Sessions', count: data.stats.totalSessions },
    { metric: 'Applications', count: data.stats.totalApplications },
    { metric: 'Open Reports', count: data.stats.openReports },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-slate-950 text-white px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-indigo-400" />
          <span className="font-display text-lg font-bold">CareerOS Admin Console</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-slate-300 hidden sm:inline">{user.email}</span>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 rounded-lg cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {msg && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            {msg}
          </div>
        )}

        <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'Students', val: data.stats.totalStudents },
            { label: 'Mentors', val: data.stats.totalMentors },
            { label: 'Pending Verify', val: data.stats.pendingMentors },
            { label: 'Sessions', val: data.stats.totalSessions },
            { label: 'Applications', val: data.stats.totalApplications },
            { label: 'Open Reports', val: data.stats.openReports },
          ].map((k) => (
            <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">{k.label}</p>
              <p className="font-mono text-2xl font-bold text-slate-950 tabular-nums mt-1">{k.val}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {[
            { id: 'analytics', label: 'Platform Analytics', icon: ShieldCheck },
            { id: 'users', label: 'Users & Mentor Verification', icon: Users },
            { id: 'content', label: 'Jobs & Events Manager', icon: Briefcase },
            { id: 'moderation', label: 'Moderation & Feedback', icon: Flag },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as 'analytics' | 'users' | 'content' | 'moderation')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  tab === t.id ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        {tab === 'analytics' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-950">Ecosystem Activity Overview</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-bold text-slate-950">Registered Accounts & Mentor Verification</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Verification / Type</th>
                    <th className="py-3 px-4">Account Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-semibold text-slate-900">{u.full_name}</td>
                      <td className="py-3 px-4 text-slate-600">{u.email}</td>
                      <td className="py-3 px-4 capitalize">{u.role}</td>
                      <td className="py-3 px-4 capitalize">
                        {u.role === 'mentor' ? u.verification_status : u.is_sample_demo ? 'Sample Demo' : 'Standard'}
                      </td>
                      <td className="py-3 px-4 capitalize font-semibold">{u.status}</td>
                      <td className="py-3 px-4 text-right space-x-2">
                        {u.role === 'mentor' && u.verification_status !== 'verified' && (
                          <button
                            type="button"
                            onClick={() => verifyMentor(u.id, 'verified')}
                            className="px-2.5 py-1 bg-emerald-600 text-white rounded cursor-pointer"
                          >
                            Verify Mentor
                          </button>
                        )}
                        {u.role !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => toggleUserStatus(u.id, u.status)}
                            className="px-2.5 py-1 border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                          >
                            {u.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'content' && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-950">Publish Opportunity Listing</h2>
              <form onSubmit={createOpportunity} className="space-y-3 text-xs">
                <input
                  type="text"
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Role Title"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={jobCompany}
                    onChange={(e) => setJobCompany(e.target.value)}
                    placeholder="Company"
                    className="px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <select
                    value={jobType}
                    onChange={(e) => setJobType(e.target.value)}
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="internship">Internship</option>
                    <option value="entry_level">Entry Level</option>
                    <option value="graduate_trainee">Graduate Trainee</option>
                    <option value="remote">Remote</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={jobLocation}
                    onChange={(e) => setJobLocation(e.target.value)}
                    placeholder="Location"
                    className="px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <input
                    type="date"
                    required
                    value={jobDeadline}
                    onChange={(e) => setJobDeadline(e.target.value)}
                    className="px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  value={jobDesc}
                  onChange={(e) => setJobDesc(e.target.value)}
                  placeholder="Role description..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
                <button type="submit" className="px-4 py-2 font-semibold text-white bg-indigo-600 rounded-lg cursor-pointer">
                  Add Opportunity
                </button>
              </form>

              <div className="pt-4 border-t border-slate-100 space-y-2">
                {data.opportunities.map((op) => (
                  <div key={op.id} className="flex items-center justify-between text-xs p-2.5 border border-slate-200 rounded-lg">
                    <div>
                      <p className="font-semibold text-slate-900">{op.title}</p>
                      <p className="text-slate-500">
                        {op.company} · {op.source_label}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteOpportunity(op.id)}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-950">Publish Career Event / Webinar</h2>
              <form onSubmit={createEvent} className="space-y-3 text-xs">
                <input
                  type="text"
                  required
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="Event Title"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={evType}
                    onChange={(e) => setEvType(e.target.value)}
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="campus">Campus Career Event</option>
                    <option value="workshop">Workshop</option>
                    <option value="webinar">Webinar</option>
                    <option value="conference">Conference</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={evSpeaker}
                    onChange={(e) => setEvSpeaker(e.target.value)}
                    placeholder="Speaker Name"
                    className="px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={evSchedule}
                  onChange={(e) => setEvSchedule(e.target.value)}
                  placeholder="Schedule (e.g., 2026-12-23 16:00 UTC)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
                <textarea
                  rows={2}
                  required
                  value={evDesc}
                  onChange={(e) => setEvDesc(e.target.value)}
                  placeholder="Event description..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
                <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 font-semibold text-white bg-slate-950 rounded-lg cursor-pointer">
                  <Calendar className="w-3.5 h-3.5" /> Publish Event
                </button>
              </form>
              <div className="pt-4 border-t border-slate-100 space-y-2">
                {data.events.map((ev) => (
                  <div key={ev.id} className="p-2.5 border border-slate-200 rounded-lg text-xs">
                    <p className="font-semibold text-slate-900">{ev.title}</p>
                    <p className="text-slate-500">
                      {ev.speaker_name} · {ev.scheduled_at}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'moderation' && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-slate-950">Reported Accounts & Content</h2>
              {data.reports.length === 0 ? (
                <p className="text-xs text-slate-500">No reports filed.</p>
              ) : (
                data.reports.map((r) => (
                  <div key={r.id} className="p-3 rounded-lg border border-slate-200 text-xs flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900 capitalize">
                        {r.target_type} #{r.target_id} · {r.status}
                      </p>
                      <p className="text-slate-600">{r.reason}</p>
                      <p className="text-slate-400">Reported by {r.reporter_name}</p>
                    </div>
                    {r.status === 'open' && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => resolveReport(r.id, 'resolved')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 text-white rounded cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Resolve
                        </button>
                        <button
                          type="button"
                          onClick={() => resolveReport(r.id, 'dismissed')}
                          className="px-2.5 py-1 border border-slate-300 rounded cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-950">Community Posts & Mentor Feedback</h2>
              <div className="space-y-2">
                {data.posts.map((p) => (
                  <div key={p.id} className="p-3 rounded-lg border border-slate-200 text-xs flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">{p.title}</p>
                      <p className="text-slate-500">
                        {p.author_name} · {p.channel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deletePost(p.id)}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-semibold text-slate-700">Recent Mentor Reviews</p>
                {data.reviews.map((rev) => (
                  <div key={rev.id} className="p-2.5 rounded-lg bg-slate-50 text-xs">
                    <p className="font-semibold text-slate-900">
                      {rev.mentor_name} · {rev.rating}/5 by {rev.student_name}
                    </p>
                    <p className="text-slate-600">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

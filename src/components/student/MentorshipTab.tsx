import { useEffect, useState, type FormEvent } from 'react';
import { Users, Calendar, GraduationCap, Star, Sparkles, Loader2, Flag } from 'lucide-react';
import { apiFetch } from '../../lib/api';

type SubTab = 'discover' | 'sessions' | 'group' | 'alumni';

interface MentorItem {
  id: number;
  full_name: string;
  avatar_url: string;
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
  is_sample_demo: number;
  slots: Array<{ id: number; day_label: string; time_slot: string }>;
  reviews: Array<{ id: number; student_name: string; rating: number; comment: string }>;
}

interface SessionItem {
  id: number;
  mentor_id: number;
  mentor_name: string;
  mentor_designation: string;
  mentor_org: string;
  title: string;
  session_type: 'one_on_one' | 'group';
  scheduled_at: string;
  status: string;
  meeting_link: string;
  student_goals: string;
  shared_resources: string;
  ai_questions_json: string;
  notesList: Array<{ id: number; raw_notes: string; ai_summary: string; action_items_json: string }>;
}

interface RequestItem {
  id: number;
  mentor_name: string;
  topic: string;
  preferred_slot: string;
  status: string;
}

interface AlumniItem {
  id: number;
  user_id: number | null;
  full_name: string;
  avatar_url: string;
  college_name: string;
  graduation_year: number;
  degree: string;
  current_role: string;
  organization: string;
  industry: string;
  career_journey: string;
  open_to_mentoring: number;
  verified_alumni: number;
  is_sample_demo: number;
}

export default function MentorshipTab() {
  const [subTab, setSubTab] = useState<SubTab>('discover');
  const [mentors, setMentors] = useState<MentorItem[]>([]);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [alumni, setAlumni] = useState<AlumniItem[]>([]);

  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState('All');
  const [selectedMentor, setSelectedMentor] = useState<MentorItem | null>(null);
  const [bookTopic, setBookTopic] = useState('');
  const [bookSlot, setBookSlot] = useState('');
  const [bookMessage, setBookMessage] = useState('');

  // Session AI prep & review
  const [notesInput, setNotesInput] = useState<Record<number, string>>({});
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewMentorId, setReviewMentorId] = useState<number | null>(null);

  const [loading, setLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [mRes, sRes, aRes] = await Promise.all([
        apiFetch<{ mentors: MentorItem[] }>('/api/mentors'),
        apiFetch<{ sessions: SessionItem[]; requests: RequestItem[] }>('/api/mentorship/sessions'),
        apiFetch<{ alumni: AlumniItem[] }>('/api/alumni'),
      ]);
      setMentors(mRes.mentors);
      setSessions(sRes.sessions);
      setRequests(sRes.requests);
      setAlumni(aRes.alumni);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const submitBooking = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedMentor) return;
    setError(null);
    setFeedbackMsg(null);
    try {
      await apiFetch('/api/mentors/request', {
        method: 'POST',
        body: JSON.stringify({
          mentorId: selectedMentor.id,
          topic: bookTopic,
          preferredSlot: bookSlot || selectedMentor.slots[0]?.time_slot || 'Flexible next week',
          message: bookMessage,
        }),
      });
      setFeedbackMsg(`Mentorship request sent to ${selectedMentor.full_name}.`);
      setSelectedMentor(null);
      setBookTopic('');
      setBookMessage('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send mentorship request.');
    }
  };

  const runAiPrepQuestions = async (sessionId: number) => {
    setLoading(true);
    setError(null);
    try {
      await apiFetch(`/api/mentorship/sessions/${sessionId}/prep`, {
        method: 'POST',
        body: JSON.stringify({ mode: 'questions' }),
      });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to suggest questions.');
    } finally {
      setLoading(false);
    }
  };

  const organizeSessionNotes = async (sessionId: number) => {
    const rawNotes = notesInput[sessionId] || '';
    if (!rawNotes.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await apiFetch(`/api/mentorship/sessions/${sessionId}/prep`, {
        method: 'POST',
        body: JSON.stringify({ mode: 'organize_notes', rawNotes }),
      });
      setNotesInput((prev) => ({ ...prev, [sessionId]: '' }));
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to organize session notes.');
    } finally {
      setLoading(false);
    }
  };

  const submitReview = async (sessionId: number, mentorId: number) => {
    if (!reviewComment.trim()) return;
    await apiFetch('/api/mentorship/reviews', {
      method: 'POST',
      body: JSON.stringify({ sessionId, mentorId, rating: reviewRating, comment: reviewComment }),
    });
    setReviewMentorId(null);
    setReviewComment('');
    setFeedbackMsg('Thank you! Your mentor review has been submitted.');
    await loadAll();
  };

  const reportMentor = async (mentorId: number) => {
    await apiFetch('/api/reports', {
      method: 'POST',
      body: JSON.stringify({
        targetType: 'mentor',
        targetId: mentorId,
        reason: 'Flagged by student for administrator review',
      }),
    });
    setFeedbackMsg('Report submitted to platform moderators.');
  };

  const industries = ['All', ...Array.from(new Set(mentors.map((m) => m.industry).filter(Boolean)))];
  const filteredMentors = mentors.filter((m) => {
    const matchesInd = industryFilter === 'All' || m.industry === industryFilter;
    const q = search.toLowerCase();
    const matchesQ =
      !q ||
      m.full_name.toLowerCase().includes(q) ||
      m.designation.toLowerCase().includes(q) ||
      m.expertise_json.toLowerCase().includes(q) ||
      m.organization.toLowerCase().includes(q);
    return matchesInd && matchesQ;
  });

  const oneOnOneSessions = sessions.filter((s) => s.session_type === 'one_on_one');
  const groupSessions = sessions.filter((s) => s.session_type === 'group');

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="font-display text-xl font-bold text-slate-950">CareerOS Connect — Mentorship & Alumni</h1>
        <p className="text-sm text-slate-600 mt-1">
          Book 1:1 sessions with verified practitioners, join group workshops, prepare questions with AI, and connect with university alumni.
        </p>

        <div className="mt-5 flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {[
            { id: 'discover', label: 'Find a Mentor', icon: Users },
            { id: 'sessions', label: 'Sessions & AI Prep', icon: Calendar },
            { id: 'group', label: 'Group Workshops', icon: Sparkles },
            { id: 'alumni', label: 'Alumni Connect', icon: GraduationCap },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as SubTab)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  subTab === t.id ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}
      {feedbackMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">{feedbackMsg}</div>
      )}

      {subTab === 'discover' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search mentors by skill, role, or company..."
              className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {industries.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {filteredMentors.map((m) => {
              const expertise = JSON.parse(m.expertise_json || '[]') as string[];
              return (
                <div key={m.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                      {m.avatar_url ? (
                        <img src={m.avatar_url} alt={m.full_name} className="w-full h-full object-cover" />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-slate-500">
                          {m.is_sample_demo ? 'Sample Demo Mentor' : m.verification_status === 'verified' ? 'Verified Mentor' : 'Verification Pending'} ·{' '}
                          {m.years_experience} yrs exp
                        </p>
                        <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-amber-700">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          {m.rating_avg || 5.0} ({m.review_count})
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-slate-950 mt-0.5">{m.full_name}</h3>
                      <p className="text-sm font-medium text-indigo-700">
                        {m.designation} · {m.organization}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{m.education}</p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">{m.bio}</p>
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-900">Expertise:</span> {expertise.join(' · ') || m.industry}
                  </p>
                  {m.achievements && (
                    <p className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-900">Highlights:</span> {m.achievements}
                    </p>
                  )}

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => reportMentor(m.id)}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600 cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5" /> Report
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMentor(m);
                        setBookSlot(m.slots[0]?.time_slot || '');
                      }}
                      className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
                    >
                      Request 1:1 Session
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {selectedMentor && (
            <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
              <form
                onSubmit={submitBooking}
                className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
              >
                <h3 className="font-display text-lg font-bold text-slate-950">
                  Book 1:1 Session with {selectedMentor.full_name}
                </h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Session Topic</label>
                  <input
                    type="text"
                    required
                    value={bookTopic}
                    onChange={(e) => setBookTopic(e.target.value)}
                    placeholder="e.g., Portfolio Review & Internship Roadmap"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Select Available Time Slot</label>
                  <select
                    value={bookSlot}
                    onChange={(e) => setBookSlot(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {selectedMentor.slots.length > 0 ? (
                      selectedMentor.slots.map((s) => (
                        <option key={s.id} value={s.time_slot}>
                          {s.time_slot}
                        </option>
                      ))
                    ) : (
                      <option value="Flexible — propose via message">Flexible — propose via message</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Questions & Career Goal Context</label>
                  <textarea
                    rows={3}
                    required
                    value={bookMessage}
                    onChange={(e) => setBookMessage(e.target.value)}
                    placeholder="Share what you hope to cover so your mentor can prepare..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedMentor(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg cursor-pointer"
                  >
                    Send Request
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {subTab === 'sessions' && (
        <div className="space-y-6">
          {requests.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-slate-950">Sent Mentorship Requests</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {requests.map((r) => (
                  <div key={r.id} className="p-3 rounded-lg border border-slate-200 text-xs flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-900">{r.topic}</p>
                      <p className="text-slate-500">
                        {r.mentor_name} · {r.preferred_slot}
                      </p>
                    </div>
                    <span className="font-mono font-semibold capitalize text-indigo-700">{r.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4">
            {oneOnOneSessions.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
                No 1:1 sessions booked yet. Request a slot from the Find a Mentor tab.
              </div>
            ) : (
              oneOnOneSessions.map((s) => {
                const aiQuestions = JSON.parse(s.ai_questions_json || '[]') as string[];
                return (
                  <div key={s.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-3">
                      <div>
                        <p className="text-xs text-indigo-700 font-semibold capitalize">
                          {s.status} · {s.scheduled_at}
                        </p>
                        <h3 className="font-display text-lg font-bold text-slate-950">{s.title}</h3>
                        <p className="text-xs text-slate-600">
                          Mentor: {s.mentor_name} ({s.mentor_designation} · {s.mentor_org})
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => runAiPrepQuestions(s.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 cursor-pointer"
                        >
                          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          AI Suggest Questions
                        </button>
                        <button
                          type="button"
                          onClick={() => setReviewMentorId(reviewMentorId === s.id ? null : s.id)}
                          className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg cursor-pointer"
                        >
                          Leave Feedback
                        </button>
                      </div>
                    </div>

                    {s.shared_resources && (
                      <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200">
                        <span className="font-semibold">Shared by Mentor:</span> {s.shared_resources}
                      </p>
                    )}

                    {aiQuestions.length > 0 && (
                      <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                        <p className="font-semibold text-slate-900">AI Pre-Session Questions to Ask</p>
                        <ul className="list-disc pl-4 space-y-1 text-slate-700">
                          {aiQuestions.map((q) => <li key={q}>{q}</li>)}
                        </ul>
                      </div>
                    )}

                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-700">
                        Paste Session Notes — AI Will Convert Advice Into Action Items
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={notesInput[s.id] || ''}
                          onChange={(e) => setNotesInput((prev) => ({ ...prev, [s.id]: e.target.value }))}
                          placeholder="e.g., Mentor advised refactoring auth middleware, adding unit tests, and targeting 3 FinTech internships..."
                          className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => organizeSessionNotes(s.id)}
                          className="px-4 py-2 text-xs font-semibold text-white bg-slate-950 rounded-lg cursor-pointer"
                        >
                          Organize Notes
                        </button>
                      </div>
                    </div>

                    {s.notesList?.map((n) => (
                      <div key={n.id} className="p-3 rounded-lg border border-slate-200 text-xs space-y-1.5">
                        <p className="font-semibold text-slate-900">Organized Summary: {n.ai_summary}</p>
                        <ul className="list-disc pl-4 text-indigo-700">
                          {(JSON.parse(n.action_items_json || '[]') as string[]).map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ))}

                    {reviewMentorId === s.id && (
                      <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-3 text-xs">
                        <div className="flex items-center gap-3">
                          <label className="font-semibold">Rating:</label>
                          <select
                            value={reviewRating}
                            onChange={(e) => setReviewRating(Number(e.target.value))}
                            className="px-2 py-1 border border-slate-300 rounded bg-white"
                          >
                            {[5, 4, 3, 2, 1].map((n) => (
                              <option key={n} value={n}>
                                {n} Stars
                              </option>
                            ))}
                          </select>
                        </div>
                        <textarea
                          rows={2}
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Share honest feedback on the session..."
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => submitReview(s.id, s.mentor_id)}
                          className="px-4 py-1.5 font-semibold text-white bg-indigo-600 rounded-lg cursor-pointer"
                        >
                          Submit Review
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {subTab === 'group' && (
        <div className="grid md:grid-cols-2 gap-6">
          {groupSessions.map((g) => (
            <div key={g.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <p className="text-xs font-mono text-indigo-700 font-semibold">Group Workshop · {g.scheduled_at}</p>
              <h3 className="font-display text-lg font-bold text-slate-950">{g.title}</h3>
              <p className="text-xs text-slate-600">
                Hosted by {g.mentor_name} ({g.mentor_designation})
              </p>
              <p className="text-xs text-slate-700">{g.student_goals}</p>
            </div>
          ))}
        </div>
      )}

      {subTab === 'alumni' && (
        <div className="grid md:grid-cols-2 gap-6">
          {alumni.map((al) => (
            <div key={al.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                  {al.avatar_url ? (
                    <img src={al.avatar_url} alt={al.full_name} className="w-full h-full object-cover" />
                  ) : null}
                </div>
                <div>
                  <p className="text-xs text-slate-500">
                    {al.is_sample_demo ? 'Sample Alumni Profile' : 'Verified Alumnus'} · Class of {al.graduation_year}
                  </p>
                  <h3 className="font-display text-base font-bold text-slate-950">{al.full_name}</h3>
                  <p className="text-xs font-semibold text-indigo-700">
                    {al.current_role} at {al.organization}
                  </p>
                  <p className="text-xs text-slate-500">
                    {al.degree} · {al.college_name}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{al.career_journey}</p>
              {al.open_to_mentoring === 1 && al.user_id && (
                <button
                  type="button"
                  onClick={() => {
                    const match = mentors.find((m) => m.id === al.user_id);
                    if (match) {
                      setSubTab('discover');
                      setSelectedMentor(match);
                      setBookTopic(`Alumni Guidance: ${al.current_role}`);
                    }
                  }}
                  className="px-4 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg cursor-pointer"
                >
                  Request Alumni Guidance
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

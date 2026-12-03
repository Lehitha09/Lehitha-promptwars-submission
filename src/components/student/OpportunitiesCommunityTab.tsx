import { useEffect, useState, type FormEvent } from 'react';
import { Briefcase, CalendarDays, MessageSquare, ThumbsUp, Flag, ExternalLink } from 'lucide-react';
import { apiFetch } from '../../lib/api';

type SubTab = 'opportunities' | 'events' | 'community';

interface Opportunity {
  id: number;
  title: string;
  company: string;
  type: string;
  location: string;
  stipend_or_salary: string;
  deadline: string;
  apply_url: string;
  description: string;
  qualifications: string;
  required_skills_json: string;
  source_label: string;
  is_sample_demo: number;
}

interface Application {
  id: number;
  opportunity_id: number;
  status: 'interested' | 'saved' | 'applied' | 'interview_scheduled' | 'selected' | 'rejected';
  notes: string;
}

interface EventItem {
  id: number;
  title: string;
  event_type: string;
  speaker_name: string;
  scheduled_at: string;
  location_or_link: string;
  description: string;
  capacity: number;
  is_sample_demo: number;
}

interface PostItem {
  id: number;
  author_name: string;
  author_role: string;
  channel: string;
  title: string;
  body: string;
  post_type: string;
  likes_count: number;
  is_sample_demo: number;
  created_at: string;
  comments: Array<{ id: number; author_name: string; body: string }>;
}

export default function OpportunitiesCommunityTab() {
  const [subTab, setSubTab] = useState<SubTab>('opportunities');
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Events
  const [events, setEvents] = useState<EventItem[]>([]);
  const [registeredIds, setRegisteredIds] = useState<number[]>([]);

  // Community
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostChannel, setNewPostChannel] = useState('Full-Stack & AI Builders');
  const [newPostType, setNewPostType] = useState('discussion');
  const [newPostBody, setNewPostBody] = useState('');
  const [commentText, setCommentText] = useState<Record<number, string>>({});

  const [msg, setMsg] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [oRes, eRes, cRes] = await Promise.all([
        apiFetch<{ opportunities: Opportunity[]; applications: Application[] }>('/api/opportunities'),
        apiFetch<{ events: EventItem[]; registeredIds: number[] }>('/api/events'),
        apiFetch<{ posts: PostItem[] }>('/api/community/posts'),
      ]);
      setOpportunities(oRes.opportunities);
      setApplications(oRes.applications);
      setEvents(eRes.events);
      setRegisteredIds(eRes.registeredIds);
      setPosts(cRes.posts);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const updateAppStatus = async (opportunityId: number, status: string) => {
    const res = await apiFetch<{ applications: Application[] }>('/api/applications', {
      method: 'POST',
      body: JSON.stringify({ opportunityId, status }),
    });
    setApplications(res.applications);
  };

  const registerEvent = async (eventId: number) => {
    await apiFetch(`/api/events/${eventId}/register`, { method: 'POST' });
    setMsg('Registered for event! Confirmation added to your notifications.');
    await loadAll();
  };

  const createPost = async (e: FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/community/posts', {
      method: 'POST',
      body: JSON.stringify({
        channel: newPostChannel,
        title: newPostTitle,
        body: newPostBody,
        postType: newPostType,
      }),
    });
    setNewPostTitle('');
    setNewPostBody('');
    await loadAll();
  };

  const addComment = async (postId: number) => {
    const body = commentText[postId];
    if (!body?.trim()) return;
    await apiFetch(`/api/community/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    });
    setCommentText((prev) => ({ ...prev, [postId]: '' }));
    await loadAll();
  };

  const likePost = async (postId: number) => {
    await apiFetch(`/api/community/posts/${postId}/like`, { method: 'POST' });
    await loadAll();
  };

  const reportPost = async (postId: number) => {
    await apiFetch('/api/reports', {
      method: 'POST',
      body: JSON.stringify({ targetType: 'post', targetId: postId, reason: 'Reported for community moderation' }),
    });
    setMsg('Post flagged for moderator review.');
  };

  const filteredOpps = opportunities.filter((op) => {
    const matchesType = typeFilter === 'all' || op.type === typeFilter;
    const q = search.toLowerCase();
    const matchesQ =
      !q ||
      op.title.toLowerCase().includes(q) ||
      op.company.toLowerCase().includes(q) ||
      op.required_skills_json.toLowerCase().includes(q);
    return matchesType && matchesQ;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="font-display text-xl font-bold text-slate-950">Opportunities, Events & Peer Community</h1>
        <p className="text-sm text-slate-600 mt-1">
          Discover internships and entry-level opportunities, register for career webinars, and collaborate with student peers.
        </p>

        <div className="mt-5 flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {[
            { id: 'opportunities', label: 'Jobs & Internships', icon: Briefcase },
            { id: 'events', label: 'Events & Webinars', icon: CalendarDays },
            { id: 'community', label: 'Student Community', icon: MessageSquare },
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

      {msg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
          {msg}
        </div>
      )}

      {subTab === 'opportunities' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by role, company, or required skill..."
              className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">All Opportunity Types</option>
              <option value="internship">Internships</option>
              <option value="entry_level">Entry-Level Jobs</option>
              <option value="graduate_trainee">Graduate Trainee</option>
              <option value="remote">Remote</option>
              <option value="part_time">Part-Time</option>
            </select>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {filteredOpps.map((op) => {
              const app = applications.find((a) => a.opportunity_id === op.id);
              const reqSkills = JSON.parse(op.required_skills_json || '[]') as string[];
              return (
                <div key={op.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span>{op.source_label}</span>
                      <span className="font-mono">Due {op.deadline}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-950">{op.title}</h3>
                    <p className="text-sm font-medium text-indigo-700">
                      {op.company} · {op.location}
                    </p>
                    <p className="text-xs text-slate-600">{op.description}</p>
                    <p className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-900">Qualifications:</span> {op.qualifications}
                    </p>
                    <p className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-900">Skills:</span> {reqSkills.join(' · ')}
                    </p>
                    {op.stipend_or_salary && (
                      <p className="text-xs font-mono text-slate-700">Compensation: {op.stipend_or_salary}</p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <select
                      value={app?.status || ''}
                      onChange={(e) => e.target.value && updateAppStatus(op.id, e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">Track Status...</option>
                      <option value="interested">Interested</option>
                      <option value="saved">Saved / Bookmarked</option>
                      <option value="applied">Applied</option>
                      <option value="interview_scheduled">Interview Scheduled</option>
                      <option value="selected">Selected</option>
                      <option value="rejected">Rejected</option>
                    </select>
                    {op.apply_url && (
                      <a
                        href={op.apply_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                      >
                        External Board <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'events' && (
        <div className="grid md:grid-cols-2 gap-6">
          {events.map((ev) => {
            const isRegistered = registeredIds.includes(ev.id);
            return (
              <div key={ev.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <p className="text-xs font-mono text-indigo-700 font-semibold capitalize">
                    {ev.event_type} · {ev.scheduled_at} {ev.is_sample_demo ? '· Sample Event' : ''}
                  </p>
                  <h3 className="font-display text-lg font-bold text-slate-950">{ev.title}</h3>
                  <p className="text-xs font-medium text-slate-700">
                    Speaker: {ev.speaker_name} · {ev.location_or_link}
                  </p>
                  <p className="text-xs text-slate-600">{ev.description}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-500">Capacity: {ev.capacity}</span>
                  <button
                    type="button"
                    disabled={isRegistered}
                    onClick={() => registerEvent(ev.id)}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                      isRegistered
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    {isRegistered ? 'Registered' : 'Register & Remind Me'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'community' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 h-fit space-y-4">
            <h2 className="font-display text-base font-bold text-slate-950">Start a Discussion</h2>
            <form onSubmit={createPost} className="space-y-3 text-xs">
              <select
                value={newPostChannel}
                onChange={(e) => setNewPostChannel(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option>Full-Stack & AI Builders</option>
                <option>Data Analytics & ML</option>
                <option>Interview Prep & Internships</option>
                <option>Project Collaboration</option>
              </select>
              <select
                value={newPostType}
                onChange={(e) => setNewPostType(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="discussion">Career Discussion</option>
                <option value="collaboration">Project Collaboration</option>
                <option value="experience">Experience Sharing</option>
              </select>
              <input
                type="text"
                required
                value={newPostTitle}
                onChange={(e) => setNewPostTitle(e.target.value)}
                placeholder="Post title"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <textarea
                rows={4}
                required
                value={newPostBody}
                onChange={(e) => setNewPostBody(e.target.value)}
                placeholder="Share insights, ask peers, or recruit project collaborators..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="w-full py-2 font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
              >
                Publish Post
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 space-y-4">
            {posts.map((p) => (
              <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    {p.channel} · {p.post_type} {p.is_sample_demo ? '· Sample Post' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => reportPost(p.id)}
                    className="inline-flex items-center gap-1 hover:text-red-600 cursor-pointer"
                  >
                    <Flag className="w-3 h-3" /> Report
                  </button>
                </div>
                <h3 className="font-display text-base font-bold text-slate-950">{p.title}</h3>
                <p className="text-xs text-slate-700 leading-relaxed">{p.body}</p>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
                  <span>
                    By {p.author_name} ({p.author_role})
                  </span>
                  <button
                    type="button"
                    onClick={() => likePost(p.id)}
                    className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-indigo-700 cursor-pointer"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" /> {p.likes_count}
                  </button>
                </div>

                {p.comments?.length > 0 && (
                  <div className="space-y-2 pt-2">
                    {p.comments.map((c) => (
                      <div key={c.id} className="p-2.5 rounded-lg bg-slate-50 text-xs">
                        <span className="font-semibold text-slate-900">{c.author_name}: </span>
                        <span className="text-slate-700">{c.body}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <input
                    type="text"
                    value={commentText[p.id] || ''}
                    onChange={(e) => setCommentText((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    placeholder="Write a reply..."
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => addComment(p.id)}
                    className="px-3 py-1.5 text-xs font-semibold bg-slate-950 text-white rounded-lg cursor-pointer"
                  >
                    Reply
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

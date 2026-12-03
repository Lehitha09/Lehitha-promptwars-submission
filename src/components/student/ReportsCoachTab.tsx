import { useEffect, useState, type FormEvent } from 'react';
import { jsPDF } from 'jspdf';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { MessageCircle, BarChart2, Download, Send, Loader2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';

type SubTab = 'coach' | 'reports';

interface ChatMessage {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
}

interface ReportData {
  readiness: {
    overallScore: number;
    roadmapPct: number;
    categories: Array<{ name: string; score: number }>;
    strengths: string[];
    improvementAreas: string[];
    methodologyNote: string;
  };
  stats: {
    completedTasks: number;
    completedResources: number;
    interviewsCompleted: number;
    applicationsCount: number;
  };
  reports: Array<{ id: number; period_label: string; summary_json: string; created_at: string }>;
}

export default function ReportsCoachTab() {
  const [subTab, setSubTab] = useState<SubTab>('coach');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [periodLabel, setPeriodLabel] = useState('Weekly Progress Summary');

  const loadChat = async () => {
    try {
      const res = await apiFetch<{ messages: ChatMessage[] }>('/api/ai/chat/history');
      setMessages(res.messages);
    } catch {
      // ignore
    }
  };

  const loadReports = async () => {
    try {
      const res = await apiFetch<ReportData>('/api/student/reports');
      setReportData(res);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadChat();
    loadReports();
  }, []);

  const sendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    const text = input.trim();
    setInput('');
    setError(null);
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setSending(true);
    try {
      const res = await apiFetch<{ reply: string }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: text }),
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assistant error.');
    } finally {
      setSending(false);
    }
  };

  const saveProgressSnapshot = async () => {
    await apiFetch('/api/student/reports/generate', {
      method: 'POST',
      body: JSON.stringify({ periodLabel }),
    });
    await loadReports();
  };

  const downloadPdfReport = () => {
    if (!reportData) return;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    let y = 48;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('CareerOS AI — Career Progress Report', 44, y);
    y += 22;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text(`Overall Career Readiness Score: ${reportData.readiness.overallScore} / 100`, 44, y);
    y += 16;
    doc.text(`Roadmap Completion: ${reportData.readiness.roadmapPct}%`, 44, y);
    y += 16;
    doc.text(
      `Tasks Completed: ${reportData.stats.completedTasks} | Modules: ${reportData.stats.completedResources} | Mock Interviews: ${reportData.stats.interviewsCompleted} | Applications: ${reportData.stats.applicationsCount}`,
      44,
      y
    );
    y += 26;
    doc.setFont('helvetica', 'bold');
    doc.text('Category Breakdown', 44, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    for (const c of reportData.readiness.categories) {
      doc.text(`${c.name}: ${c.score} / 100`, 52, y);
      y += 15;
    }
    y += 16;
    doc.text(`Strengths: ${reportData.readiness.strengths.join(', ')}`, 44, y);
    y += 16;
    doc.text(`Areas Requiring Attention: ${reportData.readiness.improvementAreas.join(', ')}`, 44, y);
    doc.save('CareerOS_Progress_Report.pdf');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="font-display text-xl font-bold text-slate-950">AI Personal Career Coach & Progress Reports</h1>
        <p className="text-sm text-slate-600 mt-1">
          Chat with your context-aware career assistant or review and export weekly/monthly readiness reports.
        </p>

        <div className="mt-5 flex gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setSubTab('coach')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              subTab === 'coach' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" /> AI Career Assistant
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('reports');
              loadReports();
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              subTab === 'reports' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" /> Progress Reports & Readiness
          </button>
        </div>
      </div>

      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}

      {subTab === 'coach' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-[580px]">
          <div className="px-6 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <p className="text-xs font-semibold text-slate-700">
              Connected to your profile, skills, and active career goal
            </p>
            <div className="flex gap-2">
              {[
                'What should I focus on this week?',
                'Suggest a project for my target role',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setInput(prompt)}
                  className="hidden sm:inline-block px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="text-center py-16 text-sm text-slate-500 max-w-md mx-auto">
                Ask your CareerOS Personal Assistant about job roles, daily tasks, courses, resume improvements, or mentor recommendations.
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={m.id ?? idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-2xl rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-slate-950 text-white'
                        : 'bg-slate-100 text-slate-900 border border-slate-200'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> CareerOS Coach is thinking...
              </div>
            )}
          </div>

          <form onSubmit={sendMessage} className="p-4 border-t border-slate-200 flex gap-3 bg-white">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a career question..."
              className="flex-1 px-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Send
            </button>
          </form>
        </div>
      )}

      {subTab === 'reports' && reportData && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Daily Tasks Completed</p>
              <p className="font-mono text-2xl font-bold text-slate-950 tabular-nums mt-1">
                {reportData.stats.completedTasks}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Learning Modules Passed</p>
              <p className="font-mono text-2xl font-bold text-slate-950 tabular-nums mt-1">
                {reportData.stats.completedResources}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Mock Interviews Finished</p>
              <p className="font-mono text-2xl font-bold text-slate-950 tabular-nums mt-1">
                {reportData.stats.interviewsCompleted}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Tracked Applications</p>
              <p className="font-mono text-2xl font-bold text-slate-950 tabular-nums mt-1">
                {reportData.stats.applicationsCount}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-950">Readiness & Progress Chart</h2>
                <p className="text-xs text-slate-500">{reportData.readiness.methodologyNote}</p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={saveProgressSnapshot}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-950 text-white rounded-lg cursor-pointer"
                >
                  Save Snapshot
                </button>
                <button
                  type="button"
                  onClick={downloadPdfReport}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export PDF
                </button>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reportData.readiness.categories}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-xs">
              <div>
                <p className="font-semibold text-emerald-800 mb-1">Top Strengths</p>
                <p className="text-slate-700">{reportData.readiness.strengths.join(' · ')}</p>
              </div>
              <div>
                <p className="font-semibold text-amber-800 mb-1">Areas Requiring Attention</p>
                <p className="text-slate-700">{reportData.readiness.improvementAreas.join(' · ')}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

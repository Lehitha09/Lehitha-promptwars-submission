import { useEffect, useState, type ChangeEvent } from 'react';
import { jsPDF } from 'jspdf';
import { FileText, Mic, MicOff, Download, Upload, Loader2, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';

type SubTab = 'resume' | 'interview';

interface ResumeContent {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  summary: string;
  education: Array<{ school: string; degree: string; dates: string; details: string }>;
  experience: Array<{ role: string; org: string; dates: string; bullets: string[] }>;
  projects: Array<{ name: string; tech: string; bullets: string[] }>;
  skills: string[];
  certifications: string[];
}

interface SavedResume {
  id: number;
  title: string;
  template: 'modern' | 'classic' | 'technical';
  content_json: string;
  ats_score: number | null;
  ats_feedback_json: string | null;
}

interface AtsFeedback {
  atsScore: number;
  summary: string;
  strengths: string[];
  missingInformation: string[];
  keywordRecommendations: string[];
  improvementSuggestions: string[];
}

interface MockInterview {
  id: number;
  role: string;
  interview_type: string;
  questions_json: string;
  transcript_json: string;
  overall_score: number | null;
  status: string;
  feedback?: Array<{
    question_index: number;
    score: number;
    strengths: string;
    weak_areas: string;
    improved_structure: string;
  }>;
}

const DEFAULT_CONTENT: ResumeContent = {
  fullName: '',
  email: '',
  phone: '',
  location: '',
  linkedin: '',
  summary: '',
  education: [{ school: '', degree: '', dates: '', details: '' }],
  experience: [{ role: '', org: '', dates: '', bullets: [''] }],
  projects: [{ name: '', tech: '', bullets: [''] }],
  skills: [],
  certifications: [],
};

export default function ResumeInterviewTab() {
  const [subTab, setSubTab] = useState<SubTab>('resume');
  const [resumes, setResumes] = useState<SavedResume[]>([]);
  const [activeResumeId, setActiveResumeId] = useState<number | undefined>(undefined);
  const [title, setTitle] = useState('Primary Career Resume');
  const [template, setTemplate] = useState<'modern' | 'classic' | 'technical'>('modern');
  const [content, setContent] = useState<ResumeContent>(DEFAULT_CONTENT);
  const [skillsInput, setSkillsInput] = useState('');
  const [rawUploadText, setRawUploadText] = useState('');
  const [targetJd, setTargetJd] = useState('');
  const [atsAnalysis, setAtsAnalysis] = useState<AtsFeedback | null>(null);

  // Mock Interview state
  const [interviews, setInterviews] = useState<MockInterview[]>([]);
  const [ivRole, setIvRole] = useState('Software Engineering Intern');
  const [ivType, setIvType] = useState<'technical' | 'hr' | 'aptitude' | 'communication'>('technical');
  const [activeIv, setActiveIv] = useState<MockInterview | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [listening, setListening] = useState(false);
  const [lastEval, setLastEval] = useState<{
    score: number;
    strengths: string;
    weakAreas: string;
    improvedStructure: string;
    constructiveFeedback: string;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [rRes, iRes] = await Promise.all([
        apiFetch<{ resumes: SavedResume[] }>('/api/resumes'),
        apiFetch<{ interviews: MockInterview[] }>('/api/interviews'),
      ]);
      setResumes(rRes.resumes);
      if (rRes.resumes[0]) {
        selectResume(rRes.resumes[0]);
      } else {
        const profRes = await apiFetch<{
          profile: {
            fullName: string;
            email: string;
            collegeName: string;
            qualification: string;
            graduationYear: number;
            technicalSkills: string[];
            careerAspirations: string;
          };
        }>('/api/student/profile');
        const p = profRes.profile;
        setContent({
          ...DEFAULT_CONTENT,
          fullName: p.fullName,
          email: p.email,
          summary: p.careerAspirations || '',
          education: [{ school: p.collegeName, degree: p.qualification, dates: `Class of ${p.graduationYear}`, details: '' }],
          skills: p.technicalSkills,
        });
        setSkillsInput(p.technicalSkills.join(', '));
      }
      setInterviews(iRes.interviews);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const selectResume = (r: SavedResume) => {
    setActiveResumeId(r.id);
    setTitle(r.title);
    setTemplate(r.template);
    const parsed = JSON.parse(r.content_json) as ResumeContent;
    setContent(parsed);
    setSkillsInput((parsed.skills || []).join(', '));
    if (r.ats_feedback_json) {
      setAtsAnalysis(JSON.parse(r.ats_feedback_json) as AtsFeedback);
    }
  };

  const saveResume = async () => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const payloadContent: ResumeContent = {
        ...content,
        skills: skillsInput.split(',').map((s) => s.trim()).filter(Boolean),
      };
      const res = await apiFetch<{ resume: SavedResume }>('/api/resumes', {
        method: 'POST',
        body: JSON.stringify({ id: activeResumeId, title, template, content: payloadContent }),
      });
      setActiveResumeId(res.resume.id);
      setMessage('Resume saved to your profile.');
      const list = await apiFetch<{ resumes: SavedResume[] }>('/api/resumes');
      setResumes(list.resumes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save resume.');
    } finally {
      setLoading(false);
    }
  };

  const analyzeATS = async () => {
    setLoading(true);
    setError(null);
    try {
      const payloadContent: ResumeContent = {
        ...content,
        skills: skillsInput.split(',').map((s) => s.trim()).filter(Boolean),
      };
      const res = await apiFetch<{ analysis: AtsFeedback }>('/api/resumes/analyze', {
        method: 'POST',
        body: JSON.stringify({
          resumeId: activeResumeId,
          content: payloadContent,
          rawText: rawUploadText,
          targetJobDescription: targetJd,
        }),
      });
      setAtsAnalysis(res.analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run ATS analysis.');
    } finally {
      setLoading(false);
    }
  };

  const handleResumeFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawUploadText(text.slice(0, 12000));
    setMessage(`Loaded "${file.name}" for ATS compatibility review.`);
  };

  const exportPDF = () => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    let y = 48;
    const margin = 44;
    const maxW = 505;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(content.fullName || 'Student Resume', margin, y);
    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(
      [content.email, content.phone, content.location, content.linkedin].filter(Boolean).join('  |  '),
      margin,
      y
    );
    y += 22;

    if (content.summary) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('SUMMARY', margin, y);
      y += 14;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      const lines = doc.splitTextToSize(content.summary, maxW) as string[];
      doc.text(lines, margin, y);
      y += lines.length * 13 + 12;
    }

    if (content.education.some((ed) => ed.school)) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('EDUCATION', margin, y);
      y += 14;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      for (const ed of content.education) {
        if (!ed.school) continue;
        doc.text(`${ed.degree} — ${ed.school} (${ed.dates})`, margin, y);
        y += 14;
        if (ed.details) {
          const dLines = doc.splitTextToSize(ed.details, maxW) as string[];
          doc.text(dLines, margin, y);
          y += dLines.length * 13;
        }
      }
      y += 10;
    }

    if (content.experience.some((ex) => ex.role)) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('EXPERIENCE', margin, y);
      y += 14;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      for (const ex of content.experience) {
        if (!ex.role) continue;
        doc.text(`${ex.role} — ${ex.org} (${ex.dates})`, margin, y);
        y += 14;
        for (const b of ex.bullets.filter(Boolean)) {
          const bLines = doc.splitTextToSize(`• ${b}`, maxW - 10) as string[];
          doc.text(bLines, margin + 8, y);
          y += bLines.length * 13;
        }
      }
      y += 10;
    }

    if (content.projects.some((p) => p.name)) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('PROJECTS', margin, y);
      y += 14;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      for (const p of content.projects) {
        if (!p.name) continue;
        doc.text(`${p.name} (${p.tech})`, margin, y);
        y += 14;
        for (const b of p.bullets.filter(Boolean)) {
          const bLines = doc.splitTextToSize(`• ${b}`, maxW - 10) as string[];
          doc.text(bLines, margin + 8, y);
          y += bLines.length * 13;
        }
      }
      y += 10;
    }

    const skillsList = skillsInput.split(',').map((s) => s.trim()).filter(Boolean);
    if (skillsList.length) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('SKILLS', margin, y);
      y += 14;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      const sLines = doc.splitTextToSize(skillsList.join(', '), maxW) as string[];
      doc.text(sLines, margin, y);
    }

    doc.save(`${(content.fullName || 'CareerOS_Resume').replace(/\s+/g, '_')}.pdf`);
  };

  // Mock Interview Functions
  const startMockInterview = async () => {
    setLoading(true);
    setError(null);
    setLastEval(null);
    try {
      const res = await apiFetch<{ interview: MockInterview }>('/api/interviews/start', {
        method: 'POST',
        body: JSON.stringify({ role: ivRole, interviewType: ivType }),
      });
      setActiveIv(res.interview);
      setQIndex(0);
      setAnswerText('');
      const list = await apiFetch<{ interviews: MockInterview[] }>('/api/interviews');
      setInterviews(list.interviews);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start mock interview.');
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!activeIv || !answerText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{
        evaluation: {
          score: number;
          strengths: string;
          weakAreas: string;
          improvedStructure: string;
          constructiveFeedback: string;
        };
        overallScore: number;
        completed: boolean;
      }>(`/api/interviews/${activeIv.id}/answer`, {
        method: 'POST',
        body: JSON.stringify({ questionIndex: qIndex, answer: answerText }),
      });
      setLastEval(res.evaluation);
      setAnswerText('');
      const questions = JSON.parse(activeIv.questions_json) as Array<unknown>;
      if (!res.completed && qIndex + 1 < questions.length) {
        setQIndex((prev) => prev + 1);
      }
      const list = await apiFetch<{ interviews: MockInterview[] }>('/api/interviews');
      setInterviews(list.interviews);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to evaluate answer.');
    } finally {
      setLoading(false);
    }
  };

  const toggleSpeechInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Speech recognition is not supported in this browser. Please type your answer.');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript || '';
      setAnswerText((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="font-display text-xl font-bold text-slate-950">Resume Studio & AI Mock Interviews</h1>
        <p className="text-sm text-slate-600 mt-1">
          Build honest, ATS-verified resumes with PDF export and practice role-specific technical, HR, and communication interviews.
        </p>

        <div className="mt-5 flex gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => {
              setSubTab('resume');
              setError(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              subTab === 'resume' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Resume Builder & ATS
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('interview');
              setError(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              subTab === 'interview' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            AI Mock Interviews
          </button>
        </div>
      </div>

      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}
      {message && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">{message}</div>
      )}

      {subTab === 'resume' && (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Editor Column */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-950">Resume Editor</h2>
              <div className="flex items-center gap-2">
                <select
                  value={template}
                  onChange={(e) => setTemplate(e.target.value as 'modern' | 'classic' | 'technical')}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="modern">Modern Executive</option>
                  <option value="classic">Classic Academic</option>
                  <option value="technical">Technical Compact</option>
                </select>
                <button
                  type="button"
                  onClick={saveResume}
                  disabled={loading}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-950 text-white rounded-lg cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={exportPDF}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> PDF
                </button>
              </div>
            </div>

            {resumes.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {resumes.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => selectResume(r)}
                    className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                      activeResumeId === r.id ? 'border-indigo-600 bg-indigo-50 text-indigo-800' : 'border-slate-200'
                    }`}
                  >
                    {r.title}
                  </button>
                ))}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <input
                type="text"
                value={content.fullName}
                onChange={(e) => setContent({ ...content, fullName: e.target.value })}
                placeholder="Full Name"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="email"
                value={content.email}
                onChange={(e) => setContent({ ...content, email: e.target.value })}
                placeholder="Email"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={content.phone}
                onChange={(e) => setContent({ ...content, phone: e.target.value })}
                placeholder="Phone"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={content.location}
                onChange={(e) => setContent({ ...content, location: e.target.value })}
                placeholder="City / Remote"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Professional Summary</label>
              <textarea
                rows={2}
                value={content.summary}
                onChange={(e) => setContent({ ...content, summary: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Education</label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <input
                  type="text"
                  value={content.education[0]?.school || ''}
                  onChange={(e) => {
                    const next = [...content.education];
                    next[0] = { ...(next[0] || { school: '', degree: '', dates: '', details: '' }), school: e.target.value };
                    setContent({ ...content, education: next });
                  }}
                  placeholder="University"
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={content.education[0]?.degree || ''}
                  onChange={(e) => {
                    const next = [...content.education];
                    next[0] = { ...(next[0] || { school: '', degree: '', dates: '', details: '' }), degree: e.target.value };
                    setContent({ ...content, education: next });
                  }}
                  placeholder="Degree & Major"
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Experience / Internship</label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <input
                  type="text"
                  value={content.experience[0]?.role || ''}
                  onChange={(e) => {
                    const next = [...content.experience];
                    next[0] = { ...(next[0] || { role: '', org: '', dates: '', bullets: [''] }), role: e.target.value };
                    setContent({ ...content, experience: next });
                  }}
                  placeholder="Role Title"
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={content.experience[0]?.org || ''}
                  onChange={(e) => {
                    const next = [...content.experience];
                    next[0] = { ...(next[0] || { role: '', org: '', dates: '', bullets: [''] }), org: e.target.value };
                    setContent({ ...content, experience: next });
                  }}
                  placeholder="Organization"
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <textarea
                rows={2}
                value={content.experience[0]?.bullets.join('\n') || ''}
                onChange={(e) => {
                  const next = [...content.experience];
                  next[0] = {
                    ...(next[0] || { role: '', org: '', dates: '', bullets: [''] }),
                    bullets: e.target.value.split('\n'),
                  };
                  setContent({ ...content, experience: next });
                }}
                placeholder="Bullet points (one per line)"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Key Project</label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <input
                  type="text"
                  value={content.projects[0]?.name || ''}
                  onChange={(e) => {
                    const next = [...content.projects];
                    next[0] = { ...(next[0] || { name: '', tech: '', bullets: [''] }), name: e.target.value };
                    setContent({ ...content, projects: next });
                  }}
                  placeholder="Project Name"
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={content.projects[0]?.tech || ''}
                  onChange={(e) => {
                    const next = [...content.projects];
                    next[0] = { ...(next[0] || { name: '', tech: '', bullets: [''] }), tech: e.target.value };
                    setContent({ ...content, projects: next });
                  }}
                  placeholder="Technologies Used"
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <textarea
                rows={2}
                value={content.projects[0]?.bullets.join('\n') || ''}
                onChange={(e) => {
                  const next = [...content.projects];
                  next[0] = {
                    ...(next[0] || { name: '', tech: '', bullets: [''] }),
                    bullets: e.target.value.split('\n'),
                  };
                  setContent({ ...content, projects: next });
                }}
                placeholder="Project impact bullets (one per line)"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Verified Skills (comma-separated)</label>
              <input
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* ATS Checker & Live Preview Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-950">ATS Compatibility & Honest Review</h2>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Existing Resume (.txt/.md)
                  <input type="file" accept=".txt,.md,.json" onChange={handleResumeFileUpload} className="hidden" />
                </label>
              </div>
              <textarea
                rows={2}
                value={targetJd}
                onChange={(e) => setTargetJd(e.target.value)}
                placeholder="Optional: Paste a target job description to tailor keyword alignment..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              {rawUploadText && (
                <p className="text-xs text-indigo-700">Uploaded resume text attached ({rawUploadText.length} characters).</p>
              )}
              <button
                type="button"
                disabled={loading}
                onClick={analyzeATS}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Run ATS & Keyword Check
              </button>

              {atsAnalysis && (
                <div className="pt-4 border-t border-slate-100 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">ATS Compatibility Score</span>
                    <span className="font-mono text-lg font-bold text-indigo-700 tabular-nums">
                      {atsAnalysis.atsScore} / 100
                    </span>
                  </div>
                  <p className="text-slate-700">{atsAnalysis.summary}</p>
                  <p><span className="font-semibold text-emerald-800">Strengths:</span> {atsAnalysis.strengths.join(' · ')}</p>
                  <p><span className="font-semibold text-amber-800">Missing Info:</span> {atsAnalysis.missingInformation.join(' · ') || 'None detected'}</p>
                  <p><span className="font-semibold text-slate-900">Recommended Keywords (authentic only):</span> {atsAnalysis.keywordRecommendations.join(', ')}</p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600">
                    {atsAnalysis.improvementSuggestions.map((s) => <li key={s}>{s}</li>)}
                  </ul>
                </div>
              )}
            </div>

            {/* Live Resume Preview */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <p className="text-xs font-mono text-slate-400 mb-3">LIVE PREVIEW · {template.toUpperCase()} TEMPLATE</p>
              <div
                className={`p-6 border border-slate-200 rounded-lg bg-white text-slate-900 space-y-4 ${
                  template === 'classic' ? 'font-serif' : template === 'technical' ? 'font-mono text-xs' : 'font-sans'
                }`}
              >
                <div className="border-b border-slate-200 pb-3">
                  <h3 className="text-lg font-bold">{content.fullName || 'Your Name'}</h3>
                  <p className="text-xs text-slate-600">
                    {[content.email, content.phone, content.location].filter(Boolean).join(' · ')}
                  </p>
                </div>
                {content.summary && <p className="text-xs text-slate-700 leading-relaxed">{content.summary}</p>}
                {content.education[0]?.school && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Education</p>
                    <p className="text-xs font-semibold mt-1">
                      {content.education[0].degree} — {content.education[0].school}
                    </p>
                  </div>
                )}
                {content.experience[0]?.role && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Experience</p>
                    <p className="text-xs font-semibold mt-1">
                      {content.experience[0].role} · {content.experience[0].org}
                    </p>
                    <ul className="list-disc pl-4 text-xs text-slate-700 mt-1">
                      {content.experience[0].bullets.filter(Boolean).map((b, i) => <li key={i}>{b}</li>)}
                    </ul>
                  </div>
                )}
                {skillsInput && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Skills</p>
                    <p className="text-xs text-slate-700 mt-1">{skillsInput}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'interview' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-950">Start Simulated Interview</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Role</label>
                <input
                  type="text"
                  value={ivRole}
                  onChange={(e) => setIvRole(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Interview Track</label>
                <select
                  value={ivType}
                  onChange={(e) => setIvType(e.target.value as 'technical' | 'hr' | 'aptitude' | 'communication')}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="technical">Technical Role Interview</option>
                  <option value="hr">HR & Behavioral (STAR)</option>
                  <option value="aptitude">Logical & Analytical Reasoning</option>
                  <option value="communication">Executive Communication Drill</option>
                </select>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={startMockInterview}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Start 4-Question Interview Session
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h3 className="font-display text-sm font-bold text-slate-950">Mock Interview History</h3>
              {interviews.length === 0 ? (
                <p className="text-xs text-slate-500">No mock interviews recorded yet.</p>
              ) : (
                interviews.map((iv) => (
                  <button
                    key={iv.id}
                    type="button"
                    onClick={() => {
                      setActiveIv(iv);
                      const t = JSON.parse(iv.transcript_json || '[]') as Array<unknown>;
                      setQIndex(Math.min(t.length, 3));
                    }}
                    className="w-full text-left p-3 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-between text-xs cursor-pointer"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{iv.role}</p>
                      <p className="text-slate-500 capitalize">
                        {iv.interview_type} · {iv.status.replace('_', ' ')}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-indigo-700 tabular-nums">
                      {iv.overall_score !== null ? `${iv.overall_score}/100` : 'Active'}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            {activeIv ? (
              (() => {
                const questions = JSON.parse(activeIv.questions_json) as Array<{
                  question: string;
                  focusArea: string;
                }>;
                const currentQ = questions[qIndex];
                return (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <p className="text-xs font-semibold text-indigo-700 capitalize">
                          {activeIv.role} · {activeIv.interview_type}
                        </p>
                        <h3 className="font-display text-base font-bold text-slate-950">
                          Question {qIndex + 1} of {questions.length}
                        </h3>
                      </div>
                      {activeIv.status === 'completed' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" /> Completed ({activeIv.overall_score}/100)
                        </span>
                      )}
                    </div>

                    {currentQ && (
                      <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                        <p className="text-xs text-slate-500 mb-1">Focus Area: {currentQ.focusArea}</p>
                        <p className="text-sm font-semibold text-slate-950">{currentQ.question}</p>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-semibold text-slate-700">Your Answer (Typed or Voice)</label>
                        <button
                          type="button"
                          onClick={toggleSpeechInput}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                            listening ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                          {listening ? 'Listening...' : 'Speak Answer'}
                        </button>
                      </div>
                      <textarea
                        rows={4}
                        value={answerText}
                        onChange={(e) => setAnswerText(e.target.value)}
                        placeholder="Structure your answer clearly (Situation, Task, Action, Result or step-by-step technical logic)..."
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={loading || !answerText.trim()}
                      onClick={submitAnswer}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-lg disabled:opacity-50 cursor-pointer"
                    >
                      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Submit & Evaluate Answer
                    </button>

                    {lastEval && (
                      <div className="p-4 rounded-lg border border-indigo-200 bg-indigo-50/50 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-950">AI Evaluation Feedback</span>
                          <span className="font-mono font-bold text-indigo-700 tabular-nums">
                            {lastEval.score} / 100
                          </span>
                        </div>
                        <p className="text-slate-700">{lastEval.constructiveFeedback}</p>
                        <p><span className="font-semibold text-emerald-800">Strengths:</span> {lastEval.strengths}</p>
                        <p><span className="font-semibold text-amber-800">Areas to Strengthen:</span> {lastEval.weakAreas}</p>
                        <p><span className="font-semibold text-slate-900">Improved Answer Structure:</span> {lastEval.improvedStructure}</p>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
              <div className="h-64 flex items-center justify-center text-xs text-slate-500">
                Configure an interview track on the left and start your simulated mock interview.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

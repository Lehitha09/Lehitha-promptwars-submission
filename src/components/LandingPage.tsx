import { useState } from 'react';
import { ArrowRight, CheckCircle2, Compass, GraduationCap, Layers, ShieldCheck, Users } from 'lucide-react';

interface LandingPageProps {
  onOpenAuth: (initialMode?: 'login' | 'register', role?: 'student' | 'mentor' | 'admin') => void;
  onDemoLogin: (role: 'student' | 'mentor') => Promise<void>;
}

const SAMPLE_MENTORS = [
  {
    name: 'Priya Nair',
    role: 'Principal ML Engineer',
    org: 'Vertex Analytics (Sample)',
    expertise: 'Machine Learning · Python · ML System Design',
    avatar: '/src/assets/images/avatar_mentor_1_1796310000776.jpg',
    experience: '11 yrs exp',
  },
  {
    name: 'Marcus Cole',
    role: 'Director of Product',
    org: 'Northstar Cloud (Sample)',
    expertise: 'Product Strategy · APM Prep · Roadmapping',
    avatar: '/src/assets/images/avatar_mentor_2_1796310003119.jpg',
    experience: '10 yrs exp',
  },
  {
    name: 'Claire Chen',
    role: 'Staff Cloud Security Architect',
    org: 'Aegis Infrastructure (Sample)',
    expertise: 'Cloud Security · Kubernetes · Zero-Trust IAM',
    avatar: '/src/assets/images/avatar_mentor_3_1796310003023.jpg',
    experience: '9 yrs exp',
  },
  {
    name: 'Mateo Rivera',
    role: 'Engineering Manager & Alumnus',
    org: 'PulsePay FinTech (Sample)',
    expertise: 'TypeScript · React · Distributed Systems',
    avatar: '/src/assets/images/avatar_mentor_4_1796310002320.jpg',
    experience: '8 yrs exp',
  },
];

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Rohan Kulkarni (Sample Student)',
    role: 'Final-Year B.Tech CS, Pune',
    before: 'Scattered across four programming languages with no clear target role.',
    change: 'Used the Career Confusion Detector and 4-stage AI Roadmap to narrow focus to Backend & Cloud Engineering.',
    outcome: 'Shipped 2 documented SQL/API capstone projects and improved ATS resume alignment from 54 to 84.',
  },
  {
    name: 'Maya Lin (Sample Graduate)',
    role: 'B.S. Economics & Data Science, Class of 2026',
    before: 'Struggled to translate academic statistics coursework into industry product analytics interviews.',
    change: 'Mapped coursework via Bridge the Gap and completed 3 STAR mock interviews with AI feedback.',
    outcome: 'Built a focused analytics portfolio and booked bi-weekly alumni mentor reviews.',
  },
  {
    name: 'David Okafor (Sample Student)',
    role: 'Third-Year Information Systems',
    before: 'Unsure whether to pursue Cybersecurity or Full-Stack Web Development.',
    change: 'Simulated both paths in the What-If Career Simulator and paired with a Staff Security Architect.',
    outcome: 'Completed IAM fundamentals and structured a clear 16-week summer internship preparation plan.',
  },
];

export default function LandingPage({ onOpenAuth, onDemoLogin }: LandingPageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [demoLoading, setDemoLoading] = useState<'student' | 'mentor' | null>(null);

  const handleDemo = async (role: 'student' | 'mentor') => {
    setDemoLoading(role);
    try {
      await onDemoLogin(role);
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: Brand wordmark — 4 nav links — 1 primary action */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            CareerOS AI
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#mentorship" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Mentorship
            </a>
            <a href="#outcomes" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Outcomes
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('register', 'student')}
              className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-6 py-14 lg:py-20">
            <div className="grid lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-semibold tracking-wide text-indigo-700 mb-3">
                  Career Operating System · Students, Mentors & Universities
                </p>
                <h1
                  className="font-display font-bold tracking-tight text-slate-950 leading-[1.1] mb-5"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
                >
                  Turn campus potential into structured, job-ready execution.
                </h1>
                <p className="text-base lg:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
                  CareerOS AI unites personalized Gemini-powered career planning, transparent skill-gap diagnostics,
                  ATS-ready resume tooling, and one-to-one human mentorship in a single persistent workspace.
                </p>

                <div className="flex flex-wrap items-center gap-4 mb-6">
                  <button
                    type="button"
                    onClick={() => onOpenAuth('register', 'student')}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Create Student Account
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('login', 'student')}
                    className="px-5 py-3 text-sm font-semibold text-slate-700 hover:text-slate-950 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Sign In
                  </button>
                </div>

                <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
                  <span>Quick preview:</span>
                  <button
                    type="button"
                    disabled={demoLoading !== null}
                    onClick={() => handleDemo('student')}
                    className="font-semibold text-indigo-700 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {demoLoading === 'student' ? 'Loading Sample Student...' : 'Explore Sample Student Workspace'}
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    disabled={demoLoading !== null}
                    onClick={() => handleDemo('mentor')}
                    className="font-semibold text-indigo-700 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {demoLoading === 'mentor' ? 'Loading Sample Mentor...' : 'Explore Sample Mentor Portal'}
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('login', 'admin')}
                    className="font-medium text-slate-700 hover:text-slate-950 hover:underline cursor-pointer"
                  >
                    Administrator Access
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  {!heroImgFailed ? (
                    <img
                      src="/src/assets/images/hero_career_platform_1796310002188.jpg"
                      alt="College students collaborating with an industry mentor inside a bright university career hub"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-10 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white">
                      <GraduationCap className="w-12 h-12 text-indigo-300 mb-4" />
                      <p className="font-display text-xl font-semibold">CareerOS AI Collaborative Hub</p>
                      <p className="text-sm text-slate-300 mt-2 text-center max-w-sm">
                        AI roadmaps, skill diagnostics, and verified mentorship built for academic-to-industry transitions.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 4-column summary strip below hero split */}
            <div className="mt-12 pt-8 border-t border-slate-200 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="font-mono text-xs text-indigo-700 font-semibold mb-1">01 · AI INTELLIGENCE</p>
                <p className="text-sm font-semibold text-slate-900">Personalized Discovery & Roadmaps</p>
                <p className="text-xs text-slate-600 mt-1">
                  4-stage progression, confusion detector, what-if simulator, and academic-to-industry skill mapping.
                </p>
              </div>
              <div>
                <p className="font-mono text-xs text-indigo-700 font-semibold mb-1">02 · HUMAN CONNECTION</p>
                <p className="text-sm font-semibold text-slate-900">CareerOS Connect & Alumni</p>
                <p className="text-xs text-slate-600 mt-1">
                  1:1 slot booking, group clinics, AI pre-session question prep, and structured advice tracking.
                </p>
              </div>
              <div>
                <p className="font-mono text-xs text-indigo-700 font-semibold mb-1">03 · PRACTICAL LABS</p>
                <p className="text-sm font-semibold text-slate-900">Resume ATS, Projects & Mock Loops</p>
                <p className="text-xs text-slate-600 mt-1">
                  Honest ATS scoring, PDF export, technical & HR mock interviews with voice input, and project blueprints.
                </p>
              </div>
              <div>
                <p className="font-mono text-xs text-indigo-700 font-semibold mb-1">04 · ROLE PORTALS</p>
                <p className="text-sm font-semibold text-slate-900">Student, Mentor & Admin Workflows</p>
                <p className="text-xs text-slate-600 mt-1">
                  Dedicated portals with verification queues, application trackers, daily streaks, and progress reports.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Three Pillars Asymmetric Bento */}
        <section id="features" className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-950 mb-3" style={{ textWrap: 'balance' }}>
              Built on three integrated career pillars
            </h2>
            <p className="text-base text-slate-600">
              Instead of disconnected spreadsheets, generic advice blogs, and static templates, every module shares your verified skills and evolving career goal.
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-8">
              <div className="flex items-center justify-between mb-4">
                <Compass className="w-6 h-6 text-indigo-600" />
                <span className="text-xs font-mono text-slate-500">Pillar 01 / AI Career Intelligence</span>
              </div>
              <h3 className="font-display text-xl font-bold text-slate-950 mb-2">
                Career Clarity, Skill Gap Diagnostics & Scenario Planning
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Whether you know your exact target role or feel torn across three disciplines, CareerOS AI compares your current technical and soft skills against real industry expectations and adapts whenever your goals evolve.
              </p>
              <div className="grid sm:grid-cols-2 gap-4 pt-5 border-t border-slate-100 text-sm">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-slate-900">4-Stage Roadmap Generator</p>
                    <p className="text-xs text-slate-600">Beginner, Intermediate, Advanced, and Job-Readiness milestones with task checkoffs.</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-slate-900">Confusion Detector & What-If Simulator</p>
                    <p className="text-xs text-slate-600">Compare overlapping career paths and test hypothetical skill pivots safely.</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-slate-900">Bridge the Gap Subject Mapper</p>
                    <p className="text-xs text-slate-600">Connect college courses like DBMS, OS, and Networks directly to job duties.</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-slate-900">Conversational AI Career Coach</p>
                    <p className="text-xs text-slate-600">Persistent context-aware guidance anchored in your actual profile and progress.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-950 text-white rounded-xl p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <Layers className="w-6 h-6 text-indigo-400" />
                  <span className="text-xs font-mono text-slate-400">Pillar 02 / Practical Lab</span>
                </div>
                <h3 className="font-display text-xl font-bold mb-2">
                  Resumes, Mock Interviews & Capstone Projects
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed mb-6">
                  Practice with realistic technical, HR, and aptitude interviews, verify resume ATS alignment without fabricated claims, and ship portfolio projects.
                </p>
              </div>
              <div className="space-y-2.5 pt-5 border-t border-slate-800 text-xs text-slate-300">
                <p>· Multi-template Resume Builder + PDF Export</p>
                <p>· Typed or Voice-Dictated Mock Interviews</p>
                <p>· Communication & Quantitative Aptitude Drills</p>
                <p>· Transparent Career Readiness Rubric</p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="bg-white border-y border-slate-200 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-950 mb-3">
                How CareerOS AI guides your journey
              </h2>
              <p className="text-base text-slate-600">
                From first-year exploration to final-year placement preparation, every stage builds cumulative proof of readiness.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  num: '01. Onboard & Diagnose',
                  desc: 'Capture academic qualifications, technical and soft skills, projects, and interests—even if your target role is undecided.',
                },
                {
                  num: '02. Map Your Roadmap',
                  desc: 'Generate a 4-stage learning plan, run skill gap comparisons, and bridge college coursework to real roles.',
                },
                {
                  num: '03. Build & Practice',
                  desc: 'Complete daily tasks, pass skill quizzes, refine an honest ATS-checked resume, and run AI mock interviews.',
                },
                {
                  num: '04. Connect & Apply',
                  desc: 'Book verified mentors and alumni, organize session advice into action items, and track applications cleanly.',
                },
              ].map((step) => (
                <div key={step.num} className="border border-slate-200 rounded-xl p-6 bg-slate-50">
                  <h3 className="font-display text-base font-bold text-slate-950 mb-2">{step.num}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CareerOS Connect Mentorship Showcase */}
        <section id="mentorship" className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-indigo-700 mb-2">CareerOS Connect · Human + AI Mentorship</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-950 mb-3">
                Learn directly from industry practitioners and alumni
              </h2>
              <p className="text-base text-slate-600">
                AI prepares targeted questions before your call and organizes your session notes into trackable milestones afterwards. Sample demonstration profiles shown below:
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth('register', 'mentor')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Users className="w-4 h-4 text-indigo-600" />
              Apply as a Mentor
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {SAMPLE_MENTORS.map((m) => (
              <div key={m.name} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-square bg-slate-100 overflow-hidden">
                  <img
                    src={m.avatar}
                    alt={`${m.name}, ${m.role}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">
                      Sample Demo Profile · {m.experience}
                    </p>
                    <h3 className="font-display text-base font-bold text-slate-950">{m.name}</h3>
                    <p className="text-sm font-medium text-indigo-700 mt-0.5">{m.role}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{m.org}</p>
                  </div>
                  <p className="text-xs text-slate-500 pt-3 mt-3 border-t border-slate-100">{m.expertise}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Testimonials (Clearly Labelled Sample Content) */}
        <section id="outcomes" className="bg-white border-y border-slate-200 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold text-slate-500 mb-2">Sample Student Outcomes (Demonstration Stories)</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-950">
                Structured workflows that replace guesswork
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {SAMPLE_TESTIMONIALS.map((t) => (
                <div key={t.name} className="border border-slate-200 rounded-xl p-6 bg-slate-50 flex flex-col justify-between">
                  <div className="space-y-3 text-sm text-slate-700">
                    <p><span className="font-semibold text-slate-950">Before:</span> {t.before}</p>
                    <p><span className="font-semibold text-slate-950">Change:</span> {t.change}</p>
                    <p><span className="font-semibold text-indigo-700">Outcome:</span> {t.outcome}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-200">
                    <p className="text-sm font-bold text-slate-950">{t.name}</p>
                    <p className="text-xs text-slate-500">{t.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="max-w-7xl mx-auto px-6 py-16">
          <div className="bg-slate-950 text-white rounded-2xl p-10 lg:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs text-indigo-300 font-semibold mb-2">
                <ShieldCheck className="w-4 h-4" />
                Honest Guidance · Role-Based Access · Persistent Progress
              </div>
              <h2 className="font-display text-2xl lg:text-3xl font-bold tracking-tight mb-3">
                Ready to organize your skills, roadmap, and mentorship in one place?
              </h2>
              <p className="text-sm text-slate-300">
                Sign up as a Student or Mentor, or launch a Sample Workspace immediately to explore every module.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onOpenAuth('register', 'student')}
                className="px-6 py-3 text-sm font-semibold text-slate-950 bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Launch CareerOS AI
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p className="font-display font-semibold text-slate-800">CareerOS AI</p>
          <p>Built for college students, fresh graduates, verified mentors, and career administrators.</p>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => onOpenAuth('login', 'student')} className="hover:text-slate-900 cursor-pointer">
              Student Login
            </button>
            <button type="button" onClick={() => onOpenAuth('login', 'mentor')} className="hover:text-slate-900 cursor-pointer">
              Mentor Login
            </button>
            <button type="button" onClick={() => onOpenAuth('login', 'admin')} className="hover:text-slate-900 cursor-pointer">
              Admin Portal
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

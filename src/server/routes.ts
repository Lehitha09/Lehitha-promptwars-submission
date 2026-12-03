import crypto from 'node:crypto';
import type { Express, Response } from 'express';
import { db } from './db.ts';
import {
  createSession,
  deleteSession,
  hashPassword,
  hashToken,
  hasAdminClaimed,
  requireAuth,
  requireRole,
  verifyPassword,
  type AuthRequest,
} from './auth.ts';
import {
  analyzeResumeATS,
  analyzeSkillGaps,
  evaluateMockInterviewAnswer,
  generateAcademicBridge,
  generateBackupCareerPlan,
  generateCareerConfusionAnalysis,
  generateCareerDiscovery,
  generateCareerRoadmap,
  generateIndustryTrends,
  generateMentorSessionPrep,
  generateMockInterviewQuestions,
  generatePersonalizedDailyTasks,
  generateProjectIdeas,
  generateWhatIfSimulation,
  runPersonalCareerChat,
} from './ai.ts';

function safeJsonParse<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function getStudentFullContext(studentId: number) {
  const user = db.prepare('SELECT id, email, full_name, role, is_sample_demo FROM users WHERE id = ?').get(studentId) as
    | Record<string, unknown>
    | undefined;
  const profile = db.prepare('SELECT * FROM student_profiles WHERE user_id = ?').get(studentId) as
    | Record<string, unknown>
    | undefined;
  const skills = db
    .prepare('SELECT skill_name, category, proficiency, target_level FROM student_skills WHERE student_id = ?')
    .all(studentId);
  const goals = db
    .prepare("SELECT target_role, target_industry, timeline, status FROM career_goals WHERE student_id = ? ORDER BY id DESC LIMIT 3")
    .all(studentId);
  return { user, profile, skills, goals };
}

function awardAchievementIfEarned(studentId: number, badgeCode: string, title: string, description: string) {
  db.prepare(
    'INSERT OR IGNORE INTO achievements (student_id, badge_code, title, description) VALUES (?, ?, ?, ?)'
  ).run(studentId, badgeCode, title, description);
}

function computeCareerReadiness(studentId: number) {
  const profile = db.prepare('SELECT * FROM student_profiles WHERE user_id = ?').get(studentId) as
    | Record<string, unknown>
    | undefined;
  const skills = db.prepare('SELECT proficiency, category FROM student_skills WHERE student_id = ?').all(studentId) as Array<{
    proficiency: number;
    category: string;
  }>;
  const milestones = db
    .prepare(
      `SELECT m.completed FROM roadmap_milestones m
       JOIN career_roadmaps r ON r.id = m.roadmap_id
       WHERE r.student_id = ?`
    )
    .all(studentId) as Array<{ completed: number }>;
  const resumes = db
    .prepare('SELECT ats_score FROM resumes WHERE student_id = ? ORDER BY updated_at DESC LIMIT 1')
    .get(studentId) as { ats_score: number | null } | undefined;
  const projects = db
    .prepare('SELECT status FROM projects WHERE student_id = ?')
    .all(studentId) as Array<{ status: string }>;
  const certs = db
    .prepare('SELECT id FROM certifications WHERE student_id = ?')
    .all(studentId) as Array<{ id: number }>;
  const interviews = db
    .prepare("SELECT overall_score FROM mock_interviews WHERE student_id = ? AND status = 'completed'")
    .all(studentId) as Array<{ overall_score: number | null }>;
  const assessments = db
    .prepare('SELECT score, total FROM assessment_results WHERE student_id = ?')
    .all(studentId) as Array<{ score: number; total: number }>;

  const techSkills = skills.filter((s) => s.category === 'technical');
  const softSkills = skills.filter((s) => s.category === 'soft');
  const technicalScore = techSkills.length
    ? Math.round(techSkills.reduce((a, b) => a + b.proficiency, 0) / techSkills.length)
    : 30;
  const softScore = softSkills.length
    ? Math.round(softSkills.reduce((a, b) => a + b.proficiency, 0) / softSkills.length)
    : 35;

  const commAssessments = assessments.length
    ? Math.round(
        assessments.reduce((a, b) => a + (b.total > 0 ? (b.score / b.total) * 100 : 0), 0) / assessments.length
      )
    : 40;

  const resumeScore = resumes?.ats_score ? Math.min(100, resumes.ats_score) : 25;
  const completedProjects = projects.filter((p) => p.status === 'completed').length;
  const inProgressProjects = projects.filter((p) => p.status === 'in_progress').length;
  const projectScore = Math.min(100, 20 + completedProjects * 30 + inProgressProjects * 15);
  const certificationScore = Math.min(100, 15 + certs.length * 25);

  const interviewScore = interviews.length
    ? Math.round(interviews.reduce((a, b) => a + (b.overall_score || 60), 0) / interviews.length)
    : 25;

  const hasInternship = Boolean(profile?.internship_experience && String(profile.internship_experience).trim().length > 4);
  const completedMilestones = milestones.filter((m) => m.completed === 1).length;
  const roadmapPct = milestones.length ? Math.round((completedMilestones / milestones.length) * 100) : 0;
  const practicalExperienceScore = Math.min(
    100,
    (hasInternship ? 55 : 20) + Math.round(roadmapPct * 0.45)
  );

  const categories = [
    { name: 'Technical Skills', score: technicalScore, weight: 0.2 },
    { name: 'Soft Skills', score: softScore, weight: 0.1 },
    { name: 'Communication & Aptitude', score: commAssessments, weight: 0.1 },
    { name: 'Resume Quality', score: resumeScore, weight: 0.15 },
    { name: 'Projects', score: projectScore, weight: 0.15 },
    { name: 'Certifications', score: certificationScore, weight: 0.08 },
    { name: 'Interview Prep', score: interviewScore, weight: 0.12 },
    { name: 'Practical Experience', score: practicalExperienceScore, weight: 0.1 },
  ];

  const overallScore = Math.round(categories.reduce((sum, c) => sum + c.score * c.weight, 0));
  const sorted = [...categories].sort((a, b) => b.score - a.score);
  const strengths = sorted.slice(0, 3).map((c) => `${c.name} (${c.score}/100)`);
  const improvementAreas = sorted.slice(-3).reverse().map((c) => `${c.name} (${c.score}/100)`);

  return {
    overallScore,
    roadmapPct,
    categories: categories.map(({ name, score }) => ({ name, score })),
    strengths,
    improvementAreas,
    methodologyNote:
      'Transparent rubric weighted across skills (30%), resume & projects (30%), interview & communication (22%), practical experience (10%), and certifications (8%). This metric tracks preparation progress only and does not predict hiring decisions.',
  };
}

function handleApiError(res: Response, err: unknown, fallback = 'Operation failed') {
  const message = err instanceof Error ? err.message : fallback;
  const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
  res.status(status).json({ error: message });
}

export function registerApiRoutes(app: Express) {
  // ---------------- AUTH ROUTES ----------------
  app.get('/api/auth/admin-status', (_req, res) => {
    res.json({
      claimed: hasAdminClaimed(),
      hasEnvPasscode: Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0),
    });
  });

  app.post('/api/auth/admin-bootstrap', (req, res) => {
    const { email, fullName, password } = req.body as {
      email?: string;
      fullName?: string;
      password?: string;
    };
    if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
      res.status(403).json({ error: 'Administrator login uses the configured server passcode.' });
      return;
    }
    if (hasAdminClaimed()) {
      res.status(409).json({ error: 'Administrator account has already been claimed.' });
      return;
    }
    if (!email || !fullName || !password || password.length < 8) {
      res.status(400).json({ error: 'Provide a valid email, full name, and a password of at least 8 characters.' });
      return;
    }
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.trim().toLowerCase());
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = hashPassword(password);
    const result = db
      .prepare("INSERT INTO users (email, password_hash, role, full_name, status) VALUES (?, ?, 'admin', ?, 'active')")
      .run(email.trim().toLowerCase(), passwordHash, fullName.trim());
    const userId = Number(result.lastInsertRowid);
    db.prepare('INSERT INTO admin_profiles (user_id) VALUES (?)').run(userId);
    db.prepare('INSERT INTO notification_preferences (user_id) VALUES (?)').run(userId);

    const token = createSession(userId);
    res.json({
      token,
      user: {
        id: userId,
        email: email.trim().toLowerCase(),
        role: 'admin',
        fullName: fullName.trim(),
        avatarUrl: '',
        isSampleDemo: false,
      },
    });
  });

  app.post('/api/auth/register', (req, res) => {
    const { email, password, fullName, role, designation, organization, industry, yearsExperience } = req.body as {
      email?: string;
      password?: string;
      fullName?: string;
      role?: string;
      designation?: string;
      organization?: string;
      industry?: string;
      yearsExperience?: number;
    };

    if (!email || !password || !fullName || password.length < 6) {
      res.status(400).json({ error: 'Full name, valid email, and password (6+ chars) are required.' });
      return;
    }
    if (role !== 'student' && role !== 'mentor') {
      res.status(400).json({ error: 'Registration role must be student or mentor.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = hashPassword(password);
    const uRes = db
      .prepare('INSERT INTO users (email, password_hash, role, full_name, status) VALUES (?, ?, ?, ?, ?)')
      .run(normalizedEmail, passwordHash, role, fullName.trim(), 'active');
    const userId = Number(uRes.lastInsertRowid);

    db.prepare('INSERT INTO notification_preferences (user_id) VALUES (?)').run(userId);

    if (role === 'student') {
      db.prepare('INSERT INTO student_profiles (user_id, onboarding_completed) VALUES (?, 0)').run(userId);
      db.prepare('INSERT INTO daily_tasks (student_id, title, category) VALUES (?, ?, ?)').run(
        userId,
        'Complete your CareerOS profile & career discovery',
        'Onboarding'
      );
      db.prepare(
        'INSERT INTO notifications (user_id, title, message, category) VALUES (?, ?, ?, ?)'
      ).run(userId, 'Welcome to CareerOS AI', 'Finish onboarding to unlock your personalized roadmap and AI coach.', 'general');
    } else {
      db.prepare(
        `INSERT INTO mentor_profiles (user_id, designation, organization, industry, years_experience, verification_status)
         VALUES (?, ?, ?, ?, ?, 'pending')`
      ).run(
        userId,
        designation?.trim() || 'Industry Mentor',
        organization?.trim() || 'Independent',
        industry?.trim() || 'Technology',
        Number(yearsExperience) || 3
      );
      db.prepare(
        'INSERT INTO notifications (user_id, title, message, category) VALUES (?, ?, ?, ?)'
      ).run(
        userId,
        'Mentor Profile Pending Verification',
        'Your mentor profile is active in preview and queued for administrator verification.',
        'mentorship'
      );
    }

    const token = createSession(userId);
    res.status(201).json({
      token,
      user: {
        id: userId,
        email: normalizedEmail,
        role,
        fullName: fullName.trim(),
        avatarUrl: '',
        isSampleDemo: false,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = db
      .prepare('SELECT id, email, password_hash, role, full_name, avatar_url, status, is_sample_demo FROM users WHERE email = ?')
      .get(normalizedEmail) as
      | {
          id: number;
          email: string;
          password_hash: string;
          role: 'student' | 'mentor' | 'admin';
          full_name: string;
          avatar_url: string;
          status: string;
          is_sample_demo: number;
        }
      | undefined;

    if (!user) {
      // Check if env ADMIN_PASSCODE is configured and no admin row matches email yet
      if (process.env.ADMIN_PASSCODE && password === process.env.ADMIN_PASSCODE) {
        const adminRes = db
          .prepare("INSERT INTO users (email, password_hash, role, full_name, status) VALUES (?, ?, 'admin', 'Platform Administrator', 'active')")
          .run(normalizedEmail, hashPassword(password));
        const adminId = Number(adminRes.lastInsertRowid);
        db.prepare('INSERT INTO admin_profiles (user_id) VALUES (?)').run(adminId);
        const token = createSession(adminId);
        res.json({
          token,
          user: { id: adminId, email: normalizedEmail, role: 'admin', fullName: 'Platform Administrator', avatarUrl: '', isSampleDemo: false },
        });
        return;
      }
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (user.status === 'suspended') {
      res.status(403).json({ error: 'This account has been suspended by an administrator.' });
      return;
    }

    const validEnvAdmin =
      user.role === 'admin' &&
      Boolean(process.env.ADMIN_PASSCODE) &&
      password === process.env.ADMIN_PASSCODE;

    if (!validEnvAdmin && !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = createSession(user.id);
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.full_name,
        avatarUrl: user.avatar_url || '',
        isSampleDemo: Boolean(user.is_sample_demo),
      },
    });
  });

  app.post('/api/auth/demo-login', (req, res) => {
    const { role } = req.body as { role?: 'student' | 'mentor' };
    const targetEmail =
      role === 'mentor' ? 'mateo.rivera.mentor@careeros.demo' : 'ananya.sharma.demo@careeros.edu';
    const user = db
      .prepare('SELECT id, email, role, full_name, avatar_url, status, is_sample_demo FROM users WHERE email = ?')
      .get(targetEmail) as
      | {
          id: number;
          email: string;
          role: 'student' | 'mentor';
          full_name: string;
          avatar_url: string;
          status: string;
          is_sample_demo: number;
        }
      | undefined;

    if (!user) {
      res.status(404).json({ error: 'Sample workspace account not found.' });
      return;
    }
    const token = createSession(user.id);
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.full_name,
        avatarUrl: user.avatar_url || '',
        isSampleDemo: Boolean(user.is_sample_demo),
      },
    });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const { email } = req.body as { email?: string };
    if (!email) {
      res.status(400).json({ error: 'Email is required.' });
      return;
    }
    const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email.trim().toLowerCase()) as
      | { id: number }
      | undefined;
    if (!user) {
      res.json({ message: 'If an account matches that email, a recovery code has been issued.' });
      return;
    }
    const code = String(crypto.randomInt(100000, 999999));
    const codeHash = hashToken(code);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    db.prepare('INSERT INTO password_resets (user_id, code_hash, expires_at) VALUES (?, ?, ?)').run(
      user.id,
      codeHash,
      expiresAt
    );
    res.json({
      message: 'Recovery code generated (Preview Mode — no SMTP configured).',
      previewCode: code,
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const { email, code, newPassword } = req.body as { email?: string; code?: string; newPassword?: string };
    if (!email || !code || !newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Email, recovery code, and a 6+ character new password are required.' });
      return;
    }
    const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email.trim().toLowerCase()) as
      | { id: number }
      | undefined;
    if (!user) {
      res.status(400).json({ error: 'Invalid recovery request.' });
      return;
    }
    const resetRow = db
      .prepare(
        'SELECT id, expires_at FROM password_resets WHERE user_id = ? AND code_hash = ? AND used = 0 ORDER BY id DESC LIMIT 1'
      )
      .get(user.id, hashToken(code.trim())) as { id: number; expires_at: string } | undefined;

    if (!resetRow || new Date(resetRow.expires_at).getTime() < Date.now()) {
      res.status(400).json({ error: 'Invalid or expired recovery code.' });
      return;
    }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), user.id);
    db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(resetRow.id);
    res.json({ message: 'Password updated successfully. You may now sign in.' });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthRequest, res) => {
    const token = req.headers.authorization?.slice(7).trim();
    if (token) deleteSession(token);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    const user = req.user!;
    let onboardingCompleted = true;
    if (user.role === 'student') {
      const profile = db
        .prepare('SELECT onboarding_completed FROM student_profiles WHERE user_id = ?')
        .get(user.id) as { onboarding_completed: number } | undefined;
      onboardingCompleted = Boolean(profile?.onboarding_completed);
    }
    res.json({ user, onboardingCompleted });
  });

  // ---------------- STUDENT PROFILE, ONBOARDING & DASHBOARD ----------------
  app.get('/api/student/profile', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const row = db.prepare('SELECT * FROM student_profiles WHERE user_id = ?').get(studentId) as Record<string, unknown>;
    const skills = db.prepare('SELECT * FROM student_skills WHERE student_id = ? ORDER BY proficiency DESC').all(studentId);
    res.json({
      profile: {
        fullName: req.user!.fullName,
        email: req.user!.email,
        qualification: row?.qualification || '',
        collegeName: row?.college_name || '',
        department: row?.department || '',
        graduationYear: row?.graduation_year || 2027,
        technicalSkills: safeJsonParse<string[]>(row?.technical_skills_json, []),
        nonTechnicalSkills: safeJsonParse<string[]>(row?.non_technical_skills_json, []),
        interests: safeJsonParse<string[]>(row?.interests_json, []),
        careerAspirations: row?.career_aspirations || '',
        preferredIndustries: safeJsonParse<string[]>(row?.preferred_industries_json, []),
        certificationsSummary: safeJsonParse<string[]>(row?.certifications_summary_json, []),
        academicProjects: safeJsonParse<string[]>(row?.academic_projects_json, []),
        internshipExperience: row?.internship_experience || '',
        currentCareerGoals: row?.current_career_goals || '',
        onboardingCompleted: Boolean(row?.onboarding_completed),
        streakDays: row?.streak_days || 1,
      },
      skills,
    });
  });

  app.put('/api/student/onboarding', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const body = req.body as Record<string, unknown>;
    const fullName = typeof body.fullName === 'string' && body.fullName.trim() ? body.fullName.trim() : req.user!.fullName;
    db.prepare('UPDATE users SET full_name = ? WHERE id = ?').run(fullName, studentId);

    const techSkills = Array.isArray(body.technicalSkills) ? (body.technicalSkills as string[]) : [];
    const softSkills = Array.isArray(body.nonTechnicalSkills) ? (body.nonTechnicalSkills as string[]) : [];
    const interests = Array.isArray(body.interests) ? (body.interests as string[]) : [];
    const preferredIndustries = Array.isArray(body.preferredIndustries) ? (body.preferredIndustries as string[]) : [];
    const certs = Array.isArray(body.certificationsSummary) ? (body.certificationsSummary as string[]) : [];
    const academicProjects = Array.isArray(body.academicProjects) ? (body.academicProjects as string[]) : [];

    db.prepare(
      `INSERT INTO student_profiles (
        user_id, qualification, college_name, department, graduation_year,
        technical_skills_json, non_technical_skills_json, interests_json,
        career_aspirations, preferred_industries_json, certifications_summary_json,
        academic_projects_json, internship_experience, current_career_goals, onboarding_completed, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET
        qualification = excluded.qualification,
        college_name = excluded.college_name,
        department = excluded.department,
        graduation_year = excluded.graduation_year,
        technical_skills_json = excluded.technical_skills_json,
        non_technical_skills_json = excluded.non_technical_skills_json,
        interests_json = excluded.interests_json,
        career_aspirations = excluded.career_aspirations,
        preferred_industries_json = excluded.preferred_industries_json,
        certifications_summary_json = excluded.certifications_summary_json,
        academic_projects_json = excluded.academic_projects_json,
        internship_experience = excluded.internship_experience,
        current_career_goals = excluded.current_career_goals,
        onboarding_completed = 1,
        updated_at = datetime('now')`
    ).run(
      studentId,
      String(body.qualification || ''),
      String(body.collegeName || ''),
      String(body.department || ''),
      Number(body.graduationYear) || 2027,
      JSON.stringify(techSkills),
      JSON.stringify(softSkills),
      JSON.stringify(interests),
      String(body.careerAspirations || ''),
      JSON.stringify(preferredIndustries),
      JSON.stringify(certs),
      JSON.stringify(academicProjects),
      String(body.internshipExperience || ''),
      String(body.currentCareerGoals || '')
    );

    const upsertSkill = db.prepare(
      `INSERT INTO student_skills (student_id, skill_name, category, proficiency, target_level)
       VALUES (?, ?, ?, 60, 85)
       ON CONFLICT(student_id, skill_name) DO NOTHING`
    );
    for (const s of techSkills) {
      if (s.trim()) upsertSkill.run(studentId, s.trim(), 'technical');
    }
    for (const s of softSkills) {
      if (s.trim()) upsertSkill.run(studentId, s.trim(), 'soft');
    }

    if (String(body.currentCareerGoals || '').trim()) {
      const existingGoal = db
        .prepare("SELECT id FROM career_goals WHERE student_id = ? AND status = 'active'")
        .get(studentId);
      if (!existingGoal) {
        db.prepare(
          "INSERT INTO career_goals (student_id, target_role, target_industry, timeline, status) VALUES (?, ?, ?, '6 months', 'active')"
        ).run(studentId, String(body.currentCareerGoals).slice(0, 80), preferredIndustries[0] || 'Technology');
      }
    }

    awardAchievementIfEarned(
      studentId,
      'profile_initialized',
      'Career Profile Calibrated',
      'Completed full academic, skill, and goal onboarding.'
    );

    res.json({ ok: true, fullName });
  });

  app.get('/api/student/dashboard', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const readiness = computeCareerReadiness(studentId);
    const profile = db.prepare('SELECT * FROM student_profiles WHERE user_id = ?').get(studentId) as Record<string, unknown>;
    const roadmap = db
      .prepare('SELECT * FROM career_roadmaps WHERE student_id = ? ORDER BY updated_at DESC LIMIT 1')
      .get(studentId) as Record<string, unknown> | undefined;
    const milestones = roadmap
      ? db.prepare('SELECT * FROM roadmap_milestones WHERE roadmap_id = ? ORDER BY sort_order ASC').all(roadmap.id as number)
      : [];
    const tasks = db
      .prepare('SELECT * FROM daily_tasks WHERE student_id = ? ORDER BY completed ASC, id DESC LIMIT 8')
      .all(studentId);
    const recommendedMentors = db
      .prepare(
        `SELECT u.id, u.full_name, u.avatar_url, mp.designation, mp.organization, mp.industry, mp.years_experience,
                mp.expertise_json, mp.rating_avg, mp.review_count, mp.verification_status, mp.is_sample_demo
         FROM users u
         JOIN mentor_profiles mp ON mp.user_id = u.id
         WHERE u.role = 'mentor' AND u.status = 'active'
         ORDER BY mp.rating_avg DESC LIMIT 3`
      )
      .all();
    const sessions = db
      .prepare(
        `SELECT ms.*, u.full_name as mentor_name, mp.designation as mentor_designation
         FROM mentorship_sessions ms
         JOIN users u ON u.id = ms.mentor_id
         LEFT JOIN mentor_profiles mp ON mp.user_id = ms.mentor_id
         WHERE ms.student_id = ? OR ms.session_type = 'group'
         ORDER BY ms.id DESC LIMIT 4`
      )
      .all(studentId);
    const applications = db
      .prepare(
        `SELECT ja.*, jo.title, jo.company, jo.deadline, jo.type, jo.is_sample_demo
         FROM job_applications ja
         JOIN job_opportunities jo ON jo.id = ja.opportunity_id
         WHERE ja.student_id = ? ORDER BY ja.updated_at DESC LIMIT 5`
      )
      .all(studentId);
    const opportunities = db
      .prepare('SELECT * FROM job_opportunities ORDER BY id ASC LIMIT 3')
      .all();
    const projects = db
      .prepare('SELECT id, title, level, status, portfolio_visible FROM projects WHERE student_id = ? ORDER BY id DESC LIMIT 4')
      .all(studentId);
    const achievements = db
      .prepare('SELECT * FROM achievements WHERE student_id = ? ORDER BY earned_at DESC')
      .all(studentId);
    const notifications = db
      .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 6')
      .all(studentId);

    res.json({
      readiness,
      streakDays: profile?.streak_days || 1,
      currentGoal: profile?.current_career_goals || '',
      roadmap: roadmap ? { ...roadmap, milestones } : null,
      tasks,
      recommendedMentors,
      sessions,
      applications,
      opportunities,
      projects,
      achievements,
      notifications,
    });
  });

  app.get('/api/student/timeline', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const profile = db.prepare('SELECT graduation_year, college_name, qualification, internship_experience, created_at FROM student_profiles JOIN users ON users.id = student_profiles.user_id WHERE user_id = ?').get(studentId) as Record<string, unknown>;
    const projects = db.prepare('SELECT title, level, status, created_at FROM projects WHERE student_id = ?').all(studentId) as Array<Record<string, unknown>>;
    const certs = db.prepare('SELECT title, issuer, issue_date FROM certifications WHERE student_id = ?').all(studentId) as Array<Record<string, unknown>>;
    const sessions = db.prepare('SELECT title, scheduled_at, status FROM mentorship_sessions WHERE student_id = ?').all(studentId) as Array<Record<string, unknown>>;
    const apps = db.prepare("SELECT jo.title, jo.company, ja.status, ja.updated_at FROM job_applications ja JOIN job_opportunities jo ON jo.id = ja.opportunity_id WHERE ja.student_id = ?").all(studentId) as Array<Record<string, unknown>>;
    const achievements = db.prepare('SELECT title, description, earned_at FROM achievements WHERE student_id = ?').all(studentId) as Array<Record<string, unknown>>;
    const completedMilestones = db.prepare('SELECT m.title, m.stage FROM roadmap_milestones m JOIN career_roadmaps r ON r.id = m.roadmap_id WHERE r.student_id = ? AND m.completed = 1').all(studentId) as Array<Record<string, unknown>>;

    res.json({
      graduationYear: profile?.graduation_year || 2027,
      collegeName: profile?.college_name || '',
      qualification: profile?.qualification || '',
      internshipExperience: profile?.internship_experience || '',
      items: [
        ...completedMilestones.map((m) => ({ type: 'Milestone', title: String(m.title), subtitle: `${m.stage} Stage`, date: 'Completed' })),
        ...projects.map((p) => ({ type: 'Project', title: String(p.title), subtitle: `${p.level} · ${p.status}`, date: String(p.created_at).slice(0, 10) })),
        ...certs.map((c) => ({ type: 'Certification', title: String(c.title), subtitle: String(c.issuer), date: String(c.issue_date) })),
        ...sessions.map((s) => ({ type: 'Mentorship', title: String(s.title), subtitle: String(s.status), date: String(s.scheduled_at) })),
        ...apps.map((a) => ({ type: 'Application', title: `${a.title} at ${a.company}`, subtitle: String(a.status), date: String(a.updated_at).slice(0, 10) })),
        ...achievements.map((ac) => ({ type: 'Achievement', title: String(ac.title), subtitle: String(ac.description), date: String(ac.earned_at).slice(0, 10) })),
      ],
    });
  });

  app.get('/api/student/reports', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const readiness = computeCareerReadiness(studentId);
    const reports = db
      .prepare('SELECT * FROM career_progress_reports WHERE student_id = ? ORDER BY id DESC LIMIT 8')
      .all(studentId);
    const completedTasks = (db.prepare('SELECT COUNT(*) as c FROM daily_tasks WHERE student_id = ? AND completed = 1').get(studentId) as { c: number }).c;
    const completedResources = (db.prepare("SELECT COUNT(*) as c FROM learning_progress WHERE student_id = ? AND status = 'completed'").get(studentId) as { c: number }).c;
    const interviewsCompleted = (db.prepare("SELECT COUNT(*) as c FROM mock_interviews WHERE student_id = ? AND status = 'completed'").get(studentId) as { c: number }).c;
    const applicationsCount = (db.prepare('SELECT COUNT(*) as c FROM job_applications WHERE student_id = ?').get(studentId) as { c: number }).c;

    res.json({
      readiness,
      stats: { completedTasks, completedResources, interviewsCompleted, applicationsCount },
      reports,
    });
  });

  app.post('/api/student/reports/generate', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const { periodLabel } = req.body as { periodLabel?: string };
    const readiness = computeCareerReadiness(studentId);
    const label = periodLabel?.trim() || `Progress Snapshot — ${new Date().toISOString().slice(0, 10)}`;
    const summaryJson = JSON.stringify(readiness);
    const result = db
      .prepare('INSERT INTO career_progress_reports (student_id, period_label, summary_json) VALUES (?, ?, ?)')
      .run(studentId, label, summaryJson);
    res.status(201).json({
      id: Number(result.lastInsertRowid),
      period_label: label,
      summary_json: summaryJson,
      created_at: new Date().toISOString(),
    });
  });

  // ---------------- ROADMAPS & SKILLS ----------------
  app.get('/api/roadmaps', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const roadmaps = db
      .prepare('SELECT * FROM career_roadmaps WHERE student_id = ? ORDER BY updated_at DESC')
      .all(studentId) as Array<Record<string, unknown>>;
    const withMilestones = roadmaps.map((r) => ({
      ...r,
      milestones: db
        .prepare('SELECT * FROM roadmap_milestones WHERE roadmap_id = ? ORDER BY sort_order ASC')
        .all(r.id as number),
    }));
    res.json({ roadmaps: withMilestones });
  });

  app.post('/api/roadmaps/generate', requireAuth, requireRole('student'), async (req: AuthRequest, res) => {
    try {
      const studentId = req.user!.id;
      const { targetRole, timeline } = req.body as { targetRole?: string; timeline?: string };
      if (!targetRole?.trim()) {
        res.status(400).json({ error: 'Please specify a target role or career path.' });
        return;
      }
      const ctx = getStudentFullContext(studentId);
      const generated = await generateCareerRoadmap({
        targetRole: targetRole.trim(),
        timeline,
        profile: ctx,
      });

      const rRes = db
        .prepare('INSERT INTO career_roadmaps (student_id, target_role, summary, overview_json) VALUES (?, ?, ?, ?)')
        .run(
          studentId,
          targetRole.trim(),
          generated.summary,
          JSON.stringify({ estimatedWeeks: generated.estimatedWeeks, weeklyHours: generated.weeklyHours })
        );
      const roadmapId = Number(rRes.lastInsertRowid);
      const validStages = new Set(['Beginner', 'Intermediate', 'Advanced', 'Job-Readiness']);
      const insertM = db.prepare(
        `INSERT INTO roadmap_milestones (roadmap_id, stage, title, description, category, resource_title, estimated_hours, completed, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`
      );
      generated.milestones.forEach((m, idx) => {
        const stage = validStages.has(m.stage) ? m.stage : 'Beginner';
        insertM.run(roadmapId, stage, m.title, m.description, m.category || 'skill', m.resourceTitle || '', m.estimatedHours || 4, idx + 1);
      });

      db.prepare('UPDATE student_profiles SET current_career_goals = ?, updated_at = datetime(\'now\') WHERE user_id = ?').run(
        targetRole.trim(),
        studentId
      );

      const roadmap = db.prepare('SELECT * FROM career_roadmaps WHERE id = ?').get(roadmapId) as Record<string, unknown>;
      const milestones = db.prepare('SELECT * FROM roadmap_milestones WHERE roadmap_id = ? ORDER BY sort_order ASC').all(roadmapId);
      res.status(201).json({ roadmap: { ...roadmap, milestones } });
    } catch (err) {
      handleApiError(res, err, 'Failed to generate roadmap.');
    }
  });

  app.post('/api/roadmaps/milestones/:id/toggle', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const milestoneId = Number(req.params.id);
    const row = db
      .prepare(
        `SELECT m.id, m.completed, m.roadmap_id FROM roadmap_milestones m
         JOIN career_roadmaps r ON r.id = m.roadmap_id
         WHERE m.id = ? AND r.student_id = ?`
      )
      .get(milestoneId, studentId) as { id: number; completed: number; roadmap_id: number } | undefined;

    if (!row) {
      res.status(404).json({ error: 'Milestone not found.' });
      return;
    }
    const nextVal = row.completed ? 0 : 1;
    db.prepare('UPDATE roadmap_milestones SET completed = ? WHERE id = ?').run(nextVal, milestoneId);
    db.prepare("UPDATE career_roadmaps SET updated_at = datetime('now') WHERE id = ?").run(row.roadmap_id);

    const completedCount = (
      db
        .prepare(
          `SELECT COUNT(*) as c FROM roadmap_milestones m
           JOIN career_roadmaps r ON r.id = m.roadmap_id
           WHERE r.student_id = ? AND m.completed = 1`
        )
        .get(studentId) as { c: number }
    ).c;
    if (completedCount >= 3) {
      awardAchievementIfEarned(
        studentId,
        'roadmap_momentum',
        'Roadmap Builder',
        'Completed 3 or more personalized career roadmap milestones.'
      );
    }
    res.json({ id: milestoneId, completed: Boolean(nextVal) });
  });

  app.get('/api/skills', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const skills = db.prepare('SELECT * FROM student_skills WHERE student_id = ? ORDER BY category, proficiency DESC').all(studentId);
    const catalog = db.prepare('SELECT * FROM skills ORDER BY category, name').all();
    res.json({ skills, catalog });
  });

  app.post('/api/skills', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const { skillName, category, proficiency, targetLevel } = req.body as {
      skillName?: string;
      category?: 'technical' | 'soft';
      proficiency?: number;
      targetLevel?: number;
    };
    if (!skillName?.trim() || (category !== 'technical' && category !== 'soft')) {
      res.status(400).json({ error: 'Valid skill name and category are required.' });
      return;
    }
    db.prepare(
      `INSERT INTO student_skills (student_id, skill_name, category, proficiency, target_level, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(student_id, skill_name) DO UPDATE SET
         proficiency = excluded.proficiency,
         target_level = excluded.target_level,
         updated_at = datetime('now')`
    ).run(studentId, skillName.trim(), category, Math.min(100, Math.max(0, Number(proficiency) || 50)), Math.min(100, Math.max(0, Number(targetLevel) || 85)));
    const skills = db.prepare('SELECT * FROM student_skills WHERE student_id = ? ORDER BY category, proficiency DESC').all(studentId);
    res.json({ skills });
  });

  app.post('/api/skills/gap-analyze', requireAuth, requireRole('student'), async (req: AuthRequest, res) => {
    try {
      const studentId = req.user!.id;
      const { targetRole } = req.body as { targetRole?: string };
      if (!targetRole?.trim()) {
        res.status(400).json({ error: 'Target job role is required.' });
        return;
      }
      const currentSkills = db
        .prepare('SELECT skill_name, category, proficiency FROM student_skills WHERE student_id = ?')
        .all(studentId) as Array<{ skill_name: string; category: string; proficiency: number }>;
      const ctx = getStudentFullContext(studentId);
      const analysis = await analyzeSkillGaps({
        targetRole: targetRole.trim(),
        currentSkills,
        profile: ctx,
      });
      res.json({ analysis });
    } catch (err) {
      handleApiError(res, err, 'Failed to analyze skill gaps.');
    }
  });

  // ---------------- LEARNING HUB & ASSESSMENTS ----------------
  app.get('/api/learning/resources', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const resources = db
      .prepare(
        `SELECT lr.*, lp.status as user_status, lp.progress_pct, lp.quiz_score
         FROM learning_resources lr
         LEFT JOIN learning_progress lp ON lp.resource_id = lr.id AND lp.student_id = ?
         ORDER BY lr.category, lr.id`
      )
      .all(studentId);
    res.json({ resources });
  });

  app.post('/api/learning/progress', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const { resourceId, status, progressPct, quizScore } = req.body as {
      resourceId?: number;
      status?: 'not_started' | 'in_progress' | 'completed';
      progressPct?: number;
      quizScore?: number;
    };
    if (!resourceId) {
      res.status(400).json({ error: 'resourceId is required.' });
      return;
    }
    const validStatus = status === 'completed' || status === 'in_progress' ? status : 'not_started';
    db.prepare(
      `INSERT INTO learning_progress (student_id, resource_id, status, progress_pct, quiz_score, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(student_id, resource_id) DO UPDATE SET
         status = excluded.status,
         progress_pct = excluded.progress_pct,
         quiz_score = COALESCE(excluded.quiz_score, learning_progress.quiz_score),
         updated_at = datetime('now')`
    ).run(studentId, resourceId, validStatus, Number(progressPct) || (validStatus === 'completed' ? 100 : 50), quizScore ?? null);

    if (validStatus === 'completed') {
      const completedTotal = (
        db.prepare("SELECT COUNT(*) as c FROM learning_progress WHERE student_id = ? AND status = 'completed'").get(studentId) as { c: number }
      ).c;
      if (completedTotal >= 2) {
        awardAchievementIfEarned(
          studentId,
          'skill_learner_2',
          'Dedicated Skill Builder',
          'Completed 2 or more verified Learning Hub modules and quizzes.'
        );
      }
    }

    res.json({ ok: true });
  });

  app.get('/api/assessments', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const assessments = db.prepare('SELECT * FROM assessments ORDER BY type, id').all();
    const results = db
      .prepare(
        `SELECT ar.*, a.title, a.type, a.sub_area
         FROM assessment_results ar
         JOIN assessments a ON a.id = ar.assessment_id
         WHERE ar.student_id = ? ORDER BY ar.created_at DESC`
      )
      .all(studentId);
    res.json({ assessments, results });
  });

  app.post('/api/assessments/submit', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const { assessmentId, answers } = req.body as { assessmentId?: number; answers?: number[] };
    if (!assessmentId || !Array.isArray(answers)) {
      res.status(400).json({ error: 'Valid assessment and answers are required.' });
      return;
    }
    const assessment = db.prepare('SELECT * FROM assessments WHERE id = ?').get(Number(assessmentId)) as
      | { id: number; questions_json: string }
      | undefined;
    if (!assessment) {
      res.status(400).json({ error: 'Assessment not found.' });
      return;
    }
    const questions = safeJsonParse<Array<{ answer: number; explanation: string }>>(assessment.questions_json, []);
    let score = 0;
    const review = questions.map((q, idx) => {
      const correct = answers[idx] === q.answer;
      if (correct) score++;
      return { selected: answers[idx], correctAnswer: q.answer, isCorrect: correct, explanation: q.explanation };
    });
    db.prepare('INSERT INTO assessment_results (student_id, assessment_id, score, total, answers_json) VALUES (?, ?, ?, ?, ?)').run(
      studentId,
      assessment.id,
      score,
      questions.length,
      JSON.stringify(answers)
    );
    res.json({ score, total: questions.length, review });
  });

  // ---------------- RESUMES & ATS ----------------
  app.get('/api/resumes', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const resumes = db
      .prepare('SELECT * FROM resumes WHERE student_id = ? ORDER BY updated_at DESC')
      .all(req.user!.id);
    res.json({ resumes });
  });

  app.post('/api/resumes', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const { id, title, template, content } = req.body as {
      id?: number;
      title?: string;
      template?: 'modern' | 'classic' | 'technical';
      content?: Record<string, unknown>;
    };
    if (!title?.trim() || !content) {
      res.status(400).json({ error: 'Resume title and content are required.' });
      return;
    }
    const safeTemplate = template === 'classic' || template === 'technical' ? template : 'modern';
    if (id) {
      db.prepare(
        "UPDATE resumes SET title = ?, template = ?, content_json = ?, updated_at = datetime('now') WHERE id = ? AND student_id = ?"
      ).run(title.trim(), safeTemplate, JSON.stringify(content), id, studentId);
      const updated = db.prepare('SELECT * FROM resumes WHERE id = ? AND student_id = ?').get(id, studentId);
      res.json({ resume: updated });
      return;
    }
    const result = db
      .prepare('INSERT INTO resumes (student_id, title, template, content_json) VALUES (?, ?, ?, ?)')
      .run(studentId, title.trim(), safeTemplate, JSON.stringify(content));
    const created = db.prepare('SELECT * FROM resumes WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ resume: created });
  });

  app.post('/api/resumes/analyze', requireAuth, requireRole('student'), async (req: AuthRequest, res) => {
    try {
      const studentId = req.user!.id;
      const { resumeId, content, rawText, targetJobDescription } = req.body as {
        resumeId?: number;
        content?: Record<string, unknown>;
        rawText?: string;
        targetJobDescription?: string;
      };
      const analysis = await analyzeResumeATS({
        resumeContent: content || {},
        rawText,
        targetJobDescription,
      });
      if (resumeId) {
        db.prepare(
          "UPDATE resumes SET ats_score = ?, ats_feedback_json = ?, updated_at = datetime('now') WHERE id = ? AND student_id = ?"
        ).run(analysis.atsScore, JSON.stringify(analysis), resumeId, studentId);
      }
      res.json({ analysis });
    } catch (err) {
      handleApiError(res, err, 'Failed to analyze resume.');
    }
  });

  // ---------------- MOCK INTERVIEWS ----------------
  app.get('/api/interviews', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const interviews = db
      .prepare('SELECT * FROM mock_interviews WHERE student_id = ? ORDER BY id DESC')
      .all(req.user!.id) as Array<Record<string, unknown>>;
    const enriched = interviews.map((iv) => ({
      ...iv,
      feedback: db.prepare('SELECT * FROM interview_feedback WHERE interview_id = ? ORDER BY question_index ASC').all(iv.id as number),
    }));
    res.json({ interviews: enriched });
  });

  app.post('/api/interviews/start', requireAuth, requireRole('student'), async (req: AuthRequest, res) => {
    try {
      const studentId = req.user!.id;
      const { role, interviewType } = req.body as { role?: string; interviewType?: string };
      if (!role?.trim() || !interviewType) {
        res.status(400).json({ error: 'Target role and interview type are required.' });
        return;
      }
      const validType = ['technical', 'hr', 'aptitude', 'communication'].includes(interviewType) ? interviewType : 'technical';
      const ctx = getStudentFullContext(studentId);
      const generated = await generateMockInterviewQuestions({ role: role.trim(), interviewType: validType, profile: ctx });

      const result = db
        .prepare('INSERT INTO mock_interviews (student_id, role, interview_type, questions_json) VALUES (?, ?, ?, ?)')
        .run(studentId, role.trim(), validType, JSON.stringify(generated.questions));
      const interview = db.prepare('SELECT * FROM mock_interviews WHERE id = ?').get(Number(result.lastInsertRowid));
      res.status(201).json({ interview });
    } catch (err) {
      handleApiError(res, err, 'Failed to start mock interview.');
    }
  });

  app.post('/api/interviews/:id/answer', requireAuth, requireRole('student'), async (req: AuthRequest, res) => {
    try {
      const studentId = req.user!.id;
      const interviewId = Number(req.params.id);
      const { questionIndex, answer } = req.body as { questionIndex?: number; answer?: string };
      const interview = db
        .prepare('SELECT * FROM mock_interviews WHERE id = ? AND student_id = ?')
        .get(interviewId, studentId) as
        | { id: number; role: string; interview_type: string; questions_json: string; transcript_json: string }
        | undefined;
      if (!interview) {
        res.status(404).json({ error: 'Interview session not found.' });
        return;
      }
      const questions = safeJsonParse<Array<{ question: string }>>(interview.questions_json, []);
      const qIdx = Number(questionIndex) || 0;
      const questionObj = questions[qIdx];
      if (!questionObj || !answer?.trim()) {
        res.status(400).json({ error: 'Valid question index and answer text are required.' });
        return;
      }

      const evaluation = await evaluateMockInterviewAnswer({
        role: interview.role,
        interviewType: interview.interview_type,
        question: questionObj.question,
        answer: answer.trim(),
      });

      const transcript = safeJsonParse<Array<Record<string, unknown>>>(interview.transcript_json, []);
      transcript.push({ questionIndex: qIdx, question: questionObj.question, answer: answer.trim(), evaluation });

      db.prepare(
        'INSERT INTO interview_feedback (interview_id, question_index, score, strengths, weak_areas, improved_structure) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(interviewId, qIdx, evaluation.score, evaluation.strengths, evaluation.weakAreas, evaluation.improvedStructure);

      const allFeedback = db
        .prepare('SELECT score FROM interview_feedback WHERE interview_id = ?')
        .all(interviewId) as Array<{ score: number }>;
      const avgScore = Math.round(allFeedback.reduce((a, b) => a + b.score, 0) / allFeedback.length);
      const isDone = transcript.length >= questions.length;

      db.prepare('UPDATE mock_interviews SET transcript_json = ?, overall_score = ?, status = ? WHERE id = ?').run(
        JSON.stringify(transcript),
        avgScore,
        isDone ? 'completed' : 'in_progress',
        interviewId
      );

      if (isDone) {
        awardAchievementIfEarned(
          studentId,
          'mock_interview_finisher',
          'Interview Practice Finisher',
          'Completed a full simulated AI mock interview loop.'
        );
      }

      res.json({ evaluation, overallScore: avgScore, completed: isDone });
    } catch (err) {
      handleApiError(res, err, 'Failed to evaluate answer.');
    }
  });

  // ---------------- PROJECTS, CERTIFICATIONS & ACHIEVEMENTS ----------------
  app.get('/api/projects', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const projects = db.prepare('SELECT * FROM projects WHERE student_id = ? ORDER BY id DESC').all(req.user!.id);
    res.json({ projects });
  });

  app.post('/api/projects/generate', requireAuth, requireRole('student'), async (req: AuthRequest, res) => {
    try {
      const { interestArea, skillLevel, preferredTech, careerGoal } = req.body as {
        interestArea?: string;
        skillLevel?: string;
        preferredTech?: string;
        careerGoal?: string;
      };
      const result = await generateProjectIdeas({
        interestArea: interestArea || 'Software Engineering',
        skillLevel: skillLevel || 'Intermediate',
        preferredTech: preferredTech || 'TypeScript, React, Python',
        careerGoal: careerGoal || 'Internship Readiness',
      });
      res.json(result);
    } catch (err) {
      handleApiError(res, err, 'Failed to generate project ideas.');
    }
  });

  app.post('/api/projects', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const p = req.body as Record<string, unknown>;
    if (!p.title || !p.description) {
      res.status(400).json({ error: 'Project title and description are required.' });
      return;
    }
    const level = p.level === 'Beginner' || p.level === 'Advanced' ? p.level : 'Intermediate';
    const result = db
      .prepare(
        `INSERT INTO projects (
          student_id, title, description, problem_statement, objectives_json, tech_stack_json,
          features_json, roadmap_json, expected_outcome, level, status, portfolio_visible
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'planned', 0)`
      )
      .run(
        studentId,
        String(p.title),
        String(p.description),
        String(p.problemStatement || ''),
        JSON.stringify(Array.isArray(p.objectives) ? p.objectives : []),
        JSON.stringify(Array.isArray(p.requiredTechnologies) ? p.requiredTechnologies : []),
        JSON.stringify(Array.isArray(p.features) ? p.features : []),
        JSON.stringify(Array.isArray(p.implementationRoadmap) ? p.implementationRoadmap : []),
        String(p.expectedOutcome || ''),
        level
      );
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ project });
  });

  app.patch('/api/projects/:id', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const id = Number(req.params.id);
    const { status, portfolioVisible } = req.body as { status?: string; portfolioVisible?: boolean };
    const existing = db.prepare('SELECT id FROM projects WHERE id = ? AND student_id = ?').get(id, studentId);
    if (!existing) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    if (status && ['planned', 'in_progress', 'completed'].includes(status)) {
      db.prepare('UPDATE projects SET status = ? WHERE id = ?').run(status, id);
      if (status === 'completed') {
        awardAchievementIfEarned(
          studentId,
          'project_shipped',
          'Capstone Builder',
          'Completed and documented a practical career project.'
        );
      }
    }
    if (typeof portfolioVisible === 'boolean') {
      db.prepare('UPDATE projects SET portfolio_visible = ? WHERE id = ?').run(portfolioVisible ? 1 : 0, id);
    }
    const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
    res.json({ project: updated });
  });

  app.get('/api/certifications', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const certifications = db
      .prepare('SELECT * FROM certifications WHERE student_id = ? ORDER BY id DESC')
      .all(req.user!.id);
    const achievements = db
      .prepare('SELECT * FROM achievements WHERE student_id = ? ORDER BY earned_at DESC')
      .all(req.user!.id);
    res.json({ certifications, achievements });
  });

  app.post('/api/certifications', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const { title, issuer, issueDate, credentialUrl, fileName } = req.body as {
      title?: string;
      issuer?: string;
      issueDate?: string;
      credentialUrl?: string;
      fileName?: string;
    };
    if (!title?.trim() || !issuer?.trim() || !issueDate?.trim()) {
      res.status(400).json({ error: 'Title, issuer, and issue date are required.' });
      return;
    }
    const result = db
      .prepare(
        'INSERT INTO certifications (student_id, title, issuer, issue_date, credential_url, file_name) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(studentId, title.trim(), issuer.trim(), issueDate.trim(), credentialUrl?.trim() || '', fileName?.trim() || '');
    const cert = db.prepare('SELECT * FROM certifications WHERE id = ?').get(Number(result.lastInsertRowid));
    awardAchievementIfEarned(
      studentId,
      'certified_learner',
      'Verified Credential Logged',
      'Recorded a completed certification in your portfolio tracker.'
    );
    res.status(201).json({ certification: cert });
  });

  // ---------------- CAREEROS CONNECT (MENTORSHIP & ALUMNI) ----------------
  app.get('/api/mentors', requireAuth, (req: AuthRequest, res) => {
    const mentors = db
      .prepare(
        `SELECT u.id, u.full_name, u.avatar_url, mp.*
         FROM users u
         JOIN mentor_profiles mp ON mp.user_id = u.id
         WHERE u.role = 'mentor' AND u.status = 'active'
         ORDER BY mp.verification_status = 'verified' DESC, mp.rating_avg DESC`
      )
      .all() as Array<Record<string, unknown>>;

    const enriched = mentors.map((m) => ({
      ...m,
      slots: db.prepare('SELECT * FROM mentor_availability WHERE mentor_id = ? AND is_booked = 0').all(m.id as number),
      reviews: db
        .prepare(
          `SELECT mr.*, u.full_name as student_name
           FROM mentor_reviews mr
           JOIN users u ON u.id = mr.student_id
           WHERE mr.mentor_id = ? ORDER BY mr.id DESC LIMIT 4`
        )
        .all(m.id as number),
    }));
    res.json({ mentors: enriched });
  });

  app.get('/api/alumni', requireAuth, (_req, res) => {
    const alumni = db.prepare('SELECT * FROM alumni_profiles ORDER BY graduation_year DESC').all();
    res.json({ alumni });
  });

  app.post('/api/mentors/request', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const { mentorId, topic, message, preferredSlot } = req.body as {
      mentorId?: number;
      topic?: string;
      message?: string;
      preferredSlot?: string;
    };
    if (!mentorId || !topic?.trim() || !message?.trim() || !preferredSlot?.trim()) {
      res.status(400).json({ error: 'Mentor, topic, preferred slot, and message are required.' });
      return;
    }
    const result = db
      .prepare(
        'INSERT INTO mentor_requests (student_id, mentor_id, topic, message, preferred_slot) VALUES (?, ?, ?, ?, ?)'
      )
      .run(studentId, mentorId, topic.trim(), message.trim(), preferredSlot.trim());

    db.prepare('INSERT INTO notifications (user_id, title, message, category) VALUES (?, ?, ?, ?)').run(
      mentorId,
      'New Mentorship Request',
      `${req.user!.fullName} requested a 1:1 session on "${topic.trim()}".`,
      'mentorship'
    );
    res.status(201).json({ id: Number(result.lastInsertRowid), status: 'pending' });
  });

  app.get('/api/mentorship/sessions', requireAuth, (req: AuthRequest, res) => {
    const userId = req.user!.id;
    const sessions = db
      .prepare(
        `SELECT ms.*, mu.full_name as mentor_name, mp.designation as mentor_designation, mp.organization as mentor_org,
                mp.expertise_json as mentor_expertise, su.full_name as student_name
         FROM mentorship_sessions ms
         JOIN users mu ON mu.id = ms.mentor_id
         LEFT JOIN mentor_profiles mp ON mp.user_id = ms.mentor_id
         LEFT JOIN users su ON su.id = ms.student_id
         WHERE ms.student_id = ? OR ms.mentor_id = ? OR ms.session_type = 'group'
         ORDER BY ms.id DESC`
      )
      .all(userId, userId) as Array<Record<string, unknown>>;

    const enriched = sessions.map((s) => ({
      ...s,
      notesList: db.prepare('SELECT * FROM mentorship_notes WHERE session_id = ? ORDER BY id DESC').all(s.id as number),
    }));
    const requests = db
      .prepare(
        `SELECT mr.*, mu.full_name as mentor_name, su.full_name as student_name
         FROM mentor_requests mr
         JOIN users mu ON mu.id = mr.mentor_id
         JOIN users su ON su.id = mr.student_id
         WHERE mr.student_id = ? OR mr.mentor_id = ?
         ORDER BY mr.id DESC`
      )
      .all(userId, userId);

    res.json({ sessions: enriched, requests });
  });

  app.post('/api/mentorship/sessions/:id/prep', requireAuth, async (req: AuthRequest, res) => {
    try {
      const sessionId = Number(req.params.id);
      const { mode, rawNotes } = req.body as { mode?: 'questions' | 'organize_notes'; rawNotes?: string };
      const session = db
        .prepare(
          `SELECT ms.*, mu.full_name as mentor_name, mp.expertise_json
           FROM mentorship_sessions ms
           JOIN users mu ON mu.id = ms.mentor_id
           LEFT JOIN mentor_profiles mp ON mp.user_id = ms.mentor_id
           WHERE ms.id = ?`
        )
        .get(sessionId) as Record<string, unknown> | undefined;

      if (!session) {
        res.status(404).json({ error: 'Mentorship session not found.' });
        return;
      }

      const prep = await generateMentorSessionPrep({
        mode: mode === 'organize_notes' ? 'organize_notes' : 'questions',
        mentorName: String(session.mentor_name || 'Mentor'),
        mentorExpertise: safeJsonParse<string[]>(session.expertise_json, []),
        studentGoal: String(session.student_goals || session.title || ''),
        rawNotes,
      });

      if (mode === 'questions' && 'questions' in prep) {
        db.prepare('UPDATE mentorship_sessions SET ai_questions_json = ? WHERE id = ?').run(
          JSON.stringify(prep.questions),
          sessionId
        );
      } else if (mode === 'organize_notes' && 'actionItems' in prep) {
        db.prepare(
          'INSERT INTO mentorship_notes (session_id, author_id, raw_notes, ai_summary, action_items_json) VALUES (?, ?, ?, ?, ?)'
        ).run(sessionId, req.user!.id, rawNotes || '', prep.summary, JSON.stringify(prep.actionItems));
      }

      res.json(prep);
    } catch (err) {
      handleApiError(res, err, 'Failed to process mentorship AI helper.');
    }
  });

  app.post('/api/mentorship/reviews', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const { mentorId, sessionId, rating, comment } = req.body as {
      mentorId?: number;
      sessionId?: number;
      rating?: number;
      comment?: string;
    };
    if (!mentorId || !rating || rating < 1 || rating > 5 || !comment?.trim()) {
      res.status(400).json({ error: 'Mentor, rating (1-5), and feedback comment are required.' });
      return;
    }
    db.prepare('INSERT INTO mentor_reviews (session_id, mentor_id, student_id, rating, comment) VALUES (?, ?, ?, ?, ?)').run(
      sessionId || null,
      mentorId,
      studentId,
      rating,
      comment.trim()
    );
    const stats = db
      .prepare('SELECT AVG(rating) as avgR, COUNT(*) as cnt FROM mentor_reviews WHERE mentor_id = ?')
      .get(mentorId) as { avgR: number; cnt: number };
    db.prepare('UPDATE mentor_profiles SET rating_avg = ?, review_count = ? WHERE user_id = ?').run(
      Math.round((stats.avgR || 5) * 10) / 10,
      stats.cnt,
      mentorId
    );
    res.status(201).json({ ok: true });
  });

  // ---------------- MENTOR PORTAL ----------------
  app.get('/api/mentor/dashboard', requireAuth, requireRole('mentor'), (req: AuthRequest, res) => {
    const mentorId = req.user!.id;
    const profile = db.prepare('SELECT * FROM mentor_profiles WHERE user_id = ?').get(mentorId);
    const availability = db.prepare('SELECT * FROM mentor_availability WHERE mentor_id = ? ORDER BY id ASC').all(mentorId);
    const requests = db
      .prepare(
        `SELECT mr.*, u.full_name as student_name, u.email as student_email,
                sp.college_name, sp.department, sp.graduation_year, sp.current_career_goals
         FROM mentor_requests mr
         JOIN users u ON u.id = mr.student_id
         LEFT JOIN student_profiles sp ON sp.user_id = mr.student_id
         WHERE mr.mentor_id = ? ORDER BY mr.id DESC`
      )
      .all(mentorId);
    const sessions = db
      .prepare(
        `SELECT ms.*, u.full_name as student_name
         FROM mentorship_sessions ms
         LEFT JOIN users u ON u.id = ms.student_id
         WHERE ms.mentor_id = ? ORDER BY ms.id DESC`
      )
      .all(mentorId);
    const reviews = db
      .prepare(
        `SELECT mr.*, u.full_name as student_name
         FROM mentor_reviews mr
         JOIN users u ON u.id = mr.student_id
         WHERE mr.mentor_id = ? ORDER BY mr.id DESC`
      )
      .all(mentorId);

    res.json({ profile, availability, requests, sessions, reviews });
  });

  app.put('/api/mentor/profile', requireAuth, requireRole('mentor'), (req: AuthRequest, res) => {
    const mentorId = req.user!.id;
    const b = req.body as Record<string, unknown>;
    db.prepare(
      `UPDATE mentor_profiles
       SET designation = ?, organization = ?, industry = ?, education = ?, years_experience = ?,
           expertise_json = ?, achievements = ?, mentorship_interests_json = ?, bio = ?, privacy_level = ?
       WHERE user_id = ?`
    ).run(
      String(b.designation || ''),
      String(b.organization || ''),
      String(b.industry || ''),
      String(b.education || ''),
      Number(b.yearsExperience) || 0,
      JSON.stringify(Array.isArray(b.expertise) ? b.expertise : []),
      String(b.achievements || ''),
      JSON.stringify(Array.isArray(b.mentorshipInterests) ? b.mentorshipInterests : []),
      String(b.bio || ''),
      String(b.privacyLevel || 'students_only'),
      mentorId
    );
    res.json({ ok: true });
  });

  app.post('/api/mentor/availability', requireAuth, requireRole('mentor'), (req: AuthRequest, res) => {
    const mentorId = req.user!.id;
    const { dayLabel, timeSlot } = req.body as { dayLabel?: string; timeSlot?: string };
    if (!dayLabel?.trim() || !timeSlot?.trim()) {
      res.status(400).json({ error: 'Day and time slot are required.' });
      return;
    }
    const result = db
      .prepare('INSERT INTO mentor_availability (mentor_id, day_label, time_slot) VALUES (?, ?, ?)')
      .run(mentorId, dayLabel.trim(), timeSlot.trim());
    res.status(201).json({ id: Number(result.lastInsertRowid), day_label: dayLabel.trim(), time_slot: timeSlot.trim() });
  });

  app.delete('/api/mentor/availability/:id', requireAuth, requireRole('mentor'), (req: AuthRequest, res) => {
    db.prepare('DELETE FROM mentor_availability WHERE id = ? AND mentor_id = ?').run(Number(req.params.id), req.user!.id);
    res.json({ ok: true });
  });

  app.post('/api/mentor/requests/:id', requireAuth, requireRole('mentor'), (req: AuthRequest, res) => {
    const mentorId = req.user!.id;
    const requestId = Number(req.params.id);
    const { decision, meetingLink } = req.body as { decision?: 'accepted' | 'rejected'; meetingLink?: string };
    const reqRow = db
      .prepare('SELECT * FROM mentor_requests WHERE id = ? AND mentor_id = ?')
      .get(requestId, mentorId) as
      | { id: number; student_id: number; topic: string; preferred_slot: string; message: string }
      | undefined;

    if (!reqRow || (decision !== 'accepted' && decision !== 'rejected')) {
      res.status(400).json({ error: 'Invalid mentorship request or decision.' });
      return;
    }
    db.prepare('UPDATE mentor_requests SET status = ? WHERE id = ?').run(decision, requestId);

    if (decision === 'accepted') {
      db.prepare(
        `INSERT INTO mentorship_sessions (student_id, mentor_id, title, session_type, scheduled_at, status, meeting_link, student_goals)
         VALUES (?, ?, ?, 'one_on_one', ?, 'upcoming', ?, ?)`
      ).run(
        reqRow.student_id,
        mentorId,
        reqRow.topic,
        reqRow.preferred_slot,
        meetingLink?.trim() || 'https://meet.jit.si/careeros-mentorship-room',
        reqRow.message
      );
      db.prepare('INSERT INTO notifications (user_id, title, message, category) VALUES (?, ?, ?, ?)').run(
        reqRow.student_id,
        'Mentorship Request Accepted',
        `${req.user!.fullName} confirmed your session "${reqRow.topic}" for ${reqRow.preferred_slot}.`,
        'mentorship'
      );
    }
    res.json({ ok: true, status: decision });
  });

  app.post('/api/mentor/sessions', requireAuth, requireRole('mentor'), (req: AuthRequest, res) => {
    const mentorId = req.user!.id;
    const { title, scheduledAt, meetingLink, studentGoals } = req.body as {
      title?: string;
      scheduledAt?: string;
      meetingLink?: string;
      studentGoals?: string;
    };
    if (!title?.trim() || !scheduledAt?.trim()) {
      res.status(400).json({ error: 'Title and scheduled time are required.' });
      return;
    }
    const result = db
      .prepare(
        `INSERT INTO mentorship_sessions (student_id, mentor_id, title, session_type, scheduled_at, status, meeting_link, student_goals)
         VALUES (NULL, ?, ?, 'group', ?, 'upcoming', ?, ?)`
      )
      .run(mentorId, title.trim(), scheduledAt.trim(), meetingLink?.trim() || '', studentGoals?.trim() || '');
    res.status(201).json({ id: Number(result.lastInsertRowid) });
  });

  app.patch('/api/mentor/sessions/:id', requireAuth, requireRole('mentor'), (req: AuthRequest, res) => {
    const { status, sharedResources } = req.body as { status?: 'upcoming' | 'completed' | 'cancelled'; sharedResources?: string };
    const id = Number(req.params.id);
    if (status) {
      db.prepare('UPDATE mentorship_sessions SET status = ? WHERE id = ? AND mentor_id = ?').run(status, id, req.user!.id);
    }
    if (typeof sharedResources === 'string') {
      db.prepare('UPDATE mentorship_sessions SET shared_resources = ? WHERE id = ? AND mentor_id = ?').run(
        sharedResources,
        id,
        req.user!.id
      );
    }
    res.json({ ok: true });
  });

  // ---------------- OPPORTUNITIES, COMMUNITY & EVENTS ----------------
  app.get('/api/opportunities', requireAuth, (req: AuthRequest, res) => {
    const userId = req.user!.id;
    const opportunities = db.prepare('SELECT * FROM job_opportunities ORDER BY id DESC').all();
    const applications = db
      .prepare('SELECT * FROM job_applications WHERE student_id = ?')
      .all(userId);
    res.json({ opportunities, applications });
  });

  app.post('/api/applications', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const { opportunityId, status, notes } = req.body as {
      opportunityId?: number;
      status?: string;
      notes?: string;
    };
    const validStatuses = ['interested', 'saved', 'applied', 'interview_scheduled', 'selected', 'rejected'];
    if (!opportunityId || !status || !validStatuses.includes(status)) {
      res.status(400).json({ error: 'Valid opportunityId and application status are required.' });
      return;
    }
    db.prepare(
      `INSERT INTO job_applications (student_id, opportunity_id, status, notes, updated_at)
       VALUES (?, ?, ?, ?, datetime('now'))
       ON CONFLICT(student_id, opportunity_id) DO UPDATE SET
         status = excluded.status,
         notes = COALESCE(excluded.notes, job_applications.notes),
         updated_at = datetime('now')`
    ).run(studentId, opportunityId, status, notes || '');
    const applications = db.prepare('SELECT * FROM job_applications WHERE student_id = ?').all(studentId);
    res.json({ applications });
  });

  app.get('/api/community/posts', requireAuth, (_req, res) => {
    const posts = db
      .prepare(
        `SELECT cp.*, u.full_name as author_name, u.role as author_role
         FROM community_posts cp
         JOIN users u ON u.id = cp.author_id
         ORDER BY cp.id DESC`
      )
      .all() as Array<Record<string, unknown>>;
    const enriched = posts.map((p) => ({
      ...p,
      comments: db
        .prepare(
          `SELECT c.*, u.full_name as author_name, u.role as author_role
           FROM comments c JOIN users u ON u.id = c.author_id
           WHERE c.post_id = ? ORDER BY c.id ASC`
        )
        .all(p.id as number),
    }));
    res.json({ posts: enriched });
  });

  app.post('/api/community/posts', requireAuth, (req: AuthRequest, res) => {
    const { channel, title, body, postType } = req.body as {
      channel?: string;
      title?: string;
      body?: string;
      postType?: string;
    };
    if (!channel?.trim() || !title?.trim() || !body?.trim()) {
      res.status(400).json({ error: 'Channel, title, and content are required.' });
      return;
    }
    const validType = ['discussion', 'collaboration', 'experience', 'announcement'].includes(postType || '')
      ? postType!
      : 'discussion';
    const result = db
      .prepare('INSERT INTO community_posts (author_id, channel, title, body, post_type) VALUES (?, ?, ?, ?, ?)')
      .run(req.user!.id, channel.trim(), title.trim(), body.trim(), validType);
    res.status(201).json({ id: Number(result.lastInsertRowid) });
  });

  app.post('/api/community/posts/:id/comments', requireAuth, (req: AuthRequest, res) => {
    const { body } = req.body as { body?: string };
    if (!body?.trim()) {
      res.status(400).json({ error: 'Comment text is required.' });
      return;
    }
    db.prepare('INSERT INTO comments (post_id, author_id, body) VALUES (?, ?, ?)').run(
      Number(req.params.id),
      req.user!.id,
      body.trim()
    );
    res.status(201).json({ ok: true });
  });

  app.post('/api/community/posts/:id/like', requireAuth, (req, res) => {
    db.prepare('UPDATE community_posts SET likes_count = likes_count + 1 WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  app.get('/api/events', requireAuth, (req: AuthRequest, res) => {
    const userId = req.user!.id;
    const events = db.prepare('SELECT * FROM events ORDER BY id DESC').all();
    const registrations = db
      .prepare('SELECT event_id FROM event_registrations WHERE user_id = ?')
      .all(userId) as Array<{ event_id: number }>;
    res.json({ events, registeredIds: registrations.map((r) => r.event_id) });
  });

  app.post('/api/events/:id/register', requireAuth, (req: AuthRequest, res) => {
    const eventId = Number(req.params.id);
    const userId = req.user!.id;
    db.prepare('INSERT OR IGNORE INTO event_registrations (event_id, user_id) VALUES (?, ?)').run(eventId, userId);
    const evt = db.prepare('SELECT title, scheduled_at FROM events WHERE id = ?').get(eventId) as
      | { title: string; scheduled_at: string }
      | undefined;
    if (evt) {
      db.prepare('INSERT INTO notifications (user_id, title, message, category) VALUES (?, ?, ?, ?)').run(
        userId,
        'Event Registration Confirmed',
        `You are registered for "${evt.title}" (${evt.scheduled_at}).`,
        'events'
      );
    }
    res.json({ ok: true });
  });

  app.post('/api/reports', requireAuth, (req: AuthRequest, res) => {
    const { targetType, targetId, reason } = req.body as {
      targetType?: 'user' | 'mentor' | 'post';
      targetId?: number;
      reason?: string;
    };
    if (!targetType || !targetId || !reason?.trim()) {
      res.status(400).json({ error: 'Target and reason are required.' });
      return;
    }
    db.prepare('INSERT INTO reports (reporter_id, target_type, target_id, reason) VALUES (?, ?, ?, ?)').run(
      req.user!.id,
      targetType,
      targetId,
      reason.trim()
    );
    res.status(201).json({ ok: true });
  });

  // ---------------- DAILY TASKS & NOTIFICATIONS ----------------
  app.get('/api/tasks', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const tasks = db
      .prepare('SELECT * FROM daily_tasks WHERE student_id = ? ORDER BY completed ASC, id DESC')
      .all(req.user!.id);
    res.json({ tasks });
  });

  app.post('/api/tasks', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const { title, category } = req.body as { title?: string; category?: string };
    if (!title?.trim()) {
      res.status(400).json({ error: 'Task title is required.' });
      return;
    }
    const result = db
      .prepare('INSERT INTO daily_tasks (student_id, title, category) VALUES (?, ?, ?)')
      .run(req.user!.id, title.trim(), category?.trim() || 'Career Action');
    const task = db.prepare('SELECT * FROM daily_tasks WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ task });
  });

  app.post('/api/tasks/generate', requireAuth, requireRole('student'), async (req: AuthRequest, res) => {
    try {
      const studentId = req.user!.id;
      const ctx = getStudentFullContext(studentId);
      const goal = String((ctx.profile as Record<string, unknown>)?.current_career_goals || 'Software & Career Readiness');
      const generated = await generatePersonalizedDailyTasks({ profile: ctx, activeGoal: goal });
      const insert = db.prepare('INSERT INTO daily_tasks (student_id, title, category) VALUES (?, ?, ?)');
      for (const t of generated.tasks) {
        insert.run(studentId, t.title, t.category || 'Daily Learning');
      }
      const tasks = db.prepare('SELECT * FROM daily_tasks WHERE student_id = ? ORDER BY completed ASC, id DESC').all(studentId);
      res.json({ tasks });
    } catch (err) {
      handleApiError(res, err, 'Failed to generate daily tasks.');
    }
  });

  app.post('/api/tasks/:id/toggle', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const studentId = req.user!.id;
    const task = db
      .prepare('SELECT id, completed FROM daily_tasks WHERE id = ? AND student_id = ?')
      .get(Number(req.params.id), studentId) as { id: number; completed: number } | undefined;
    if (!task) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    const next = task.completed ? 0 : 1;
    db.prepare('UPDATE daily_tasks SET completed = ? WHERE id = ?').run(next, task.id);
    if (next === 1) {
      db.prepare("UPDATE student_profiles SET streak_days = streak_days + 1, last_active_date = date('now') WHERE user_id = ?").run(
        studentId
      );
    }
    res.json({ id: task.id, completed: Boolean(next) });
  });

  app.get('/api/notifications', requireAuth, (req: AuthRequest, res) => {
    const notifications = db
      .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 20')
      .all(req.user!.id);
    const prefs = db
      .prepare('SELECT * FROM notification_preferences WHERE user_id = ?')
      .get(req.user!.id);
    res.json({ notifications, preferences: prefs });
  });

  app.post('/api/notifications/read-all', requireAuth, (req: AuthRequest, res) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user!.id);
    res.json({ ok: true });
  });

  app.put('/api/notifications/preferences', requireAuth, (req: AuthRequest, res) => {
    const p = req.body as Record<string, boolean>;
    db.prepare(
      `INSERT INTO notification_preferences (user_id, daily_tasks, opportunities, mentorship, events, community)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         daily_tasks = excluded.daily_tasks,
         opportunities = excluded.opportunities,
         mentorship = excluded.mentorship,
         events = excluded.events,
         community = excluded.community`
    ).run(
      req.user!.id,
      p.daily_tasks === false ? 0 : 1,
      p.opportunities === false ? 0 : 1,
      p.mentorship === false ? 0 : 1,
      p.events === false ? 0 : 1,
      p.community === false ? 0 : 1
    );
    res.json({ ok: true });
  });

  // ---------------- AI STUDIO & CAREER COACH ----------------
  app.post('/api/ai/discover', requireAuth, requireRole('student'), async (req: AuthRequest, res) => {
    try {
      const { unsureMode, explorationPrompt } = req.body as { unsureMode?: boolean; explorationPrompt?: string };
      const ctx = getStudentFullContext(req.user!.id);
      const data = await generateCareerDiscovery({
        profile: ctx,
        unsureMode: Boolean(unsureMode),
        explorationPrompt,
      });
      res.json(data);
    } catch (err) {
      handleApiError(res, err, 'Failed to run career discovery.');
    }
  });

  app.post('/api/ai/confusion', requireAuth, requireRole('student'), async (req: AuthRequest, res) => {
    try {
      const { interests, concerns } = req.body as { interests?: string[]; concerns?: string };
      const ctx = getStudentFullContext(req.user!.id);
      const data = await generateCareerConfusionAnalysis({
        interests: Array.isArray(interests) && interests.length ? interests : ['Software Engineering', 'Data Analytics', 'Product Management'],
        concerns: concerns || '',
        profile: ctx,
      });
      res.json(data);
    } catch (err) {
      handleApiError(res, err, 'Failed to analyze career options.');
    }
  });

  app.post('/api/ai/what-if', requireAuth, requireRole('student'), async (req: AuthRequest, res) => {
    try {
      const { scenario } = req.body as { scenario?: string };
      if (!scenario?.trim()) {
        res.status(400).json({ error: 'Please enter a hypothetical scenario.' });
        return;
      }
      const ctx = getStudentFullContext(req.user!.id);
      const goal = String((ctx.profile as Record<string, unknown>)?.current_career_goals || 'Early Career Technology Role');
      const data = await generateWhatIfSimulation({ scenario: scenario.trim(), profile: ctx, currentGoals: goal });
      res.json(data);
    } catch (err) {
      handleApiError(res, err, 'Failed to simulate career scenario.');
    }
  });

  app.post('/api/ai/academic-bridge', requireAuth, requireRole('student'), async (req: AuthRequest, res) => {
    try {
      const { department, subjects, targetRole } = req.body as {
        department?: string;
        subjects?: string[];
        targetRole?: string;
      };
      const data = await generateAcademicBridge({
        department: department || 'Computer Science',
        subjects: Array.isArray(subjects) && subjects.length ? subjects : ['Data Structures', 'Database Management', 'Operating Systems', 'Computer Networks'],
        targetRole,
      });
      res.json(data);
    } catch (err) {
      handleApiError(res, err, 'Failed to map academic subjects.');
    }
  });

  app.post('/api/ai/backup-plan', requireAuth, requireRole('student'), async (req: AuthRequest, res) => {
    try {
      const { originalGoal, reasonForPivot } = req.body as { originalGoal?: string; reasonForPivot?: string };
      const ctx = getStudentFullContext(req.user!.id);
      const data = await generateBackupCareerPlan({
        originalGoal: originalGoal || 'Software Engineering',
        reasonForPivot: reasonForPivot || 'Exploring adjacent lower-competition or higher-fit roles',
        profile: ctx,
      });
      res.json(data);
    } catch (err) {
      handleApiError(res, err, 'Failed to generate backup career plan.');
    }
  });

  app.post('/api/ai/trends', requireAuth, async (req, res) => {
    try {
      const { industry } = req.body as { industry?: string };
      const data = await generateIndustryTrends({ industry: industry?.trim() || 'AI & Software Engineering' });
      res.json(data);
    } catch (err) {
      handleApiError(res, err, 'Failed to analyze industry trends.');
    }
  });

  app.get('/api/ai/chat/history', requireAuth, requireRole('student'), (req: AuthRequest, res) => {
    const messages = db
      .prepare('SELECT id, role, content, created_at FROM ai_chat_messages WHERE student_id = ? ORDER BY id ASC')
      .all(req.user!.id);
    res.json({ messages });
  });

  app.post('/api/ai/chat', requireAuth, requireRole('student'), async (req: AuthRequest, res) => {
    try {
      const studentId = req.user!.id;
      const { message } = req.body as { message?: string };
      if (!message?.trim()) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }
      const history = db
        .prepare('SELECT role, content FROM ai_chat_messages WHERE student_id = ? ORDER BY id ASC')
        .all(studentId) as Array<{ role: 'user' | 'assistant'; content: string }>;

      const ctx = getStudentFullContext(studentId);
      const reply = await runPersonalCareerChat({
        message: message.trim(),
        history,
        studentContext: ctx,
      });

      db.prepare('INSERT INTO ai_chat_messages (student_id, role, content) VALUES (?, ?, ?)').run(
        studentId,
        'user',
        message.trim()
      );
      db.prepare('INSERT INTO ai_chat_messages (student_id, role, content) VALUES (?, ?, ?)').run(
        studentId,
        'assistant',
        reply
      );

      res.json({ reply });
    } catch (err) {
      handleApiError(res, err, 'Failed to reach CareerOS AI assistant.');
    }
  });

  // ---------------- ADMIN PORTAL ----------------
  app.get('/api/admin/overview', requireAuth, requireRole('admin'), (_req, res) => {
    const totalStudents = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'student'").get() as { c: number }).c;
    const totalMentors = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'mentor'").get() as { c: number }).c;
    const pendingMentors = (
      db.prepare("SELECT COUNT(*) as c FROM mentor_profiles WHERE verification_status = 'pending'").get() as { c: number }
    ).c;
    const totalSessions = (db.prepare('SELECT COUNT(*) as c FROM mentorship_sessions').get() as { c: number }).c;
    const totalApplications = (db.prepare('SELECT COUNT(*) as c FROM job_applications').get() as { c: number }).c;
    const openReports = (db.prepare("SELECT COUNT(*) as c FROM reports WHERE status = 'open'").get() as { c: number }).c;

    const users = db
      .prepare(
        `SELECT u.id, u.email, u.full_name, u.role, u.status, u.is_sample_demo, u.created_at,
                mp.verification_status, mp.designation, mp.organization
         FROM users u
         LEFT JOIN mentor_profiles mp ON mp.user_id = u.id
         ORDER BY u.id DESC`
      )
      .all();

    const reports = db
      .prepare(
        `SELECT r.*, u.full_name as reporter_name
         FROM reports r JOIN users u ON u.id = r.reporter_id
         ORDER BY r.id DESC`
      )
      .all();

    const opportunities = db.prepare('SELECT * FROM job_opportunities ORDER BY id DESC').all();
    const events = db.prepare('SELECT * FROM events ORDER BY id DESC').all();
    const posts = db
      .prepare(
        `SELECT cp.*, u.full_name as author_name
         FROM community_posts cp JOIN users u ON u.id = cp.author_id
         ORDER BY cp.id DESC`
      )
      .all();
    const reviews = db
      .prepare(
        `SELECT mr.*, su.full_name as student_name, mu.full_name as mentor_name
         FROM mentor_reviews mr
         JOIN users su ON su.id = mr.student_id
         JOIN users mu ON mu.id = mr.mentor_id
         ORDER BY mr.id DESC`
      )
      .all();

    res.json({
      stats: { totalStudents, totalMentors, pendingMentors, totalSessions, totalApplications, openReports },
      users,
      reports,
      opportunities,
      events,
      posts,
      reviews,
    });
  });

  app.post('/api/admin/mentors/:id/verify', requireAuth, requireRole('admin'), (req, res) => {
    const mentorId = Number(req.params.id);
    const { status } = req.body as { status?: 'verified' | 'rejected' };
    if (status !== 'verified' && status !== 'rejected') {
      res.status(400).json({ error: 'Invalid verification status.' });
      return;
    }
    db.prepare('UPDATE mentor_profiles SET verification_status = ? WHERE user_id = ?').run(status, mentorId);
    db.prepare('INSERT INTO notifications (user_id, title, message, category) VALUES (?, ?, ?, ?)').run(
      mentorId,
      `Mentor Verification ${status === 'verified' ? 'Approved' : 'Updated'}`,
      status === 'verified'
        ? 'Your mentor profile is now verified and highlighted to students.'
        : 'Your mentor verification status was marked rejected by an administrator.',
      'mentorship'
    );
    res.json({ ok: true });
  });

  app.post('/api/admin/users/:id/status', requireAuth, requireRole('admin'), (req: AuthRequest, res) => {
    const userId = Number(req.params.id);
    if (userId === req.user!.id) {
      res.status(400).json({ error: 'Cannot suspend your own administrator account.' });
      return;
    }
    const { status } = req.body as { status?: 'active' | 'suspended' };
    if (status !== 'active' && status !== 'suspended') {
      res.status(400).json({ error: 'Invalid user status.' });
      return;
    }
    db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, userId);
    res.json({ ok: true });
  });

  app.post('/api/admin/opportunities', requireAuth, requireRole('admin'), (req, res) => {
    const b = req.body as Record<string, unknown>;
    if (!b.title || !b.company || !b.type || !b.location || !b.deadline || !b.description) {
      res.status(400).json({ error: 'All core opportunity fields are required.' });
      return;
    }
    const result = db
      .prepare(
        `INSERT INTO job_opportunities (title, company, type, location, stipend_or_salary, deadline, apply_url, description, qualifications, required_skills_json, source_label, is_sample_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .run(
        String(b.title),
        String(b.company),
        String(b.type),
        String(b.location),
        String(b.stipendOrSalary || ''),
        String(b.deadline),
        String(b.applyUrl || ''),
        String(b.description),
        String(b.qualifications || 'Open to eligible students & graduates'),
        JSON.stringify(Array.isArray(b.requiredSkills) ? b.requiredSkills : []),
        'Administrator Verified Posting'
      );
    res.status(201).json({ id: Number(result.lastInsertRowid) });
  });

  app.delete('/api/admin/opportunities/:id', requireAuth, requireRole('admin'), (req, res) => {
    db.prepare('DELETE FROM job_opportunities WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  app.post('/api/admin/events', requireAuth, requireRole('admin'), (req: AuthRequest, res) => {
    const b = req.body as Record<string, unknown>;
    if (!b.title || !b.eventType || !b.speakerName || !b.scheduledAt || !b.description) {
      res.status(400).json({ error: 'Event title, type, speaker, schedule, and description are required.' });
      return;
    }
    const result = db
      .prepare(
        `INSERT INTO events (creator_id, title, event_type, speaker_name, scheduled_at, location_or_link, description, capacity, is_sample_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .run(
        req.user!.id,
        String(b.title),
        String(b.eventType),
        String(b.speakerName),
        String(b.scheduledAt),
        String(b.locationOrLink || 'Campus Career Center / Online'),
        String(b.description),
        Number(b.capacity) || 100
      );
    res.status(201).json({ id: Number(result.lastInsertRowid) });
  });

  app.post('/api/admin/reports/:id', requireAuth, requireRole('admin'), (req, res) => {
    const { status } = req.body as { status?: 'resolved' | 'dismissed' };
    if (status !== 'resolved' && status !== 'dismissed') {
      res.status(400).json({ error: 'Invalid report status.' });
      return;
    }
    db.prepare('UPDATE reports SET status = ? WHERE id = ?').run(status, Number(req.params.id));
    res.json({ ok: true });
  });

  app.delete('/api/admin/posts/:id', requireAuth, requireRole('admin'), (req, res) => {
    db.prepare('DELETE FROM community_posts WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });
}

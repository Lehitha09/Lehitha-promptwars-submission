import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'careeros.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'mentor', 'admin')),
      full_name TEXT NOT NULL,
      avatar_url TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'suspended')),
      is_sample_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS student_profiles (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      qualification TEXT DEFAULT '',
      college_name TEXT DEFAULT '',
      department TEXT DEFAULT '',
      graduation_year INTEGER DEFAULT 2027,
      technical_skills_json TEXT NOT NULL DEFAULT '[]',
      non_technical_skills_json TEXT NOT NULL DEFAULT '[]',
      interests_json TEXT NOT NULL DEFAULT '[]',
      career_aspirations TEXT DEFAULT '',
      preferred_industries_json TEXT NOT NULL DEFAULT '[]',
      certifications_summary_json TEXT NOT NULL DEFAULT '[]',
      academic_projects_json TEXT NOT NULL DEFAULT '[]',
      internship_experience TEXT DEFAULT '',
      current_career_goals TEXT DEFAULT '',
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      streak_days INTEGER NOT NULL DEFAULT 1,
      last_active_date TEXT DEFAULT (date('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS mentor_profiles (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      designation TEXT NOT NULL DEFAULT '',
      organization TEXT NOT NULL DEFAULT '',
      industry TEXT NOT NULL DEFAULT '',
      education TEXT DEFAULT '',
      years_experience INTEGER NOT NULL DEFAULT 0,
      expertise_json TEXT NOT NULL DEFAULT '[]',
      achievements TEXT DEFAULT '',
      mentorship_interests_json TEXT NOT NULL DEFAULT '[]',
      verification_status TEXT NOT NULL DEFAULT 'pending' CHECK(verification_status IN ('pending', 'verified', 'rejected')),
      bio TEXT DEFAULT '',
      rating_avg REAL NOT NULL DEFAULT 0,
      review_count INTEGER NOT NULL DEFAULT 0,
      consent_accepted INTEGER NOT NULL DEFAULT 1,
      privacy_level TEXT NOT NULL DEFAULT 'students_only',
      is_sample_demo INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS mentor_availability (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mentor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      day_label TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      is_booked INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS admin_profiles (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL DEFAULT 'Platform Administrator',
      department TEXT NOT NULL DEFAULT 'Career Operations',
      permissions_json TEXT NOT NULL DEFAULT '["all"]'
    );

    CREATE TABLE IF NOT EXISTS alumni_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      full_name TEXT NOT NULL,
      avatar_url TEXT DEFAULT '',
      college_name TEXT NOT NULL,
      graduation_year INTEGER NOT NULL,
      degree TEXT NOT NULL,
      current_role TEXT NOT NULL,
      organization TEXT NOT NULL,
      industry TEXT NOT NULL,
      career_journey TEXT NOT NULL,
      open_to_mentoring INTEGER NOT NULL DEFAULT 1,
      verified_alumni INTEGER NOT NULL DEFAULT 1,
      is_sample_demo INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL CHECK(category IN ('technical', 'soft')),
      domain TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS student_skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      skill_name TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('technical', 'soft')),
      proficiency INTEGER NOT NULL DEFAULT 50 CHECK(proficiency >= 0 AND proficiency <= 100),
      target_level INTEGER NOT NULL DEFAULT 80 CHECK(target_level >= 0 AND target_level <= 100),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, skill_name)
    );

    CREATE TABLE IF NOT EXISTS career_goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_role TEXT NOT NULL,
      target_industry TEXT DEFAULT '',
      timeline TEXT DEFAULT '6 months',
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'archived', 'achieved')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS career_roadmaps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_role TEXT NOT NULL,
      summary TEXT NOT NULL,
      overview_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS roadmap_milestones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      roadmap_id INTEGER NOT NULL REFERENCES career_roadmaps(id) ON DELETE CASCADE,
      stage TEXT NOT NULL CHECK(stage IN ('Beginner', 'Intermediate', 'Advanced', 'Job-Readiness')),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'skill',
      resource_title TEXT DEFAULT '',
      estimated_hours INTEGER NOT NULL DEFAULT 4,
      completed INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS learning_resources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('technical', 'soft')),
      skill_area TEXT NOT NULL,
      difficulty TEXT NOT NULL CHECK(difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
      format TEXT NOT NULL,
      duration_mins INTEGER NOT NULL DEFAULT 30,
      description TEXT NOT NULL,
      url TEXT DEFAULT '',
      quiz_json TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS learning_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      resource_id INTEGER NOT NULL REFERENCES learning_resources(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'in_progress' CHECK(status IN ('not_started', 'in_progress', 'completed')),
      progress_pct INTEGER NOT NULL DEFAULT 0,
      quiz_score INTEGER,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, resource_id)
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('communication', 'aptitude', 'technical')),
      sub_area TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      questions_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assessment_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      assessment_id INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      answers_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS mentor_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mentor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      topic TEXT NOT NULL,
      message TEXT NOT NULL,
      preferred_slot TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'accepted', 'rejected')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS mentorship_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      mentor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      session_type TEXT NOT NULL DEFAULT 'one_on_one' CHECK(session_type IN ('one_on_one', 'group')),
      scheduled_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'upcoming' CHECK(status IN ('upcoming', 'completed', 'cancelled')),
      meeting_link TEXT DEFAULT '',
      student_goals TEXT DEFAULT '',
      shared_resources TEXT DEFAULT '',
      ai_questions_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS mentorship_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL REFERENCES mentorship_sessions(id) ON DELETE CASCADE,
      author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      raw_notes TEXT NOT NULL,
      ai_summary TEXT DEFAULT '',
      action_items_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS mentor_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER REFERENCES mentorship_sessions(id) ON DELETE SET NULL,
      mentor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS resumes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      template TEXT NOT NULL DEFAULT 'modern' CHECK(template IN ('modern', 'classic', 'technical')),
      content_json TEXT NOT NULL,
      ats_score INTEGER,
      ats_feedback_json TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      problem_statement TEXT DEFAULT '',
      objectives_json TEXT NOT NULL DEFAULT '[]',
      tech_stack_json TEXT NOT NULL DEFAULT '[]',
      features_json TEXT NOT NULL DEFAULT '[]',
      roadmap_json TEXT NOT NULL DEFAULT '[]',
      expected_outcome TEXT DEFAULT '',
      level TEXT NOT NULL DEFAULT 'Beginner' CHECK(level IN ('Beginner', 'Intermediate', 'Advanced')),
      status TEXT NOT NULL DEFAULT 'planned' CHECK(status IN ('planned', 'in_progress', 'completed')),
      portfolio_visible INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS certifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      issuer TEXT NOT NULL,
      issue_date TEXT NOT NULL,
      credential_url TEXT DEFAULT '',
      file_name TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'recorded' CHECK(status IN ('recorded', 'verified')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS job_opportunities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('internship', 'entry_level', 'graduate_trainee', 'remote', 'part_time')),
      location TEXT NOT NULL,
      stipend_or_salary TEXT DEFAULT '',
      deadline TEXT NOT NULL,
      apply_url TEXT DEFAULT '',
      description TEXT NOT NULL,
      qualifications TEXT NOT NULL,
      required_skills_json TEXT NOT NULL DEFAULT '[]',
      source_label TEXT NOT NULL DEFAULT 'Sample Demonstration Listing',
      is_sample_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS job_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      opportunity_id INTEGER NOT NULL REFERENCES job_opportunities(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'saved' CHECK(status IN ('interested', 'saved', 'applied', 'interview_scheduled', 'selected', 'rejected')),
      notes TEXT DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, opportunity_id)
    );

    CREATE TABLE IF NOT EXISTS mock_interviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      interview_type TEXT NOT NULL CHECK(interview_type IN ('technical', 'hr', 'aptitude', 'communication')),
      questions_json TEXT NOT NULL DEFAULT '[]',
      transcript_json TEXT NOT NULL DEFAULT '[]',
      overall_score INTEGER,
      status TEXT NOT NULL DEFAULT 'in_progress' CHECK(status IN ('in_progress', 'completed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS interview_feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      interview_id INTEGER NOT NULL REFERENCES mock_interviews(id) ON DELETE CASCADE,
      question_index INTEGER NOT NULL,
      score INTEGER NOT NULL,
      strengths TEXT NOT NULL,
      weak_areas TEXT NOT NULL,
      improved_structure TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS community_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      channel TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      post_type TEXT NOT NULL DEFAULT 'discussion' CHECK(post_type IN ('discussion', 'collaboration', 'experience', 'announcement')),
      likes_count INTEGER NOT NULL DEFAULT 0,
      is_sample_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
      author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      creator_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      event_type TEXT NOT NULL CHECK(event_type IN ('workshop', 'webinar', 'conference', 'group_mentoring', 'campus')),
      speaker_name TEXT NOT NULL,
      scheduled_at TEXT NOT NULL,
      location_or_link TEXT NOT NULL,
      description TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 100,
      is_sample_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS event_registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(event_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS daily_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      task_date TEXT NOT NULL DEFAULT (date('now')),
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'general',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notification_preferences (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      daily_tasks INTEGER NOT NULL DEFAULT 1,
      opportunities INTEGER NOT NULL DEFAULT 1,
      mentorship INTEGER NOT NULL DEFAULT 1,
      events INTEGER NOT NULL DEFAULT 1,
      community INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      badge_code TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      earned_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, badge_code)
    );

    CREATE TABLE IF NOT EXISTS career_progress_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      period_label TEXT NOT NULL,
      summary_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_type TEXT NOT NULL CHECK(target_type IN ('user', 'mentor', 'post')),
      target_id INTEGER NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'resolved', 'dismissed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedInitialData();
}

function hashDemoPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function seedInitialData() {
  const existingUsers = db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number };
  if (existingUsers.c > 0) return;

  // Seed Core Skills Catalog
  const skillsSeed = [
    ['Python', 'technical', 'Programming & AI'],
    ['TypeScript & React', 'technical', 'Web Development'],
    ['SQL & Database Design', 'technical', 'Database Management'],
    ['Data Analytics & Visualization', 'technical', 'Data Analytics'],
    ['Machine Learning Foundations', 'technical', 'Artificial Intelligence'],
    ['Cloud Infrastructure (GCP/AWS)', 'technical', 'Cloud Computing'],
    ['Application Security & OWASP', 'technical', 'Cybersecurity'],
    ['System Design & APIs', 'technical', 'Software Engineering'],
    ['Executive Communication', 'soft', 'Communication'],
    ['Technical Leadership', 'soft', 'Leadership'],
    ['Cross-Functional Teamwork', 'soft', 'Teamwork'],
    ['Structured Problem Solving', 'soft', 'Critical Thinking'],
    ['Time & Priority Management', 'soft', 'Time Management'],
    ['Professional Etiquette', 'soft', 'Workplace Readiness'],
  ];
  const insertSkill = db.prepare('INSERT OR IGNORE INTO skills (name, category, domain) VALUES (?, ?, ?)');
  for (const [name, category, domain] of skillsSeed) {
    insertSkill.run(name, category, domain);
  }

  // Seed Sample Student (for instant preview demo workspace via /api/auth/demo-login)
  const unguessablePlaceholder = hashDemoPassword(crypto.randomBytes(24).toString('hex'));
  const studentRes = db.prepare(
    `INSERT INTO users (email, password_hash, role, full_name, status, is_sample_demo)
     VALUES (?, ?, 'student', ?, 'active', 1)`
  ).run('ananya.sharma.demo@careeros.edu', unguessablePlaceholder, 'Ananya Sharma (Sample Student)');
  const studentId = Number(studentRes.lastInsertRowid);

  db.prepare(`
    INSERT INTO student_profiles (
      user_id, qualification, college_name, department, graduation_year,
      technical_skills_json, non_technical_skills_json, interests_json,
      career_aspirations, preferred_industries_json, certifications_summary_json,
      academic_projects_json, internship_experience, current_career_goals,
      onboarding_completed, streak_days
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 6)
  `).run(
    studentId,
    'B.Tech Computer Science & Engineering',
    'National Institute of Technology',
    'Computer Science & Engineering',
    2027,
    JSON.stringify(['Python', 'TypeScript & React', 'SQL & Database Design', 'Data Analytics & Visualization']),
    JSON.stringify(['Structured Problem Solving', 'Cross-Functional Teamwork', 'Executive Communication']),
    JSON.stringify(['Applied AI Products', 'Full-Stack Engineering', 'Product Analytics']),
    'Transition from campus software projects into an Applied AI or Full-Stack Product Engineering role.',
    JSON.stringify(['Enterprise SaaS', 'Developer Tools', 'FinTech']),
    JSON.stringify(['Google Cloud Digital Leader (In Progress)', 'Responsive Web Design']),
    JSON.stringify(['Campus Course Scheduler', 'Smart Expense Categorizer']),
    'Summer Campus Innovation Lab Fellow (8 weeks)',
    'Build 2 production-grade portfolio projects and land a Summer 2027 Software Engineering Internship.',
  );

  db.prepare('INSERT INTO notification_preferences (user_id) VALUES (?)').run(studentId);
  const studentSkillSeed = [
    ['Python', 'technical', 74, 90],
    ['TypeScript & React', 'technical', 78, 90],
    ['SQL & Database Design', 'technical', 65, 85],
    ['Machine Learning Foundations', 'technical', 48, 80],
    ['Cloud Infrastructure (GCP/AWS)', 'technical', 42, 75],
    ['Executive Communication', 'soft', 70, 88],
    ['Structured Problem Solving', 'soft', 76, 90],
  ] as const;
  const insertStudentSkill = db.prepare(
    'INSERT INTO student_skills (student_id, skill_name, category, proficiency, target_level) VALUES (?, ?, ?, ?, ?)'
  );
  for (const [skillName, cat, prof, target] of studentSkillSeed) {
    insertStudentSkill.run(studentId, skillName, cat, prof, target);
  }

  db.prepare(
    `INSERT INTO career_goals (student_id, target_role, target_industry, timeline, status)
     VALUES (?, ?, ?, ?, 'active')`
  ).run(studentId, 'Full-Stack AI Product Engineer', 'Enterprise SaaS', '6 months');

  const roadmapRes = db.prepare(
    `INSERT INTO career_roadmaps (student_id, target_role, summary, overview_json)
     VALUES (?, ?, ?, ?)`
  ).run(
    studentId,
    'Full-Stack AI Product Engineer',
    'A structured 4-stage progression bridging core CS fundamentals with production TypeScript, APIs, LLM workflows, and interview readiness.',
    JSON.stringify({ estimatedWeeks: 18, weeklyHours: 10 })
  );
  const roadmapId = Number(roadmapRes.lastInsertRowid);
  const milestonesSeed = [
    ['Beginner', 'Master TypeScript & Modern React Patterns', 'Build type-safe component architectures with hooks and accessible UI primitives.', 'skill', 'TypeScript Handbook & React Docs', 8, 1, 1],
    ['Beginner', 'Relational SQL Schema Design & Indexing', 'Normalize multi-table schemas, write parameterized joins, and inspect query plans.', 'skill', 'PostgreSQL & Relational Modeling Lab', 6, 1, 2],
    ['Intermediate', 'REST APIs, Authentication & Server Validation', 'Implement session security, RBAC middleware, and structured API error handling.', 'project', 'Full-Stack Auth Starter Guide', 10, 0, 3],
    ['Intermediate', 'Applied LLM Tooling & Structured Outputs', 'Design schema-constrained prompts and evaluate latency vs. reliability.', 'certification', 'Gemini API Engineering Path', 8, 0, 4],
    ['Advanced', 'Deploy Full-Stack Capstone with Monitoring', 'Ship an end-to-end AI workflow app with CI checks and latency budgets.', 'project', 'Production Deployment Checklist', 14, 0, 5],
    ['Job-Readiness', 'System Design & Behavioral STAR Mock Loops', 'Complete 4 timed mock interviews covering architecture tradeoffs and impact stories.', 'interview', 'Engineering Interview Playbook', 6, 0, 6],
  ];
  const insertMilestone = db.prepare(
    `INSERT INTO roadmap_milestones (roadmap_id, stage, title, description, category, resource_title, estimated_hours, completed, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const m of milestonesSeed) {
    insertMilestone.run(roadmapId, ...m);
  }

  // Daily tasks for sample student
  const insertTask = db.prepare('INSERT INTO daily_tasks (student_id, title, category, completed) VALUES (?, ?, ?, ?)');
  insertTask.run(studentId, 'Review 2 SQL join optimization patterns', 'Technical Skill', 1);
  insertTask.run(studentId, 'Solve 3 quantitative aptitude ratio problems', 'Aptitude', 0);
  insertTask.run(studentId, 'Refine 2 quantified project bullets in Resume Builder', 'Resume', 0);
  insertTask.run(studentId, 'Draft 3 questions for upcoming mentorship session', 'Mentorship', 0);

  // Seed Sample Mentors (Clearly labeled as Sample Demo Mentors)
  const mentorsSeed = [
    {
      email: 'priya.nair.mentor@careeros.demo',
      name: 'Priya Nair',
      avatar: '/src/assets/images/avatar_mentor_1_1796310000776.jpg',
      designation: 'Principal ML Engineer',
      organization: 'Vertex Analytics (Sample Org)',
      industry: 'Artificial Intelligence & Data',
      education: 'M.S. Computer Science, Carnegie Mellon',
      years: 11,
      expertise: ['Machine Learning', 'Applied AI Systems', 'Python', 'Technical Interviews'],
      achievements: 'Led production recommendation systems serving 18M monthly active users; published 4 applied NLP papers.',
      interests: ['AI Career Transition', 'Capstone Reviews', 'ML System Design'],
      bio: 'Passionate about helping CS and data students bridge university coursework into production ML engineering.',
      rating: 4.9,
      reviews: 28,
      slots: ['Tue 17:00 - 17:45 UTC', 'Thu 16:00 - 16:45 UTC', 'Sat 10:00 - 10:45 UTC'],
      alumniGrad: 2015,
    },
    {
      email: 'marcus.cole.mentor@careeros.demo',
      name: 'Marcus Cole',
      avatar: '/src/assets/images/avatar_mentor_2_1796310003119.jpg',
      designation: 'Director of Product Management',
      organization: 'Northstar Cloud (Sample Org)',
      industry: 'Enterprise SaaS & Product',
      education: 'B.S. Industrial Engineering, Georgia Tech',
      years: 10,
      expertise: ['Product Strategy', 'APM Interviews', 'User Research', 'Roadmapping'],
      achievements: 'Scaled B2B workflow suite from seed to $24M ARR; mentored 35+ university APM candidates.',
      interests: ['Product Management', 'Resume Storytelling', 'Career Clarity'],
      bio: 'Helping analytical students discover whether Product Management, Analytics, or Engineering fits their strengths.',
      rating: 4.8,
      reviews: 19,
      slots: ['Mon 18:00 - 18:45 UTC', 'Wed 17:30 - 18:15 UTC'],
      alumniGrad: 2016,
    },
    {
      email: 'claire.chen.mentor@careeros.demo',
      name: 'Claire Chen',
      avatar: '/src/assets/images/avatar_mentor_3_1796310003023.jpg',
      designation: 'Staff Cloud Security Architect',
      organization: 'Aegis Infrastructure (Sample Org)',
      industry: 'Cloud & Cybersecurity',
      education: 'B.E. Information Security, NUS',
      years: 9,
      expertise: ['Cloud Architecture', 'Cybersecurity', 'Kubernetes', 'Zero-Trust IAM'],
      achievements: 'Architected multi-region SOC2 & ISO-27001 compliant pipelines; speaker at regional security summits.',
      interests: ['Cloud Certifications', 'Security Portfolios', 'Internship Prep'],
      bio: 'Guides students from networking & OS basics into cloud security engineering and DevSecOps internships.',
      rating: 4.9,
      reviews: 22,
      slots: ['Wed 15:00 - 15:45 UTC', 'Fri 16:00 - 16:45 UTC'],
      alumniGrad: 2017,
    },
    {
      email: 'mateo.rivera.mentor@careeros.demo',
      name: 'Mateo Rivera',
      avatar: '/src/assets/images/avatar_mentor_4_1796310002320.jpg',
      designation: 'Engineering Manager',
      organization: 'PulsePay FinTech (Sample Org)',
      industry: 'FinTech & Full-Stack',
      education: 'B.Tech Computer Science, NIT',
      years: 8,
      expertise: ['TypeScript', 'React', 'Distributed Systems', 'Engineering Leadership'],
      achievements: 'Grew checkout reliability team from 4 to 22 engineers; alumnus mentor since 2021.',
      interests: ['Full-Stack Projects', 'Mock Interviews', 'First-Year to First-Job Planning'],
      bio: 'University alumnus dedicated to helping students ship real-world projects that stand out to hiring managers.',
      rating: 4.9,
      reviews: 31,
      slots: ['Tue 19:00 - 19:45 UTC', 'Sat 14:00 - 14:45 UTC'],
      alumniGrad: 2018,
    },
  ];

  const mentorIds: number[] = [];
  for (const m of mentorsSeed) {
    const uRes = db.prepare(
      `INSERT INTO users (email, password_hash, role, full_name, avatar_url, status, is_sample_demo)
       VALUES (?, ?, 'mentor', ?, ?, 'active', 1)`
    ).run(m.email, unguessablePlaceholder, m.name, m.avatar);
    const mId = Number(uRes.lastInsertRowid);
    mentorIds.push(mId);

    db.prepare(`
      INSERT INTO mentor_profiles (
        user_id, designation, organization, industry, education, years_experience,
        expertise_json, achievements, mentorship_interests_json, verification_status,
        bio, rating_avg, review_count, is_sample_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified', ?, ?, ?, 1)
    `).run(
      mId, m.designation, m.organization, m.industry, m.education, m.years,
      JSON.stringify(m.expertise), m.achievements, JSON.stringify(m.interests),
      m.bio, m.rating, m.reviews
    );

    const insertSlot = db.prepare('INSERT INTO mentor_availability (mentor_id, day_label, time_slot) VALUES (?, ?, ?)');
    for (const s of m.slots) {
      const [day] = s.split(' ');
      insertSlot.run(mId, day, s);
    }

    db.prepare(`
      INSERT INTO alumni_profiles (
        user_id, full_name, avatar_url, college_name, graduation_year, degree,
        current_role, organization, industry, career_journey, open_to_mentoring, verified_alumni, is_sample_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 1)
    `).run(
      mId, m.name, m.avatar, 'National Institute of Technology', m.alumniGrad, m.education,
      m.designation, m.organization, m.industry,
      `Started with campus hackathons and open-source contributions before joining ${m.organization} and advancing to ${m.designation}.`
    );
  }

  // Seed Sample Mentorship Sessions & Reviews
  const sessRes = db.prepare(
    `INSERT INTO mentorship_sessions (student_id, mentor_id, title, session_type, scheduled_at, status, meeting_link, student_goals)
     VALUES (?, ?, ?, 'one_on_one', ?, 'upcoming', ?, ?)`
  ).run(
    studentId, mentorIds[3], 'Full-Stack Portfolio Architecture Review',
    '2026-12-10 19:00 UTC', 'https://meet.jit.si/careeros-sample-room',
    'Review backend API design and get feedback on internship readiness.'
  );
  db.prepare(
    `INSERT INTO mentorship_sessions (student_id, mentor_id, title, session_type, scheduled_at, status, meeting_link, student_goals)
     VALUES (NULL, ?, ?, 'group', ?, 'upcoming', ?, ?)`
  ).run(
    mentorIds[0], 'Breaking Into Applied AI: What Hiring Panels Actually Test',
    '2026-12-14 17:00 UTC', 'https://meet.jit.si/careeros-ai-workshop',
    'Group Q&A for final-year and pre-final-year students.'
  );
  db.prepare(
    `INSERT INTO mentor_reviews (session_id, mentor_id, student_id, rating, comment)
     VALUES (?, ?, ?, 5, ?)`
  ).run(Number(sessRes.lastInsertRowid), mentorIds[3], studentId, 'Actionable code structure feedback and clear milestones for the next 3 weeks.');

  // Seed Learning Resources (Technical + Soft Skills with interactive quizzes)
  const resourcesSeed = [
    {
      title: 'TypeScript Strict Patterns for Scalable React Apps',
      category: 'technical',
      skill_area: 'Web Development',
      difficulty: 'Intermediate',
      format: 'Interactive Module',
      duration: 35,
      description: 'Master discriminated unions, typed API contracts, and predictable state updates in React 19.',
      quiz: [
        { q: 'Which TypeScript utility creates a type with all properties optional?', options: ['Required<T>', 'Partial<T>', 'Pick<T, K>', 'Readonly<T>'], answer: 1, explanation: 'Partial<T> marks every property on T as optional.' },
        { q: 'Why prefer discriminated unions over boolean flags for async UI state?', options: ['Smaller bundle size', 'Prevents impossible state combinations at compile time', 'Faster CSS rendering', 'Removes need for fetch'], answer: 1, explanation: 'Discriminated unions enforce mutually exclusive state transitions via the compiler.' },
      ],
    },
    {
      title: 'SQL Query Optimization & Relational Indexing',
      category: 'technical',
      skill_area: 'Database Management',
      difficulty: 'Intermediate',
      format: 'Guided Lab',
      duration: 40,
      description: 'Design normalized schemas with foreign keys, composite indexes, and injection-safe parameterized queries.',
      quiz: [
        { q: 'What is the primary security reason to use parameterized queries?', options: ['Faster network packets', 'Separates SQL syntax from untrusted user input to prevent SQL injection', 'Reduces disk usage', 'Enables JSON export'], answer: 1, explanation: 'Prepared statements bind parameters safely so input cannot alter query logic.' },
        { q: 'Which constraint guarantees every child row references a valid parent row?', options: ['UNIQUE', 'CHECK', 'FOREIGN KEY', 'DEFAULT'], answer: 2, explanation: 'FOREIGN KEY enforces referential integrity between tables.' },
      ],
    },
    {
      title: 'Applied Machine Learning & Evaluation Metrics',
      category: 'technical',
      skill_area: 'Artificial Intelligence',
      difficulty: 'Beginner',
      format: 'Concept & Quiz',
      duration: 30,
      description: 'Understand precision, recall, F1 score, data leakage, and baseline modeling workflows.',
      quiz: [
        { q: 'When classes are heavily imbalanced (e.g., 1% fraud), which metric is more informative than accuracy?', options: ['Precision & Recall / PR-AUC', 'Mean Squared Error', 'R-squared', 'Token count'], answer: 0, explanation: 'Accuracy can look artificially high on imbalanced datasets; Precision/Recall measures minority class quality.' },
      ],
    },
    {
      title: 'Cloud IAM, Secrets & Zero-Trust Fundamentals',
      category: 'technical',
      skill_area: 'Cybersecurity',
      difficulty: 'Beginner',
      format: 'Security Briefing',
      duration: 25,
      description: 'Learn least-privilege IAM roles, server-side secret management, and OWASP Top 10 mitigations.',
      quiz: [
        { q: 'Where should third-party API secrets be stored in a full-stack web app?', options: ['Client-side localStorage', 'Hardcoded in React components', 'Server-side environment variables', 'URL query parameters'], answer: 2, explanation: 'Private API keys must remain exclusively on the server in environment variables.' },
      ],
    },
    {
      title: 'Cloud Architecture & Container Basics',
      category: 'technical',
      skill_area: 'Cloud Computing',
      difficulty: 'Intermediate',
      format: 'Architecture Guide',
      duration: 35,
      description: 'Understand stateless services, managed databases, health checks, and horizontal scaling.',
      quiz: [
        { q: 'Why should containerized web services avoid storing user session state only in local process memory for multi-instance scale?', options: ['Memory is too slow', 'Requests routed to different instances would miss the session unless shared/externalized', 'Browsers block it', 'JSON cannot be stored'], answer: 1, explanation: 'Externalizing state to a database or shared store ensures any instance can serve requests.' },
      ],
    },
    {
      title: 'STAR Storytelling & Executive Communication',
      category: 'soft',
      skill_area: 'Communication',
      difficulty: 'Beginner',
      format: 'Workshop Drill',
      duration: 20,
      description: 'Structure project and internship stories around Situation, Task, Action, and measurable Result.',
      quiz: [
        { q: 'In the STAR framework, which part should take ~50% of your spoken answer?', options: ['Situation', 'Task', 'Action (what YOU specifically did)', 'Background company history'], answer: 2, explanation: 'Interviewers evaluate your personal decisions, tradeoffs, and execution in the Action phase.' },
      ],
    },
    {
      title: 'Cross-Functional Teamwork & Constructive Code Reviews',
      category: 'soft',
      skill_area: 'Leadership',
      difficulty: 'Intermediate',
      format: 'Scenario Practice',
      duration: 25,
      description: 'Lead technical disagreements calmly, write clear PR feedback, and align stakeholders on scope.',
      quiz: [
        { q: 'What makes a code review comment constructive rather than blocking?', options: ['Pointing out style preferences without context', 'Explaining the risk/tradeoff clearly and proposing a concrete alternative', 'Rewriting the PR silently', 'Approving without reading'], answer: 1, explanation: 'Specific risk explanations and actionable suggestions build team velocity and trust.' },
      ],
    },
  ];
  const insertResource = db.prepare(
    `INSERT INTO learning_resources (title, category, skill_area, difficulty, format, duration_mins, description, quiz_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const r of resourcesSeed) {
    insertResource.run(r.title, r.category, r.skill_area, r.difficulty, r.format, r.duration, r.description, JSON.stringify(r.quiz));
  }

  // Seed Communication & Aptitude Assessments
  const assessmentsSeed = [
    {
      title: 'Quantitative & Logical Reasoning Drill 01',
      type: 'aptitude',
      sub_area: 'Quantitative & Logical',
      difficulty: 'Standard Placement Level',
      questions: [
        { id: 1, prompt: 'A data pipeline processes 240 records in 4 minutes. After an optimization, throughput increases by 25%. How many records does it process in 10 minutes?', options: ['600', '720', '750', '800'], answer: 2, explanation: 'Original rate = 60/min. +25% = 75/min. Over 10 min = 750 records.' },
        { id: 2, prompt: 'If all Engineers are Problem-Solvers and some Problem-Solvers are Mentors, which statement MUST be true?', options: ['All Engineers are Mentors', 'Some Mentors are Engineers', 'No conclusions guarantee an Engineer is a Mentor', 'All Mentors are Engineers'], answer: 2, explanation: 'The overlap between Mentors and Problem-Solvers might lie outside the Engineers subset.' },
        { id: 3, prompt: 'Find the next number in the sequence: 3, 7, 15, 31, 63, ?', options: ['95', '125', '127', '128'], answer: 2, explanation: 'Each step follows 2n + 1: 63 * 2 + 1 = 127.' },
      ],
    },
    {
      title: 'Professional Communication & Grammar Mastery',
      type: 'communication',
      sub_area: 'Business Writing & Vocabulary',
      difficulty: 'Intermediate',
      questions: [
        { id: 1, prompt: 'Choose the clearest, most professional email update to a mentor when you need to reschedule:', options: ['Hey, gotta move our call later.', 'Could we reschedule Thursday’s session to Friday at 4 PM UTC due to an exam conflict? Apologies for the short notice.', 'I am unable to attend and will message sometime next week.', 'Please change the calendar invite asap.'], answer: 1, explanation: 'Proposes a specific alternative slot, explains concisely, and maintains respectful tone.' },
        { id: 2, prompt: 'Identify the grammatically correct sentence:', options: ['Neither the backend logs nor the API response were clear.', 'Neither the backend logs nor the API response was clear.', 'Each of the interns have submitted their report.', 'The team are presenting their findings tomorrow.'], answer: 1, explanation: 'With "neither...nor", the verb agrees with the closer subject ("API response" -> singular "was").' },
        { id: 3, prompt: 'Which word best replaces "made the system way faster" on a resume?', options: ['Did speedups', 'Accelerated query latency by 42%', 'Boosted stuff quickly', 'Worked on performance'], answer: 1, explanation: 'Strong action verb paired with concrete, quantified metric.' },
      ],
    },
  ];
  const insertAssessment = db.prepare(
    `INSERT INTO assessments (title, type, sub_area, difficulty, questions_json)
     VALUES (?, ?, ?, ?, ?)`
  );
  for (const a of assessmentsSeed) {
    insertAssessment.run(a.title, a.type, a.sub_area, a.difficulty, JSON.stringify(a.questions));
  }

  // Seed Sample Opportunities (Explicitly labeled as Sample Demo Listings + external verified links)
  const jobsSeed = [
    {
      title: 'Software Engineering Intern (Full-Stack)',
      company: 'PulsePay FinTech (Sample Listing)',
      type: 'internship',
      location: 'Remote / Hybrid',
      stipend: '$2,400 / month (Sample)',
      deadline: '2026-12-28',
      apply_url: 'https://www.linkedin.com/jobs/',
      description: 'Sample demonstration internship listing: Collaborate with product engineers on TypeScript microservices and accessible React dashboards.',
      qualifications: 'Pursuing B.Tech/B.S. in CS or related field (2027/2028 grads).',
      skills: ['TypeScript & React', 'SQL & Database Design', 'Git'],
    },
    {
      title: 'Applied AI & Data Science Trainee',
      company: 'Vertex Analytics (Sample Listing)',
      type: 'graduate_trainee',
      location: 'Bengaluru / Hybrid',
      stipend: 'Competitive Entry Package (Sample)',
      deadline: '2027-01-12',
      apply_url: 'https://www.linkedin.com/jobs/',
      description: 'Sample demonstration trainee program: Build evaluation benchmarks, Python ETL pipelines, and RAG prototypes with senior mentors.',
      qualifications: '2026/2027 graduates with Python and SQL project portfolio.',
      skills: ['Python', 'Machine Learning Foundations', 'Data Analytics & Visualization'],
    },
    {
      title: 'Junior Cloud & Security Analyst',
      company: 'Aegis Infrastructure (Sample Listing)',
      type: 'entry_level',
      location: 'Remote',
      stipend: '$78,000 / year (Sample)',
      deadline: '2027-01-20',
      apply_url: 'https://www.linkedin.com/jobs/',
      description: 'Sample demonstration role: Monitor IAM policies, automate security scanning in CI/CD, and support cloud compliance audits.',
      qualifications: 'B.S./B.E. in CS or Information Security; cloud fundamentals.',
      skills: ['Cloud Infrastructure (GCP/AWS)', 'Application Security & OWASP', 'Linux'],
    },
    {
      title: 'Part-Time Product Analytics Fellow',
      company: 'Northstar Cloud (Sample Listing)',
      type: 'part_time',
      location: 'Remote (15 hrs/wk)',
      stipend: '$28 / hour (Sample)',
      deadline: '2026-12-22',
      apply_url: 'https://www.linkedin.com/jobs/',
      description: 'Sample demonstration fellowship: Instrument onboarding funnels, write SQL cohort queries, and present weekly product insights.',
      qualifications: 'Open to pre-final and final-year undergraduates.',
      skills: ['SQL & Database Design', 'Data Analytics & Visualization', 'Executive Communication'],
    },
  ];
  const insertJob = db.prepare(
    `INSERT INTO job_opportunities (title, company, type, location, stipend_or_salary, deadline, apply_url, description, qualifications, required_skills_json, source_label, is_sample_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Sample Demonstration Listing', 1)`
  );
  for (const j of jobsSeed) {
    insertJob.run(j.title, j.company, j.type, j.location, j.stipend, j.deadline, j.apply_url, j.description, j.qualifications, JSON.stringify(j.skills));
  }

  db.prepare(
    `INSERT INTO job_applications (student_id, opportunity_id, status, notes)
     VALUES (?, 1, 'saved', 'Preparing tailored TypeScript project bullets before applying.')`
  ).run(studentId);

  // Seed Sample Community Posts
  const insertPost = db.prepare(
    `INSERT INTO community_posts (author_id, channel, title, body, post_type, likes_count, is_sample_demo)
     VALUES (?, ?, ?, ?, ?, ?, 1)`
  );
  insertPost.run(
    studentId,
    'Full-Stack & AI Builders',
    'Looking for 2 teammates to build an open-source campus accessibility map',
    'I am building a React + PostgreSQL campus navigation tool with audio cues for students with visual impairments. Looking for a UI designer and backend contributor!',
    'collaboration',
    14
  );
  insertPost.run(
    mentorIds[3],
    'Interview Prep & Internships',
    'How I evaluate student GitHub portfolios in under 3 minutes',
    'Clear README architecture diagrams, working live demos, and explicit tradeoffs in your code matter far more than cloning 10 tutorials. Feel free to drop your project links below for feedback.',
    'experience',
    29
  );

  // Seed Sample Events
  const insertEvent = db.prepare(
    `INSERT INTO events (creator_id, title, event_type, speaker_name, scheduled_at, location_or_link, description, capacity, is_sample_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
  );
  insertEvent.run(
    mentorIds[0],
    'Applied AI Engineering Career Clinic & Live Portfolio Audit',
    'workshop',
    'Priya Nair (Principal ML Engineer)',
    '2026-12-16 17:30 UTC',
    'Online Webinar Room',
    'Interactive breakdown of real ML internship requirements, capstone project framing, and live Q&A.',
    120
  );
  insertEvent.run(
    mentorIds[1],
    'From Engineering Major to Product Management: Career Pathways',
    'webinar',
    'Marcus Cole (Director of PM)',
    '2026-12-19 18:00 UTC',
    'CareerOS Virtual Auditorium',
    'Explore how technical students transition into APM programs and product analytics roles.',
    150
  );

  // Seed Sample Resume & Project for Sample Student
  db.prepare(
    `INSERT INTO resumes (student_id, title, template, content_json, ats_score)
     VALUES (?, ?, 'modern', ?, 81)`
  ).run(
    studentId,
    'Software Engineering Intern Resume',
    JSON.stringify({
      fullName: 'Ananya Sharma',
      email: 'ananya.sharma.demo@careeros.edu',
      phone: '+1 (555) 234-8910',
      location: 'Campus / Remote',
      linkedin: 'linkedin.com/in/ananya-sharma-demo',
      summary: 'Computer Science undergraduate (Class of 2027) experienced in TypeScript, React, Python, and relational SQL databases through campus engineering labs.',
      education: [
        { school: 'National Institute of Technology', degree: 'B.Tech in Computer Science & Engineering', dates: '2023 – 2027', details: 'Relevant Coursework: Data Structures, DBMS, Operating Systems, Computer Networks' }
      ],
      experience: [
        { role: 'Summer Campus Innovation Lab Fellow', org: 'NIT Innovation Hub', dates: 'May 2026 – Jul 2026', bullets: ['Built a full-stack course scheduling conflict resolver in TypeScript and SQL used by 140+ peers during pilot testing.', 'Reduced timetable lookup latency by 38% via indexed relational queries.'] }
      ],
      projects: [
        { name: 'Smart Expense Categorizer', tech: 'Python, SQLite, React', bullets: ['Implemented rule-based + keyword transaction classification achieving 89% accuracy on personal test datasets.'] }
      ],
      skills: ['Python', 'TypeScript', 'React', 'SQL', 'Git', 'REST APIs', 'Problem Solving'],
      certifications: ['Responsive Web Design']
    })
  );

  db.prepare(
    `INSERT INTO projects (student_id, title, description, problem_statement, objectives_json, tech_stack_json, features_json, roadmap_json, expected_outcome, level, status, portfolio_visible)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Intermediate', 'in_progress', 1)`
  ).run(
    studentId,
    'Campus Course Conflict & Prerequisite Planner',
    'Interactive degree planner that validates course prerequisites and flags timetable clashes.',
    'Students spend hours manually cross-checking prerequisite PDFs and lab timings.',
    JSON.stringify(['Model prerequisite graphs cleanly', 'Prevent overlapping lab selections', 'Export semester schedule']),
    JSON.stringify(['TypeScript', 'React', 'Node.js', 'SQLite']),
    JSON.stringify(['DAG Prerequisite Validator', 'Conflict Highlighting', 'Semester Export']),
    JSON.stringify(['Schema design', 'Graph validation engine', 'UI timetable grid', 'Testing & deployment']),
    'Demonstrates graph algorithms + relational modeling in a practical campus tool.',
  );

  // Seed Notifications for Sample Student
  const insertNotif = db.prepare('INSERT INTO notifications (user_id, title, message, category) VALUES (?, ?, ?, ?)');
  insertNotif.run(studentId, 'Upcoming Mentorship Session', 'Your 1:1 session with Mateo Rivera is scheduled for Dec 10 at 19:00 UTC.', 'mentorship');
  insertNotif.run(studentId, 'Daily Streak Active (6 days)', 'Complete 3 more tasks today to earn your 7-day Focus Consistency badge.', 'daily_tasks');
  insertNotif.run(studentId, 'Opportunity Deadline Approaching', 'Part-Time Product Analytics Fellow (Sample) closes on Dec 22.', 'opportunities');
}

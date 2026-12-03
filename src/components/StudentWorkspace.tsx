import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Compass,
  Map,
  BarChart3,
  FileText,
  FolderGit2,
  Users,
  Briefcase,
  MessageCircle,
  Settings,
  Bell,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { apiFetch, type ApiUser } from '../lib/api';
import OverviewTab, { type StudentSection } from './student/OverviewTab';
import CareerStudioTab from './student/CareerStudioTab';
import RoadmapBridgeTab from './student/RoadmapBridgeTab';
import SkillsHubTab from './student/SkillsHubTab';
import ResumeInterviewTab from './student/ResumeInterviewTab';
import ProjectsCertsTab from './student/ProjectsCertsTab';
import MentorshipTab from './student/MentorshipTab';
import OpportunitiesCommunityTab from './student/OpportunitiesCommunityTab';
import ReportsCoachTab from './student/ReportsCoachTab';
import ProfileSettingsTab from './student/ProfileSettingsTab';

interface StudentWorkspaceProps {
  user: ApiUser;
  onLogout: () => void;
  onUserUpdated: (name: string) => void;
}

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  category: string;
  is_read: number;
  created_at: string;
}

const NAV_ITEMS: Array<{ id: StudentSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'career-studio', label: 'AI Career Studio', icon: Compass },
  { id: 'roadmap', label: 'Roadmap & Bridge', icon: Map },
  { id: 'skills-hub', label: 'Skill Hub & Trends', icon: BarChart3 },
  { id: 'resume-interview', label: 'Resume & Interviews', icon: FileText },
  { id: 'projects-certs', label: 'Projects & Certs', icon: FolderGit2 },
  { id: 'mentorship', label: 'CareerOS Connect', icon: Users },
  { id: 'opportunities', label: 'Jobs & Community', icon: Briefcase },
  { id: 'reports-coach', label: 'AI Coach & Reports', icon: MessageCircle },
  { id: 'profile', label: 'Profile & Settings', icon: Settings },
];

export default function StudentWorkspace({ user, onLogout, onUserUpdated }: StudentWorkspaceProps) {
  const [section, setSection] = useState<StudentSection>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const loadNotifications = async () => {
    try {
      const res = await apiFetch<{ notifications: NotificationItem[] }>('/api/notifications');
      setNotifications(res.notifications);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [section]);

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
    await loadNotifications();
  };

  const unreadCount = notifications.filter((n) => n.is_read === 0).length;
  const currentLabel = NAV_ITEMS.find((i) => i.id === section)?.label || 'Overview';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-950 text-slate-200 border-r border-slate-800">
        <div className="h-16 px-6 flex items-center border-b border-slate-800">
          <span className="font-display text-lg font-bold text-white tracking-tight">CareerOS AI</span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  active ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-white truncate">{user.fullName}</p>
            <p className="text-slate-400 truncate">{user.isSampleDemo ? 'Sample Student Preview' : 'Student Account'}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-slate-950 text-white flex flex-col h-full">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
              <span className="font-display text-base font-bold">CareerOS AI</span>
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold rounded-lg ${
                      section === item.id ? 'bg-indigo-600 text-white' : 'text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-800">
              <button
                type="button"
                onClick={onLogout}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-200 bg-slate-900 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>
          </div>
          <div className="flex-1 bg-slate-950/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs sm:text-sm font-medium text-slate-500 truncate">
              <span>Student Workspace</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-slate-950">{currentLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 relative shrink-0">
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              aria-label="Notifications"
              className="relative p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-mono flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 bg-white border border-slate-200 rounded-xl shadow-xl p-4 z-50 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-bold text-slate-950">Notifications</span>
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">No notifications.</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-2.5 rounded-lg border text-xs ${
                          n.is_read ? 'border-slate-100 bg-white' : 'border-indigo-100 bg-indigo-50/50'
                        }`}
                      >
                        <p className="font-semibold text-slate-900">{n.title}</p>
                        <p className="text-slate-600 mt-0.5">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {section === 'overview' && <OverviewTab userName={user.fullName} onNavigate={setSection} />}
          {section === 'career-studio' && <CareerStudioTab />}
          {section === 'roadmap' && <RoadmapBridgeTab />}
          {section === 'skills-hub' && <SkillsHubTab />}
          {section === 'resume-interview' && <ResumeInterviewTab />}
          {section === 'projects-certs' && <ProjectsCertsTab />}
          {section === 'mentorship' && <MentorshipTab />}
          {section === 'opportunities' && <OpportunitiesCommunityTab />}
          {section === 'reports-coach' && <ReportsCoachTab />}
          {section === 'profile' && <ProfileSettingsTab onNameUpdated={onUserUpdated} />}
        </main>
      </div>
    </div>
  );
}

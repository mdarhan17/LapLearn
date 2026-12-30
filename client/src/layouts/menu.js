import { Award, Bell, BookOpen, Briefcase, CalendarDays, ClipboardCheck, FileBarChart, FileText, Home, Inbox, IndianRupee, Megaphone, MessageCircle, Settings, SlidersHorizontal, Target, Timer, Trophy, UserCheck, Users, Video } from 'lucide-react';

// Sidebar links for each role: [address, text, icon]
const item = {
  home: ['/app', 'Dashboard', Home],
  courses: ['/app/courses', 'Courses', BookOpen],
  sessions: ['/app/sessions', 'Live classes', Video],
  assignments: ['/app/assignments', 'Assignments', FileText],
  chat: ['/app/chat', 'Messages', MessageCircle],
  calendar: ['/app/calendar', 'Calendar', CalendarDays],
  news: ['/app/announcements', 'Announcements', Megaphone],
  internships: ['/app/internships', 'Internships', Briefcase],
  applications: ['/app/applications', 'Applications', ClipboardCheck],
  certificates: ['/app/certificates', 'Certificates', Award],
  payments: ['/app/payments', 'Payments', IndianRupee],
  league: ['/app/league', 'League table', Trophy],
};

export const MENUS = {
  student: [
    ['Learn', [item.home, ['/app/courses', 'My courses', BookOpen], item.sessions, item.assignments, ['/app/results', 'Results', Target], item.chat]],
    ['Career', [['/app/applications', 'My internships', Briefcase], item.certificates, item.payments]],
    ['Plan and play', [item.calendar, item.news, ['/app/focus', 'Focus timer', Timer], item.league]],
  ],
  trainer: [
    ['Teach', [item.home, ['/app/courses', 'My courses', BookOpen], item.sessions, item.assignments, item.chat]],
    ['Interns', [item.internships, item.applications]],
    ['More', [item.calendar, item.news, item.certificates, item.league]],
  ],
  admin: [
    ['Manage', [item.home, ['/app/enrollments', 'Enrollments', UserCheck], ['/app/users', 'Users', Users], item.courses, item.payments, item.certificates]],
    ['Internships', [item.internships, item.applications]],
    ['Activity', [item.sessions, item.assignments, item.calendar, item.news, item.league]],
    ['Office', [['/app/reports', 'Reports', FileBarChart], ['/app/contact-messages', 'Contact messages', Inbox], ['/app/site-settings', 'Site settings', SlidersHorizontal]]],
  ],
};
export const COMMON = [['/app/notifications', 'Notifications', Bell], ['/app/settings', 'Profile and settings', Settings]];

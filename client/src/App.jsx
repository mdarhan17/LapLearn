// All pages of the website and the app
import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Backdrop from './components/Backdrop.jsx';
import { ErrorBox, Loading } from './components/ui.jsx';
import { useAuth } from './context/AuthContext.jsx';
import AppLayout from './layouts/AppLayout.jsx';
import PublicLayout from './layouts/PublicLayout.jsx';
import About from './pages/public/About.jsx';
import Contact from './pages/public/Contact.jsx';
import CourseDetails from './pages/public/CourseDetails.jsx';
import Courses from './pages/public/Courses.jsx';
import Home from './pages/public/Home.jsx';
import InternshipDetails from './pages/public/InternshipDetails.jsx';
import Internships from './pages/public/Internships.jsx';
import { Login, Register } from './pages/public/Login.jsx';
import NotFound from './pages/public/NotFound.jsx';
import Trainers from './pages/public/Trainers.jsx';
import Verify from './pages/public/Verify.jsx';

// The app pages are loaded only when they are opened, so the website starts fast.
const page = (load) => lazy(load);
const Dashboard = page(() => import('./pages/app/Dashboard.jsx'));
const MyCourses = page(() => import('./pages/app/MyCourses.jsx'));
const CourseRoom = page(() => import('./pages/course/CourseRoom.jsx'));
const LessonPage = page(() => import('./pages/course/LessonPage.jsx'));
const QuizPage = page(() => import('./pages/course/QuizPage.jsx'));
const QuizResult = page(() => import('./pages/course/QuizResult.jsx'));
const Sessions = page(() => import('./pages/app/Sessions.jsx'));
const Assignments = page(() => import('./pages/app/Assignments.jsx'));
const Chat = page(() => import('./pages/app/Chat.jsx'));
const Calendar = page(() => import('./pages/app/Calendar.jsx'));
const Announcements = page(() => import('./pages/app/Announcements.jsx'));
const ManageInternships = page(() => import('./pages/app/ManageInternships.jsx'));
const Applications = page(() => import('./pages/app/Applications.jsx'));
const ApplicationRoom = page(() => import('./pages/app/ApplicationRoom.jsx'));
const Certificates = page(() => import('./pages/app/Certificates.jsx'));
const Payments = page(() => import('./pages/app/Payments.jsx'));
const Results = page(() => import('./pages/app/Results.jsx'));
const League = page(() => import('./pages/app/League.jsx'));
const Focus = page(() => import('./pages/app/Focus.jsx'));
const Notifications = page(() => import('./pages/app/Notifications.jsx'));
const Settings = page(() => import('./pages/app/Settings.jsx'));
const Users = page(() => import('./pages/app/Users.jsx'));
const Enrollments = page(() => import('./pages/app/Enrollments.jsx'));
const Reports = page(() => import('./pages/app/Reports.jsx'));
const ContactMessages = page(() => import('./pages/app/ContactMessages.jsx'));
const SiteSettings = page(() => import('./pages/app/SiteSettings.jsx'));

// Pages for logged-in users. The API checks every permission again.
function Private({ roles }) {
  const { user, ready, error, refresh } = useAuth();
  const { pathname, search } = useLocation();
  if (!ready) return <Loading text="Checking your login..." />;
  if (!user && error) return <div className="mx-auto max-w-lg p-6"><ErrorBox message={error} onRetry={refresh} /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: pathname + search }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/app" replace />;
  return <Outlet />;
}

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <Backdrop />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/courses/:id" element={<CourseDetails />} />
            <Route path="/internships" element={<Internships />} />
            <Route path="/internships/:id" element={<InternshipDetails />} />
            <Route path="/trainers" element={<Trainers />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/verify/:code?" element={<Verify />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route path="/app" element={<Private />}>
            <Route element={<AppLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="courses" element={<MyCourses />} />
              <Route path="courses/:id/lessons/:lessonId" element={<LessonPage />} />
              <Route path="courses/:id/:tab?" element={<CourseRoom />} />
              <Route path="attempts/:attemptId" element={<QuizResult />} />
              <Route path="sessions" element={<Sessions />} />
              <Route path="assignments" element={<Assignments />} />
              <Route path="calendar" element={<Calendar />} />
              <Route path="announcements" element={<Announcements />} />
              <Route path="applications" element={<Applications />} />
              <Route path="applications/:id" element={<ApplicationRoom />} />
              <Route path="certificates" element={<Certificates />} />
              <Route path="league" element={<League />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="settings" element={<Settings />} />
              <Route element={<Private roles={['student', 'trainer']} />}>
                <Route path="chat/:id?" element={<Chat />} />
              </Route>
              <Route element={<Private roles={['student']} />}>
                <Route path="quiz/:quizId" element={<QuizPage />} />
                <Route path="results" element={<Results />} />
                <Route path="focus" element={<Focus />} />
              </Route>
              <Route element={<Private roles={['student', 'admin']} />}>
                <Route path="payments" element={<Payments />} />
              </Route>
              <Route element={<Private roles={['admin', 'trainer']} />}>
                <Route path="internships" element={<ManageInternships />} />
              </Route>
              <Route element={<Private roles={['admin']} />}>
                <Route path="users" element={<Users />} />
                <Route path="enrollments" element={<Enrollments />} />
                <Route path="reports" element={<Reports />} />
                <Route path="contact-messages" element={<ContactMessages />} />
                <Route path="site-settings" element={<SiteSettings />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}

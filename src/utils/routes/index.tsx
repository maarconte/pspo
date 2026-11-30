import { lazy } from "react";
import { RoleChecker } from "../../features/auth/components/RoleChecker";

const Admin = lazy(() => import("../../pages/Admin"));
const AdminModules = lazy(() => import("../../pages/AdminModules"));
const EditQuestions = lazy(() => import("../../pages/EditQuestions"));
const Home = lazy(() => import("../../pages/Home"));
const Login = lazy(() => import("../../pages/Login"));
const Quizz = lazy(() => import("../../pages/Quizz"));
const UserManagement = lazy(() => import("../../pages/UserManagement/UserManagement"));
const Profile = lazy(() => import("../../pages/Profile"));
const Support = lazy(() => import("../../pages/Support"));
const Roti = lazy(() => import("../../pages/Roti"));
const AdminRoti = lazy(() => import("../../pages/AdminRoti"));
const AdminUserProfile = lazy(() => import("../../pages/AdminUserProfile"));
const Certification = lazy(() => import("../../pages/Certification"));
const QuizReview = lazy(() => import("../../pages/QuizReview"));
// MagicLinkVerification is a named export, so we need to map it to default
const MagicLinkVerification = lazy(() => import("../../features/auth/components/MagicLinkVerification").then(module => ({ default: module.MagicLinkVerification })));

interface RouteType {
  path: string;
  component: any;
  name: string;
  protected: boolean;
}

const routes: RouteType[] = [
  {
    path: "/",
    component: Home,
    name: "Home",
    protected: false,
  },
  // {
  //   path: "/pspo",
  //   component: Home,
  //   name: "Home",
  //   protected: false,
  // },
  {
    path: "/quizz",
    component: Quizz,
    name: "Quizz",
    protected: false,
  },
  {
    path: "/admin",
    component: () => (
      <RoleChecker allowedRoles={['admin', 'dev']}>
        <Admin />
      </RoleChecker>
    ),
    name: "Admin",
    protected: true,
  },
  {
    path: "/admin/questions",
    component: () => (
      <RoleChecker allowedRoles={['admin', 'dev']}>
        <EditQuestions />
      </RoleChecker>
    ),
    name: "EditQuestions",
    protected: true,
  },
  {
    path: "/admin/modules",
    component: () => (
      <RoleChecker allowedRoles={['admin', 'dev']}>
        <AdminModules />
      </RoleChecker>
    ),
    name: "AdminModules",
    protected: true,
  },
  {
    path: "/admin/roti",
    component: () => (
      <RoleChecker allowedRoles={['admin', 'dev']}>
        <AdminRoti />
      </RoleChecker>
    ),
    name: "AdminRoti",
    protected: true,
  },
  {
    path: "/admin/users",
    component: () => (
      <RoleChecker allowedRoles={['admin', 'dev']}>
        <UserManagement />
      </RoleChecker>
    ),
    name: "UserManagement",
    protected: true,
  },
  {
    path: "/admin/users/:uid",
    component: () => (
      <RoleChecker allowedRoles={['admin', 'dev']}>
        <AdminUserProfile />
      </RoleChecker>
    ),
    name: "AdminUserProfile",
    protected: true,
  },
  {
    path: "/admin/users/:uid/quizzes/:sessionId",
    component: () => (
      <RoleChecker allowedRoles={['admin', 'dev']}>
        <QuizReview />
      </RoleChecker>
    ),
    name: "AdminUserQuizReview",
    protected: true,
  },
  {
    // Opened from the inactivity email (STU-31): the signed token replaces sign-in.
    path: "/certification",
    component: Certification,
    name: "Certification",
    protected: false,
  },
  {
    path: "/login",
    component: Login,
    name: "Login",
    protected: false,
  },
  {
    path: "/auth/verify",
    component: MagicLinkVerification,
    name: "MagicLinkVerification",
    protected: false,
  },
  {
    path: "/profile",
    component: Profile,
    name: "Profile",
    protected: true,
  },
  {
    path: "/profile/quizzes/:sessionId",
    component: QuizReview,
    name: "QuizReview",
    protected: true,
  },

  {
    path: "/roti",
    component: Roti,
    name: "Roti",
    protected: false,
  },
  {
    path: "/support",
    component: Support,
    name: "Support",
    protected: true,
  },
];

export default routes;

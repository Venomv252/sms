
import React, { lazy, Suspense, useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";

import LoginPage from "./components/LoginPage.jsx";
import ForgotPassword from "./components/ForgotPassword.jsx";
import ResetPassword from "./components/ResetPassword.jsx";
import StudentDashboardApp from "./StudentDashboardApp.jsx";
import ParentDashboardApp from "./parent-dashboard/ParentDashboardApp.jsx";
import ChangePassword from "./components/ChangePassword.jsx";

import {
  apiGet,
  clearApiSession,
  hasApiSession,
} from "./api.js";

import { TrackingProvider } from "./context/TrackingContext.jsx";

// Lazy-loaded role dashboards
const TeacherDashboard = lazy(
  () => import("./role-dashboards/teacher/App.jsx")
);

const PrincipalDashboard = lazy(
  () => import("./role-dashboards/PrincipalDashboard.jsx")
);

const ManagementDashboard = lazy(
  () => import("./role-dashboards/management/App.jsx")
);

const AccountantDashboard = lazy(
  () => import("./role-dashboards/AccountantDashboard.jsx")
);

const DriverDashboard = lazy(
  () => import("./role-dashboards/driver/App.jsx")
);

const SuperAdminDashboard = lazy(
  () => import("./role-dashboards/SuperAdminDashboard.jsx")
);

const DirectorDashboard = lazy(
  () => import("./role-dashboards/DirectorDashboard.jsx")
);

// Role-based dashboard mapping
const DASHBOARDS = {
  STUDENT: StudentDashboardApp,
  PARENT: ParentDashboardApp,
  TEACHER: TeacherDashboard,
  PRINCIPAL: PrincipalDashboard,
  MANAGEMENT: ManagementDashboard,
  ACCOUNTANT: AccountantDashboard,
  DRIVER: DriverDashboard,
  SUPER_ADMIN: SuperAdminDashboard,
  DIRECTOR: DirectorDashboard,
  ADMIN: SuperAdminDashboard,
};

// Role-based route paths
const ROLE_ROUTES = {
  SUPER_ADMIN: "/superadmin/dashboard",
  DIRECTOR: "/director/dashboard",
  PRINCIPAL: "/principal/dashboard",
  TEACHER: "/teacher/dashboard",
  MANAGEMENT: "/management/dashboard",
  ACCOUNTANT: "/accountant/dashboard",
  DRIVER: "/driver/dashboard",
  STUDENT: "/student/dashboard",
  PARENT: "/parent/dashboard",
  ADMIN: "/superadmin/dashboard",
};

function AppContent() {
  const [authState, setAuthState] = useState(() =>
    hasApiSession() ? "checking" : "anonymous"
  );

  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    const handleSessionExpired = () => {
      if (!active) return;

      clearApiSession();
      setUser(null);
      setAuthState("anonymous");

      navigate("/login", { replace: true });
    };

    window.addEventListener(
      "sms:session-expired",
      handleSessionExpired
    );

    if (!hasApiSession()) {
      setAuthState("anonymous");

      return () => {
        active = false;

        window.removeEventListener(
          "sms:session-expired",
          handleSessionExpired
        );
      };
    }

    // Only check auth if we don't have user data yet
    if (!user) {
      apiGet("/auth/me")
        .then((currentUser) => {
          if (!active) return;

          setUser(currentUser);
          setAuthState("authenticated");

          const currentPath = window.location.pathname;

          // Check if password change is mandatory
          if (currentUser.mustChangePassword && currentPath !== "/change-password") {
            navigate("/change-password", { replace: true });
            return;
          }

          if (currentPath === "/" || currentPath === "/login" || currentPath === "/change-password") {
            const rolePath = ROLE_ROUTES[currentUser.role] || "/";

            navigate(rolePath, { replace: true });
          }
        })
        .catch(() => {
          if (!active) return;

          clearApiSession();
          setUser(null);
          setAuthState("anonymous");

          navigate("/login", { replace: true });
        });
    }

    return () => {
      active = false;

      window.removeEventListener(
        "sms:session-expired",
        handleSessionExpired
      );
    };
  }, []); // Empty dependency array - only run once on mount

  const handleLoginSuccess = (authenticatedUser) => {
    const userInfo = authenticatedUser?.user || authenticatedUser;

    setUser(userInfo);
    setAuthState("authenticated");

    // Check if password change is mandatory
    if (userInfo.mustChangePassword) {
      navigate("/change-password", { replace: true });
      return;
    }

    const rolePath = ROLE_ROUTES[userInfo.role] || "/";

    navigate(rolePath, { replace: true });
  };

  // Session verification screen
  if (authState === "checking") {
    return (
      <div
        aria-label="Checking session"
        style={{
          minHeight: "100vh",
          background: "#fff",
        }}
      />
    );
  }

  // Unauthenticated users
  if (authState === "anonymous") {
    return (
      <Routes>
        <Route
          path="/login"
          element={
            <LoginPage onLoginSuccess={handleLoginSuccess} />
          }
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    );
  }

  // Verify dashboard configuration
  const Dashboard = DASHBOARDS[user?.role];

  if (!Dashboard) {
    return (
      <div style={{ padding: 32 }}>
        This account does not have a configured dashboard.
      </div>
    );
  }

  return (
    <TrackingProvider>
      <Suspense
        fallback={
          <div
            aria-label="Loading dashboard"
            style={{
              minHeight: "100vh",
              background: "#fff",
            }}
          />
        }
      >
        <Routes>
          {/* Change Password (mandatory or optional) */}
          <Route
            path="/change-password"
            element={<ChangePassword mandatory={user?.mustChangePassword} />}
          />

          {/* Super Admin */}
          <Route
            path="/superadmin/*"
            element={<SuperAdminDashboard />}
          />

          {/* Director */}
          <Route
            path="/director/*"
            element={<DirectorDashboard />}
          />

          {/* Principal */}
          <Route
            path="/principal/dashboard/*"
            element={<PrincipalDashboard />}
          />

          {/* Teacher */}
          <Route
            path="/teacher/dashboard/*"
            element={<TeacherDashboard />}
          />

          {/* Management */}
          <Route
            path="/management/dashboard/*"
            element={<ManagementDashboard />}
          />

          {/* Accountant */}
          <Route
            path="/accountant/dashboard/*"
            element={<AccountantDashboard />}
          />

          {/* Driver */}
          <Route
            path="/driver/dashboard/*"
            element={<DriverDashboard />}
          />

          {/* Student */}
          <Route
            path="/student/dashboard/*"
            element={<StudentDashboardApp />}
          />

          {/* Parent */}
          <Route
            path="/parent/dashboard/*"
            element={<ParentDashboardApp />}
          />

          {/* Root redirect */}
          <Route
            path="/"
            element={
              <Navigate
                to={
                  user?.mustChangePassword 
                    ? "/change-password" 
                    : ROLE_ROUTES[user?.role] || "/login"
                }
                replace
              />
            }
          />

          {/* Unknown route - redirect based on password status */}
          <Route
            path="*"
            element={
              <Navigate
                to={
                  user?.mustChangePassword 
                    ? "/change-password" 
                    : ROLE_ROUTES[user?.role] || "/login"
                }
                replace
              />
            }
          />
        </Routes>
      </Suspense>
    </TrackingProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";

import RoleSelect from "./pages/RoleSelect/RoleSelect";
import { PortfolioDataProvider } from "./context/PortfolioDataProvider";
import ScrollManager from "./components/ScrollManager";

// Each section loads its own code when first visited, so the landing page opens fast.
const RecruiterHome = lazy(() => import("./pages/Recruiter/Home"));
const ExplorerHome = lazy(() => import("./pages/Explorer/Home"));
const ExplorationPost = lazy(() => import("./pages/Explorer/ExplorationPost"));
const WriterHome = lazy(() => import("./pages/Writer/Home"));
const BlogPost = lazy(() => import("./pages/Writer/BlogPost"));
const AdminLayout = lazy(() => import("./pages/Admin/AdminLayout"));
const AdminLogin = lazy(() => import("./pages/Admin/AdminLogin"));

import TargetCursor from "./components/Cursor/TargetCursor";

function AppContent() {
  const location = useLocation();
  const path = location.pathname;
  const useDefaultCursor =
    path === "/recruiter" || path.startsWith("/explorer") || path === "/writer" ||
    path.startsWith("/writer/") || path.startsWith("/admin");

  return (
    <>
      {!useDefaultCursor && (
        <TargetCursor
          spinDuration={2}
          hideDefaultCursor
          parallaxOn
        />
      )}

      <ScrollManager />
      <Suspense fallback={<div className="route-loading" aria-busy="true" />}>
      <Routes>
        <Route path="/" element={<RoleSelect />} />
        <Route path="/recruiter" element={<RecruiterHome />} />
        <Route path="/explorer" element={<ExplorerHome />} />
        <Route path="/explorer/:slug" element={<ExplorationPost />} />
        <Route path="/writer" element={<WriterHome />} />
        <Route path="/writer/:postId" element={<BlogPost />} />
        <Route path="/admin" element={<AdminLayout />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </>
  );
}

function routerBasename() {
  const base = import.meta.env.BASE_URL;
  if (!base || base === "/") return undefined;
  return base.endsWith("/") ? base.slice(0, -1) : base;
}

function App() {
  return (
    <PortfolioDataProvider>
      <BrowserRouter basename={routerBasename()}>
        <AppContent />
      </BrowserRouter>
    </PortfolioDataProvider>
  );
}

export default App;

import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";

import RoleSelect from "./pages/RoleSelect/RoleSelect";
import RecruiterHome from "./pages/Recruiter/Home";
import ExplorerHome from "./pages/Explorer/Home";
import ExplorationPost from "./pages/Explorer/ExplorationPost";
import WriterHome from "./pages/Writer/Home";
import BlogPost from "./pages/Writer/BlogPost";
import AdminLayout from "./pages/Admin/AdminLayout";
import AdminLogin from "./pages/Admin/AdminLogin";
import { PortfolioDataProvider } from "./context/PortfolioDataProvider";

import PortraitLoader from "./components/Loader/PortraitLoader";
import TargetCursor from "./components/Cursor/TargetCursor";

function AppContent() {
  const location = useLocation();
  const path = location.pathname;
  const useDefaultCursor =
    path === "/recruiter" || path.startsWith("/explorer") || path === "/writer" ||
    path.startsWith("/writer/") || path.startsWith("/admin");

  return (
    <>
      <PortraitLoader />
      {!useDefaultCursor && (
        <TargetCursor
          spinDuration={2}
          hideDefaultCursor
          parallaxOn
        />
      )}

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

import { useState, useEffect } from "react";
import { Routes, Route, useNavigate, useLocation } from "react-router-dom";
import Preloader from "./components/Preloader";
import NavBar from "./components/Navbar";
import TargetCursor from "./components/TargetCursor";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import Hub from "./pages/Hub";
import OpenSrcAdmin from "./pages/OpenSrcAdmin";
import EventsHubAdmin from "./pages/EventsHubAdmin";
import EventSuite from "./pages/EventSuite";
import MembersDashboard from "./pages/MembersDashboard";
import RecruitmentsAdmin from "./pages/RecruitmentsAdmin";
import { getCurrentUser, setSessionToken } from "./utils/api";

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(getCurrentUser());

  useEffect(() => {
    // Session lock and smart redirection
    const path = location.pathname;
    if (!currentUser) {
      if (path !== "/login" && path !== "/settings") {
        navigate("/login");
      }
    } else {
      const userRoles = Array.isArray(currentUser.role) ? currentUser.role : [currentUser.role].filter(Boolean);
      const userDepts = Array.isArray(currentUser.departments) ? currentUser.departments : [currentUser.department].filter(Boolean);
      const userPerms = currentUser.permissions || [];
      const isSuper = userRoles.includes("superadmin") || currentUser.global;
      const canManageEvents = isSuper || userPerms.includes("manage_events") || userDepts.includes("eve");

      // Redirect event staff or regular members who do not have permissions
      if (!isSuper) {
        if (path === "/" || path === "/opensrc" || path === "/events") {
          // If they are trying to access the root events hub without permission
          if (path === "/events" && !canManageEvents) {
            if (currentUser.event_slug) {
              navigate(`/events/${currentUser.event_slug}`);
            } else {
              navigate("/members");
            }
          } else if (path !== "/events") {
            // They are accessing / or /opensrc without superadmin
            if (currentUser.event_slug) {
              navigate(`/events/${currentUser.event_slug}`);
            } else {
              navigate("/members");
            }
          }
        }
      }
    }
  }, [currentUser, location.pathname, navigate]);

  const handlePreloaderComplete = () => {
    setIsLoading(false);
  };

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    setSessionToken(null, null);
    setCurrentUser(null);
    navigate("/login");
  };

  // Critical assets for the preloader to track
  const criticalAssets = [
    { type: 'image', src: './img/logo.png' }
  ];

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden bg-black text-blue-50">
      {isLoading ? (
        <Preloader assets={criticalAssets} onComplete={handlePreloaderComplete} />
      ) : (
        <>
          {/* Custom Snapping Target Cursor */}
          <TargetCursor targetSelector=".cursor-target, a, button" />

          {/* Floating Operations Header */}
          <NavBar currentUser={currentUser} onLogout={handleLogout} />

          {/* Router Content Area */}
          <div className="pt-8">
            <Routes>
              
              {/* Login Portal Route */}
              <Route path="/login" element={<Login onLoginSuccess={handleLoginSuccess} />} />

              {/* Endpoint Gateway settings Route */}
              <Route path="/settings" element={<Settings />} />

              {/* Operations launcher Hub */}
              <Route path="/" element={<Hub currentUser={currentUser} />} />

              {/* Open Source Projects Suite */}
              <Route path="/opensrc" element={<OpenSrcAdmin currentUser={currentUser} />} />

              {/* General Events Admin Gateway */}
              <Route path="/events" element={<EventsHubAdmin currentUser={currentUser} />} />

              {/* Specific Event Management Suite */}
              <Route path="/events/:slug" element={<EventSuite currentUser={currentUser} />} />

              {/* Members Control / Tasks & Files */}
              <Route path="/members" element={<MembersDashboard currentUser={currentUser} />} />

              {/* Recruitments Intake Admin */}
              <Route path="/recruitments-admin" element={<RecruitmentsAdmin currentUser={currentUser} />} />
            </Routes>
          </div>
        </>
      )}
    </main>
  );
}

export default App;

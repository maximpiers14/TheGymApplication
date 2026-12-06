import { useEffect } from "react";
import { Routes, Route, NavLink, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import ExerciseList from "./pages/ExerciseList";
import ExerciseDetail from "./pages/ExerciseDetail";
import ExerciseForm from "./pages/ExerciseForm";
import Workout from "./pages/Workout";
import PlateCalculator from "./pages/PlateCalculator";
import TemplateEdit from "./pages/TemplateEdit";
import History from "./pages/History";
import WorkoutDetail from "./pages/WorkoutDetail";
import WorkoutEdit from "./pages/WorkoutEdit";
import Settings from "./pages/Settings";
import Body from "./pages/Body";
import { db } from "./db/db";
import { connectRouter } from "./utils/backButton";
import { DialogHost } from "./ui/dialog";
import { hideToast, ToastHost } from "./ui/toast";
import { canLeave, ScrollManager, useHideTabsWhileTyping } from "./ui/navigation";

const tabs = [
  { to: "/exercises", label: "Exercises" },
  { to: "/workout", label: "Workout" },
  { to: "/history", label: "History" },
  { to: "/body", label: "Body" },
  { to: "/settings", label: "Settings" },
];

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  // Is a workout in progress? Shown as a dot on the Workout tab.
  const workoutActive = useLiveQuery(() => db.workouts.where("status").equals("active").count(), []) > 0;

  useEffect(() => connectRouter(navigate), [navigate]);
  useEffect(() => hideToast(), [location.pathname]); // an "Undo" only makes sense on its own page
  useHideTabsWhileTyping();

  // A form with unsaved changes asks first before you switch tabs.
  async function switchTab(event, to) {
    event.preventDefault();
    if (location.pathname === to) {
      // Already here: tapping the tab again scrolls to the top.
      document.querySelector(".content")?.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (await canLeave()) navigate(to);
  }

  return (
    <div className="app">
      <ScrollManager />
      <main className="content">
        <Routes>
          <Route path="/" element={<Navigate to="/exercises" replace />} />
          <Route path="/exercises" element={<ExerciseList />} />
          <Route path="/exercises/new" element={<ExerciseForm />} />
          <Route path="/exercises/:id" element={<ExerciseDetail />} />
          <Route path="/exercises/:id/edit" element={<ExerciseForm />} />
          <Route path="/workout" element={<Workout />} />
          <Route path="/calculator" element={<PlateCalculator />} />
          <Route path="/templates/new" element={<TemplateEdit />} />
          <Route path="/templates/:id/edit" element={<TemplateEdit />} />
          <Route path="/history" element={<History />} />
          <Route path="/history/:id" element={<WorkoutDetail />} />
          <Route path="/history/:id/edit" element={<WorkoutEdit />} />
          <Route path="/body" element={<Body />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/exercises" replace />} />
        </Routes>
      </main>

      <ToastHost />
      <nav className="tabbar">
        {tabs.map((tab) => (
          <NavLink key={tab.to} to={tab.to} onClick={(e) => switchTab(e, tab.to)}>
            {tab.label}
            {tab.to === "/workout" && workoutActive && (
              <span className="tab-dot" aria-label="(workout in progress)" />
            )}
          </NavLink>
        ))}
      </nav>
      <DialogHost />
    </div>
  );
}

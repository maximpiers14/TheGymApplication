import { Routes, Route, NavLink, Navigate } from "react-router-dom";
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

const tabs = [
  { to: "/exercises", label: "Exercises" },
  { to: "/workout", label: "Workout" },
  { to: "/history", label: "History" },
  { to: "/body", label: "Body" },
  { to: "/settings", label: "Settings" },
];

export default function App() {
  return (
    <div className="app">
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

      <nav className="tabbar">
        {tabs.map((tab) => (
          <NavLink key={tab.to} to={tab.to}>
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

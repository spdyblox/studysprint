import { MotionConfig } from "framer-motion";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AmbientPaperShader } from "@/components/AmbientPaperShader";
import { AppShell } from "@/components/AppShell";
import { CommandModal } from "@/components/CommandModal";
import { SessionModal } from "@/components/SessionModal";
import { TaskModal } from "@/components/TaskModal";
import { ToastBanner } from "@/components/ToastBanner";
import { WorkspaceProvider, useWorkspace } from "@/context/WorkspaceContext";
import { DailyPlanPage } from "@/pages/DailyPlan/DailyPlanPage";
import { FocusPage } from "@/pages/Focus/FocusPage";
import { GoalsPage } from "@/pages/Goals/GoalsPage";
import { HomePage } from "@/pages/Home/HomePage";
import { InsightsPage } from "@/pages/Insights/InsightsPage";
import { RecallPage } from "@/pages/Recall/RecallPage";
import { SettingsPage } from "@/pages/Settings/SettingsPage";
import { StudyLogPage } from "@/pages/StudyLog/StudyLogPage";
import { StudySpacePage } from "@/pages/StudySpace/StudySpacePage";
import { TrackerPage } from "@/pages/Tracker/TrackerPage";

function StudySprintShell() {
  const { snapshot } = useWorkspace();
  const { dark, reducedMotion, reducedTransparency } = snapshot.preferences;

  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>
      <div
        className={`ss-app ${dark ? "ss-dark" : ""} ${
          reducedTransparency ? "ss-reduced-transparency" : ""
        }`}
      >
        <AmbientPaperShader dark={dark} reducedMotion={reducedMotion} />
        <AppShell>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/space" element={<StudySpacePage />} />
            <Route path="/subjects/:subject" element={<StudySpacePage />} />
            <Route path="/recall" element={<RecallPage />} />
            <Route path="/plan" element={<DailyPlanPage />} />
            <Route path="/tracker" element={<TrackerPage />} />
            <Route path="/log" element={<StudyLogPage />} />
            <Route path="/goals" element={<GoalsPage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route path="/focus" element={<FocusPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
        <SessionModal />
        <TaskModal />
        <CommandModal />
        <ToastBanner />
      </div>
    </MotionConfig>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <WorkspaceProvider>
        <StudySprintShell />
      </WorkspaceProvider>
    </BrowserRouter>
  );
}

export default App;

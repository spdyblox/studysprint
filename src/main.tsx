import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { StudySprintDashboard } from "./components/generated/StudySprintDashboard";
import "./index.css";
import "./enhancements.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("StudySprint could not find the root element.");
}

createRoot(rootElement).render(
  <StrictMode>
    <StudySprintDashboard />
  </StrictMode>,
);

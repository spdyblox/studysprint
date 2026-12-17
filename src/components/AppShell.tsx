import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Command,
  Layers,
  LayoutGrid,
  ListChecks,
  MoreHorizontal,
  Plus,
  Settings,
  Target,
  Timer,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import { APPLE_SPRING_SNAPPY, FluidSheet } from "@/components/MotionPrimitives";
import { SearchInput } from "@/components/SearchInput";
import { useWorkspace } from "@/context/WorkspaceContext";

const ROUTE_TITLES: Record<string, string> = {
  "/": "Overview",
  "/space": "Study Space",
  "/recall": "Recall & Revision",
  "/plan": "Daily Plan",
  "/tracker": "Study Tracker",
  "/log": "Study Log",
  "/goals": "Goals & Streaks",
  "/insights": "Insights",
  "/focus": "Focus Mode",
  "/settings": "Settings",
};

function formatClockBrief(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function AppShell({ children }: { children: ReactNode }) {
  const {
    openNewSessionModal,
    openCommandModal,
    searchQuery,
    setSearchQuery,
    tracker,
    trackerElapsedMs,
    focus,
    focusRemainingMs,
    revisionQueue,
    hasAnyModalOpen,
  } = useWorkspace();

  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const topbarSearchRef = useRef<HTMLInputElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const dueCount = revisionQueue.overdue.length + revisionQueue.dueToday.length;

  const navGroups = [
    {
      label: "Workspace",
      items: [{ to: "/", label: "Overview", icon: LayoutGrid, end: true, count: null as number | null }],
    },
    {
      label: "Study",
      items: [
        { to: "/space", label: "Study Space", icon: BookOpen, end: false, count: null },
        { to: "/recall", label: "Recall & Revision", icon: Layers, end: false, count: dueCount > 0 ? dueCount : null },
        { to: "/plan", label: "Daily Plan", icon: CalendarDays, end: false, count: null },
        { to: "/tracker", label: "Study Tracker", icon: Timer, end: false, count: null },
        { to: "/log", label: "Study Log", icon: ListChecks, end: false, count: null },
      ],
    },
    {
      label: "Progress",
      items: [
        { to: "/goals", label: "Goals & Streaks", icon: Target, end: false, count: null },
        { to: "/insights", label: "Insights", icon: BarChart3, end: false, count: null },
        { to: "/focus", label: "Focus Mode", icon: Zap, end: false, count: null },
      ],
    },
  ];

  const currentTitle = location.pathname.startsWith("/subjects/")
    ? decodeURIComponent(location.pathname.replace("/subjects/", ""))
    : ROUTE_TITLES[location.pathname] ?? "StudySprint";

  useEffect(() => {
    setMobileMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        topbarSearchRef.current?.focus();
      } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "j") {
        event.preventDefault();
        openCommandModal();
      } else if (event.key === "Escape" && mobileMoreOpen) {
        setMobileMoreOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMoreOpen, openCommandModal]);

  const isNavItemActive = (to: string, end: boolean) => {
    if (to === "/space" && location.pathname.startsWith("/subjects/")) return true;
    return end ? location.pathname === to : location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  const activeTimerLink = tracker.running
    ? { to: "/tracker", label: formatClockBrief(trackerElapsedMs) }
    : focus.running
      ? { to: "/focus", label: formatClockBrief(focusRemainingMs) }
      : null;

  return (
    <div className={`wp-shell ${hasAnyModalOpen || mobileMoreOpen ? "modal-dimmed" : ""}`}>
      <aside className="wp-sidebar-wrap" aria-label="Primary sidebar">
        <div className="wp-sidebar wp-liquid-glass">
          <Link to="/" className="wp-brand-header" aria-label="StudySprint home">
            <BrandLogo className="wp-sidebar-logo" />
            <span className="wp-brand-sub">Your study, in focus</span>
          </Link>

          <nav className="wp-nav" aria-label="Main navigation">
            {navGroups.map((group) => (
              <div className="wp-nav-group" key={group.label}>
                <div className="wp-nav-label">{group.label}</div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isNavItemActive(item.to, item.end);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={`wp-nav-link ${active ? "active" : ""}`}
                    >
                      {active && (
                        <motion.span
                          layoutId="wp-sidebar-pill"
                          className="wp-nav-pill"
                          transition={APPLE_SPRING_SNAPPY}
                          aria-hidden="true"
                        />
                      )}
                      <span className="wp-nav-link-inner">
                        <Icon size={17} strokeWidth={2} />
                        <span>{item.label}</span>
                      </span>
                      {item.count !== null && (
                        <span className="wp-nav-count">{item.count}</span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="wp-sidebar-footer">
            <div className="wp-local-note">
              <strong>Local-first storage</strong>
              <span>Saved privately in your browser</span>
            </div>
            <NavLink
              to="/settings"
              className={({ isActive }) => `wp-nav-link ${isActive ? "active" : ""}`}
            >
              {location.pathname === "/settings" && (
                <motion.span
                  layoutId="wp-sidebar-pill"
                  className="wp-nav-pill"
                  transition={APPLE_SPRING_SNAPPY}
                  aria-hidden="true"
                />
              )}
              <span className="wp-nav-link-inner">
                <Settings size={17} strokeWidth={2} />
                <span>Settings</span>
              </span>
            </NavLink>
          </div>
        </div>
      </aside>

      <div className="wp-main">
        <header className={`wp-topbar wp-liquid-glass ${scrolled ? "scrolled" : ""}`}>
          <div className="wp-topbar-left">
            <Link to="/" className="wp-mobile-top-logo" aria-label="StudySprint home">
              <BrandLogo className="wp-mobile-logo-img" />
            </Link>
            <nav className="wp-breadcrumb" aria-label="Breadcrumb">
              <span>Workspace</span>
              <ChevronRight size={14} aria-hidden="true" />
              <strong>{currentTitle}</strong>
            </nav>
          </div>

          <div className="wp-topbar-right">
            {activeTimerLink && (
              <Link
                to={activeTimerLink.to}
                className="wp-live-timer-chip"
                aria-label={`Active timer ${activeTimerLink.label}`}
              >
                <Timer size={14} />
                <span className="wp-tabular">{activeTimerLink.label}</span>
              </Link>
            )}

            <SearchInput
              ref={topbarSearchRef}
              variant="topbar"
              name="global-search"
              aria-label="Search study sessions"
              placeholder="Search sessions…"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (location.pathname !== "/log") {
                  navigate("/log");
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && location.pathname !== "/log") {
                  navigate("/log", { state: { focusSearch: true } });
                }
              }}
            />

            <button
              type="button"
              className="wp-icon-btn"
              onClick={openCommandModal}
              aria-label="Open quick jump palette (Cmd+J)"
              title="Quick Jump (⌘J)"
            >
              <Command size={15} />
            </button>

            <button
              type="button"
              className="wp-btn wp-btn-primary"
              onClick={() => openNewSessionModal()}
            >
              <Plus size={16} />
              <span>Log session</span>
            </button>
          </div>
        </header>

        <main id="main-content" className="wp-main-body">
          {children}
        </main>
      </div>

      {/* Mobile bottom translucent bar */}
      <nav className="wp-mobile-bar wp-liquid-glass" aria-label="Mobile navigation">
        {[
          { to: "/", label: "Overview", icon: LayoutGrid },
          { to: "/space", label: "Subjects", icon: BookOpen },
          { to: "/recall", label: "Recall", icon: Layers },
          { to: "/log", label: "Log", icon: ListChecks },
        ].map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(item.to, item.to === "/");
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={`wp-mobile-tab ${active ? "active" : ""}`}
              style={{ position: "relative", isolation: "isolate" }}
            >
              {active && !mobileMoreOpen && (
                <motion.span
                  layoutId="wp-mobile-pill"
                  transition={APPLE_SPRING_SNAPPY}
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 2,
                    zIndex: -1,
                    borderRadius: 14,
                    background: "var(--wp-cobalt-soft)",
                    boxShadow: "inset 0 1px 0 rgba(255,252,245,0.72), inset 0 -4px 8px rgba(112,58,18,0.08)",
                  }}
                />
              )}
              <Icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          className={`wp-mobile-tab ${mobileMoreOpen ? "active" : ""}`}
          style={{ position: "relative", isolation: "isolate" }}
          onClick={() => setMobileMoreOpen((v) => !v)}
          aria-expanded={mobileMoreOpen}
          aria-label="More pages"
        >
          {mobileMoreOpen && (
            <motion.span
              layoutId="wp-mobile-pill"
              transition={APPLE_SPRING_SNAPPY}
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 2,
                zIndex: -1,
                borderRadius: 12,
                background: "var(--wp-cobalt-soft)",
              }}
            />
          )}
          <MoreHorizontal size={18} />
          <span>More</span>
        </button>
      </nav>

      <AnimatePresence>
        {mobileMoreOpen && (
          <motion.div
            className="wp-mobile-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMoreOpen(false)}
          >
            <FluidSheet
              open={mobileMoreOpen}
              onClose={() => setMobileMoreOpen(false)}
              variant="bottom-drawer"
              className="wp-mobile-drawer wp-liquid-overlay"
              ariaLabel="More navigation"
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingBottom: 6,
                  borderBottom: "1px solid var(--wp-border)",
                }}
              >
                <strong style={{ fontFamily: "var(--wp-font-display)", fontSize: "1rem" }}>
                  More in StudySprint
                </strong>
                <button
                  type="button"
                  className="wp-icon-btn"
                  onClick={() => setMobileMoreOpen(false)}
                  aria-label="Close navigation menu"
                >
                  <X size={16} />
                </button>
              </div>
              {[
                { to: "/plan", label: "Daily Plan", icon: CalendarDays },
                { to: "/tracker", label: "Study Tracker", icon: Timer },
                { to: "/focus", label: "Focus Mode", icon: Zap },
                { to: "/goals", label: "Goals & Streaks", icon: Target },
                { to: "/insights", label: "Insights", icon: BarChart3 },
                { to: "/settings", label: "Settings", icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) => `wp-nav-link ${isActive ? "active" : ""}`}
                  >
                    <span className="wp-nav-link-inner">
                      <Icon size={17} />
                      <span>{item.label}</span>
                    </span>
                  </NavLink>
                );
              })}
            </FluidSheet>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

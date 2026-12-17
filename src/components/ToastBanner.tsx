import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, X } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";

export function ToastBanner() {
  const { toast, dismissToast } = useWorkspace();

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          className="wp-toast wp-liquid-overlay"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
        >
          <CheckCircle2 size={17} style={{ color: "var(--wp-cobalt)", flexShrink: 0 }} />
          <span style={{ flex: 1 }}>{toast.message}</span>
          {toast.onUndo && (
            <button
              type="button"
              className="wp-link-btn"
              onClick={() => {
                toast.onUndo?.();
                dismissToast();
              }}
            >
              {toast.undoLabel || "Undo"}
            </button>
          )}
          <button
            type="button"
            className="wp-icon-btn"
            style={{ width: 28, height: 28 }}
            onClick={dismissToast}
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

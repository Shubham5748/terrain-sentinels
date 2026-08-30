import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import type { Alert } from '../types';
import { formatEventType } from '../services/riskDisplay';

export function CriticalAlertBanner({
  alert,
  onDismiss,
  onViewPlan,
}: {
  alert: Alert | null;
  onDismiss: () => void;
  onViewPlan: () => void;
}) {
  return (
    <AnimatePresence>
      {alert && (
        <motion.div
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          className="mx-5 mt-3 rounded-md border border-status-critical/50 bg-status-critical/10 shadow-glow-critical px-4 py-3 flex items-center gap-4"
        >
          <AlertTriangle className="w-6 h-6 text-status-critical shrink-0 animate-pulse-slow" />
          <div className="flex-1 min-w-0">
            <div className="text-status-critical font-extrabold text-sm tracking-wide">
              🚨 CRITICAL DISASTER ALERT — {alert.village ?? 'UNKNOWN ZONE'}
            </div>
            <div className="text-sm text-slate-300">
              {formatEventType(alert.alert_type)} detected.
              {alert.action_window_minutes !== null && (
                <>
                  {' '}
                  Estimated action window:{' '}
                  <span className="font-bold text-status-critical">
                    {alert.action_window_minutes} MINUTES
                  </span>
                </>
              )}
            </div>
          </div>
          <button
            onClick={onViewPlan}
            className="shrink-0 text-xs font-bold px-3 py-1.5 rounded bg-status-critical text-base-950 hover:bg-red-400 transition-colors"
          >
            VIEW RESPONSE PLAN
          </button>
          <button
            onClick={onDismiss}
            className="shrink-0 p-1.5 rounded text-slate-400 hover:text-slate-200 hover:bg-base-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

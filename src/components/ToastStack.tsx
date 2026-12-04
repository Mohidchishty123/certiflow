import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { ToastNotice } from '../types/certiflow';

interface ToastStackProps {
  toasts: ToastNotice[];
  onDismiss: (id: string) => void;
}

export const ToastStack: React.FC<ToastStackProps> = ({ toasts, onDismiss }) => {
  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const toneConfig = {
            success: {
              border: 'border-[#4A78B0]/60',
              icon: <CheckCircle2 className="w-4 h-4 text-[#4A78B0] shrink-0 mt-0.5" />,
            },
            error: {
              border: 'border-red-300',
              icon: <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />,
            },
            warning: {
              border: 'border-amber-300',
              icon: <TriangleAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />,
            },
            info: {
              border: 'border-[#C4D0E0]',
              icon: <Info className="w-4 h-4 text-[#4A78B0] shrink-0 mt-0.5" />,
            },
          }[toast.tone];

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className={`pointer-events-auto bg-white/95 backdrop-blur-md border ${toneConfig.border} rounded-lg shadow-paper-lg px-4 py-3.5 flex items-start gap-3 text-[#020C21]`}
            >
              {toneConfig.icon}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[#020C21] leading-snug">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs text-[#26354E] mt-0.5 leading-relaxed">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="text-[#33415C] hover:text-[#020C21] transition-colors p-0.5 rounded"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { DURATIONS, EASE_DEFAULT, SPRINGS, useMotionEnabled } from '../../lib/motion';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title?: string;
  message: string;
  duration?: number;
}

type ToastListener = (toasts: ToastMessage[]) => void;

let listeners: ToastListener[] = [];
let memoryToasts: ToastMessage[] = [];

const notify = () => {
  listeners.forEach((listener) => listener([...memoryToasts]));
};

export const toast = {
  success: (message: string, options?: { title?: string; duration?: number }) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast: ToastMessage = {
      id,
      type: 'success',
      title: options?.title,
      message,
      duration: options?.duration || 4000,
    };
    memoryToasts = [...memoryToasts, newToast];
    notify();
  },
  error: (message: string, options?: { title?: string; duration?: number }) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast: ToastMessage = {
      id,
      type: 'error',
      title: options?.title,
      message,
      duration: options?.duration || 5000,
    };
    memoryToasts = [...memoryToasts, newToast];
    notify();
  },
  info: (message: string, options?: { title?: string; duration?: number }) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast: ToastMessage = {
      id,
      type: 'info',
      title: options?.title,
      message,
      duration: options?.duration || 4000,
    };
    memoryToasts = [...memoryToasts, newToast];
    notify();
  },
  dismiss: (id: string) => {
    memoryToasts = memoryToasts.filter((t) => t.id !== id);
    notify();
  },
};

export const Toaster: React.FC = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const motionEnabled = useMotionEnabled();

  useEffect(() => {
    listeners.push(setToasts);
    return () => {
      listeners = listeners.filter((l) => l !== setToasts);
    };
  }, []);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((t) =>
      setTimeout(() => {
        toast.dismiss(t.id);
      }, t.duration || 4000)
    );
    return () => {
      timers.forEach(clearTimeout);
    };
  }, [toasts]);

  return (
    <div className="fixed top-4 sm:top-5 inset-x-4 sm:inset-x-auto sm:right-5 sm:max-w-sm z-50 flex flex-col gap-2.5 pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => {
          const durationMs = t.duration || 4000;
          const barColor =
            t.type === 'success'
              ? 'bg-emerald-400'
              : t.type === 'error'
                ? 'bg-rose-400'
                : 'bg-teal-400';

          return (
            <motion.div
              key={t.id}
              layout={motionEnabled}
              drag={motionEnabled ? 'x' : false}
              dragConstraints={{ left: 0, right: 200 }}
              dragElastic={0.2}
              onDragEnd={(_, info) => {
                if (info.offset.x > 80 || info.velocity.x > 300) {
                  toast.dismiss(t.id);
                }
              }}
              initial={motionEnabled ? { opacity: 0, x: 32, scale: 0.96 } : false}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={motionEnabled ? { opacity: 0, x: 36, scale: 0.94 } : undefined}
              transition={motionEnabled ? SPRINGS.snappy : { duration: 0 }}
              className={`pointer-events-auto relative overflow-hidden p-4 rounded-xl border shadow-2xl flex items-start gap-3 backdrop-blur-xl cursor-grab active:cursor-grabbing ${
                t.type === 'success'
                  ? 'bg-emerald-950/90 border-emerald-700/60 text-emerald-50 dark:bg-[#161E26]/95 dark:border-[#3DBE8B]/35 dark:text-[#E6EAF0]'
                  : t.type === 'error'
                  ? 'bg-rose-950/90 border-rose-700/60 text-rose-50 dark:bg-[#1E161B]/95 dark:border-[#EF7B7B]/35 dark:text-[#E6EAF0]'
                  : 'bg-slate-900/90 border-slate-700/70 text-slate-100 dark:bg-[#161B22]/95 dark:border-white/15 dark:text-[#E6EAF0]'
              }`}
            >
              {t.type === 'success' && <CheckCircle2 className="h-5 w-5 text-emerald-400 dark:text-[#3DBE8B] shrink-0 mt-0.5" />}
              {t.type === 'error' && <AlertCircle className="h-5 w-5 text-rose-400 dark:text-[#EF7B7B] shrink-0 mt-0.5" />}
              {t.type === 'info' && <Info className="h-5 w-5 text-teal-400 dark:text-[#2FB5A3] shrink-0 mt-0.5" />}

              <div className="flex-1 text-xs leading-relaxed">
                {t.title && <div className="font-semibold text-sm mb-0.5">{t.title}</div>}
                <div>{t.message}</div>
              </div>

              <button
                type="button"
                onClick={() => toast.dismiss(t.id)}
                className="p-1 rounded-md hover:bg-white/10 text-white/60 hover:text-white transition cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Progress countdown strip */}
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: motionEnabled ? durationMs / 1000 : DURATIONS.fast, ease: 'linear' }}
                style={{ transformOrigin: '0% 50%' }}
                className={`absolute bottom-0 left-0 right-0 h-0.5 opacity-80 ${barColor}`}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

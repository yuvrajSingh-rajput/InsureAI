import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { DURATIONS, EASE_DEFAULT, SPRINGS, fadeIn, scaleIn, useMotionEnabled } from '../../lib/motion';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  maxWidthClass?: string;
  preventClose?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
  preventClose = false,
}) => {
  const motionEnabled = useMotionEnabled();

  useEffect(() => {
    if (!open || preventClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, preventClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={motionEnabled ? fadeIn : undefined}
          initial={motionEnabled ? 'hidden' : false}
          animate={motionEnabled ? 'visible' : undefined}
          exit={motionEnabled ? 'exit' : undefined}
          transition={{ duration: DURATIONS.fast, ease: EASE_DEFAULT }}
          onClick={() => !preventClose && onClose()}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            variants={motionEnabled ? scaleIn : undefined}
            initial={motionEnabled ? 'hidden' : false}
            animate={motionEnabled ? 'visible' : undefined}
            exit={motionEnabled ? 'exit' : undefined}
            transition={motionEnabled ? SPRINGS.snappy : { duration: 0 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidthClass} rounded-2xl border border-border bg-card/95 backdrop-blur-xl shadow-2xl overflow-hidden my-auto`}
          >
            {(title || subtitle) && (
              <div className="px-6 py-4 border-b border-border flex items-start justify-between gap-4">
                <div>
                  {subtitle && <div className="text-[11px] font-semibold uppercase tracking-wider text-primary">{subtitle}</div>}
                  {title && <h3 className="text-base font-display font-bold text-foreground mt-0.5">{title}</h3>}
                </div>
                {!preventClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition cursor-pointer"
                    aria-label="Close modal"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

let idCounter = 0;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info', duration = 4000) => {
      const id = ++idCounter;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
      return id;
    },
    [removeToast]
  );

  const toast = {
    success: (msg, duration) => addToast(msg, 'success', duration),
    error: (msg, duration) => addToast(msg, 'error', duration || 5000),
    info: (msg, duration) => addToast(msg, 'info', duration),
    warning: (msg, duration) => addToast(msg, 'warning', duration),
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
        {toasts.map((item) => {
          const styles = {
            success: {
              bg: 'bg-white border-emerald-200',
              icon: <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />,
            },
            error: {
              bg: 'bg-white border-rose-200',
              icon: <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />,
            },
            warning: {
              bg: 'bg-white border-amber-200',
              icon: <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />,
            },
            info: {
              bg: 'bg-white border-brand-200',
              icon: <Info className="h-5 w-5 text-brand-600 shrink-0" />,
            },
          }[item.type] || {
            bg: 'bg-white border-slate-200',
            icon: <Info className="h-5 w-5 text-slate-600 shrink-0" />,
          };

          return (
            <div
              key={item.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${styles.bg} px-4 py-3 shadow-popover transition-all`}
            >
              {styles.icon}
              <p className="text-sm font-medium text-slate-800 flex-1 leading-snug">
                {item.message}
              </p>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="text-slate-400 hover:text-slate-600 transition-colors"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx.toast;
};

"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Info } from "lucide-react";

type ToastData = { message: string; action?: { label: string; onClick: () => void } };

const ToastContext = createContext<(t: ToastData) => void>(() => {});

/** Shows one short message at a time at the bottom of the prototype (auto-hides after 4s). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastData & { id: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const notify = useCallback((t: ToastData) => {
    clearTimeout(timer.current);
    setToast({ ...t, id: Date.now() });
    timer.current = setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div aria-live="polite">
        {toast && (
          <div key={toast.id} className="pm-toast" role="status">
            <Info aria-hidden="true" />
            <span>{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                className="pm-toast__action"
                onClick={() => {
                  setToast(null);
                  toast.action?.onClick();
                }}
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

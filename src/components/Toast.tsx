import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg transition-all duration-150 bg-white ${
              isSuccess
                ? 'border-emerald-200 text-slate-900'
                : isError
                  ? 'border-red-200 text-slate-900'
                  : 'border-indigo-200 text-slate-900'
            }`}
          >
            <span className="mt-0.5 shrink-0">
              {isSuccess ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : isError ? (
                <AlertCircle className="h-4 w-4 text-red-600" />
              ) : (
                <Info className="h-4 w-4 text-indigo-600" />
              )}
            </span>
            <p className="text-sm font-medium text-slate-800 flex-1 leading-snug">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-700 transition-colors p-0.5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

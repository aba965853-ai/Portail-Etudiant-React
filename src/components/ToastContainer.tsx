import type { ToastMessage } from '../data/types';
import { Icon } from './Icon';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 print:hidden flex flex-col gap-gutter-sm max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      aria-live="polite"
      aria-relevant="additions"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'success'
            ? 'bg-success-container text-on-success-container border-[#9AD3B0] dark:bg-[#0B4622] dark:text-[#D7F3E0] dark:border-[#1B6E3A]'
            : toast.tone === 'warning'
              ? 'bg-warning-container text-on-warning-container border-[#E9C98E] dark:bg-dark-secondary-container dark:text-dark-on-secondary-container dark:border-dark-secondary'
              : toast.tone === 'error'
                ? 'bg-light-error-container text-light-on-error-container border-[#E6ABA5] dark:bg-dark-error-container dark:text-dark-on-error-container dark:border-dark-error'
                : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface dark:border-dark-outline-variant';

        const iconName =
          toast.tone === 'success'
            ? 'check_circle'
            : toast.tone === 'warning'
              ? 'warning'
              : toast.tone === 'error'
                ? 'error'
                : 'info';

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto animate-surface-enter flex items-start gap-gutter-sm rounded-md border px-gutter-md py-gutter-sm shadow-sm ${toneClasses}`}
          >
            <Icon name={iconName} size={18} className="mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className="font-label text-label-lg leading-tight">{toast.title}</p>
              {toast.description && (
                <p className="font-body text-label-sm opacity-90 mt-0.5">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Fermer la notification"
              className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

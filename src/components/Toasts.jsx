import { dismissToast, toasts } from "../state/toasts.js";

export function Toasts() {
  return (
    <div
      aria-live="polite"
      class="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4"
    >
      {toasts.value.map(toast => (
        <div
          key={toast.id}
          role={toast.type === "error" ? "alert" : "status"}
          class={`pointer-events-auto flex max-w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm text-white shadow-lg ${
            toast.type === "error" ? "bg-red-700" : "bg-gray-900"
          }`}
        >
          <span class="min-w-0">{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                dismissToast(toast.id);
                toast.action.onClick();
              }}
              class="shrink-0 font-semibold underline underline-offset-2 hover:no-underline"
            >
              {toast.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

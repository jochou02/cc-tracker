import { dismissToast, toasts } from "../state/toasts.js";

export function Toasts() {
  return (
    <div
      aria-live="polite"
      class="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-4 sm:bottom-6"
    >
      {toasts.value.map(toast => (
        <div
          key={toast.id}
          role={toast.type === "error" ? "alert" : "status"}
          class={`pointer-events-auto flex max-w-full items-center gap-4 rounded-2xl px-4 py-3 text-[15px] text-white shadow-lg backdrop-blur-xl ${
            toast.type === "error" ? "bg-ios-red/95" : "bg-neutral-800/90"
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
              class={`shrink-0 font-semibold ${toast.type === "error" ? "text-white" : "text-[#0a84ff]"}`}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

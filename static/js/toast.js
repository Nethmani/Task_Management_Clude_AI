/**
 * toast.js – modern glassmorphic toast helper
 * Usage: showToast("Message", "success")
 * Types: success | danger | warning | info
 */
function showToast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const config = {
    success: { bg: "#22c55e", icon: "bi-check-circle-fill",      label: "Success" },
    danger:  { bg: "#ef4444", icon: "bi-exclamation-circle-fill", label: "Error"   },
    warning: { bg: "#f59e0b", icon: "bi-exclamation-triangle-fill",label: "Warning" },
    info:    { bg: "#6366f1", icon: "bi-info-circle-fill",         label: "Info"    },
  };
  const cfg = config[type] || config.info;
  const id  = "toast-" + Date.now();

  const html = `
    <div
      id="${id}"
      class="toast align-items-center border-0 shadow-lg"
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      style="
        background: rgba(255,255,255,0.92);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border-radius: 0.875rem !important;
        border-left: 4px solid ${cfg.bg} !important;
        min-width: 280px;
      "
    >
      <div class="d-flex align-items-center px-3 py-2 gap-2">
        <i class="bi ${cfg.icon} fs-5 flex-shrink-0" style="color:${cfg.bg};"></i>
        <div class="flex-grow-1">
          <div class="fw-bold" style="font-size:0.78rem;color:${cfg.bg};text-transform:uppercase;letter-spacing:.04em;">${cfg.label}</div>
          <div style="font-size:0.875rem;color:#1e1b4b;font-weight:500;">${message}</div>
        </div>
        <button
          type="button"
          class="btn-close btn-close ms-2 flex-shrink-0"
          data-bs-dismiss="toast"
          style="font-size:0.75rem;"
        ></button>
      </div>
    </div>`;

  container.insertAdjacentHTML("beforeend", html);
  const toastEl = document.getElementById(id);
  const toast   = new bootstrap.Toast(toastEl, { delay: 3800 });
  toast.show();
  toastEl.addEventListener("hidden.bs.toast", () => toastEl.remove());
}

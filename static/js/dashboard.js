/**
 * dashboard.js
 * Handles full CRUD for tasks via the REST API.
 * Depends on: toast.js (showToast helper)
 */
(function () {
  "use strict";

  /* ── State ──────────────────────────────────────────────────────────────── */
  let allTasks     = [];          // master copy from server
  let activeFilter = "";          // "" | "Pending" | "Done"
  let editingId    = null;        // null = create mode, number = edit mode

  /* ── DOM refs ───────────────────────────────────────────────────────────── */
  const taskList      = document.getElementById("taskList");
  const emptyState    = document.getElementById("emptyState");
  const loadingState  = document.getElementById("loadingState");
  const searchInput   = document.getElementById("searchInput");

  // Stats
  const statTotal     = document.getElementById("statTotal");
  const statPending   = document.getElementById("statPending");
  const statDone      = document.getElementById("statDone");

  // Filter buttons
  const filterBtns    = document.querySelectorAll(".filter-btn");

  // Task modal
  const taskModalEl   = document.getElementById("taskModal");
  const taskModal     = new bootstrap.Modal(taskModalEl);
  const taskModalLabel= document.getElementById("taskModalLabel");
  const taskIdInput   = document.getElementById("taskId");
  const taskTitle     = document.getElementById("taskTitle");
  const taskDesc      = document.getElementById("taskDesc");
  const taskStatus    = document.getElementById("taskStatus");
  const saveTaskBtn   = document.getElementById("saveTaskBtn");
  const saveBtnText   = document.getElementById("saveBtnText");
  const saveBtnSpinner= document.getElementById("saveBtnSpinner");
  const titleError    = document.getElementById("titleError");

  // Delete modal
  const deleteModalEl  = document.getElementById("deleteModal");
  const deleteModal    = new bootstrap.Modal(deleteModalEl);
  const deleteTaskTitle= document.getElementById("deleteTaskTitle");
  const confirmDeleteBtn= document.getElementById("confirmDeleteBtn");

  // Logout
  document.getElementById("logoutBtn").addEventListener("click", logout);

  // "New Task" button always opens modal in create mode
  document.getElementById("addTaskBtn").addEventListener("click", openCreateModal);

  /* ── Init ───────────────────────────────────────────────────────────────── */
  fetchTasks();

  /* ── Filter ─────────────────────────────────────────────────────────────── */
  filterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      filterBtns.forEach(b => {
        b.classList.remove("active", "btn-primary", "btn-warning", "btn-success");
        b.classList.add(
          b.dataset.status === "Pending" ? "btn-outline-warning"
          : b.dataset.status === "Done"  ? "btn-outline-success"
          : "btn-outline-primary"
        );
      });
      activeFilter = btn.dataset.status;
      btn.classList.remove("btn-outline-primary","btn-outline-warning","btn-outline-success");
      btn.classList.add(
        activeFilter === "Pending" ? "btn-warning"
        : activeFilter === "Done" ? "btn-success"
        : "btn-primary",
        "active"
      );
      renderTasks();
    });
  });

  /* ── Search ─────────────────────────────────────────────────────────────── */
  searchInput.addEventListener("input", renderTasks);

  /* ── API helpers ────────────────────────────────────────────────────────── */
  async function apiFetch(url, opts = {}) {
    try {
      const res  = await fetch(url, {
        ...opts,
        headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
      });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, status: res.status, data };
    } catch (err) {
      // Network-level error (offline, extension-blocked, etc.)
      console.error("apiFetch error:", err);
      return { ok: false, status: 0, data: { message: "Network error – please try again." } };
    }
  }

  /* ── Fetch all tasks ────────────────────────────────────────────────────── */
  async function fetchTasks() {
    loadingState.classList.remove("d-none");
    taskList.innerHTML = "";
    emptyState.classList.add("d-none");

    const { ok, data, status } = await apiFetch("/api/tasks");
    loadingState.classList.add("d-none");

    if (status === 401) { window.location.href = "/login"; return; }
    if (!ok) { showToast("Failed to load tasks.", "danger"); return; }

    allTasks = data.tasks || [];
    updateStats();
    renderTasks();
  }

  /* ── Render (filter + search) ───────────────────────────────────────────── */
  function renderTasks() {
    const query = searchInput.value.toLowerCase().trim();

    const visible = allTasks.filter(t => {
      const matchFilter = !activeFilter || t.status === activeFilter;
      const matchSearch = !query
        || t.title.toLowerCase().includes(query)
        || (t.description || "").toLowerCase().includes(query);
      return matchFilter && matchSearch;
    });

    taskList.innerHTML = "";

    if (visible.length === 0) {
      emptyState.classList.remove("d-none");
      return;
    }
    emptyState.classList.add("d-none");

    // Staggered entrance: each card gets a delay proportional to its index
    visible.forEach((task, idx) => {
      const col = buildCard(task);
      // Inline animation-delay for the stagger effect (CSS handles the keyframe)
      const card = col.querySelector(".task-card");
      if (card) card.style.animationDelay = `${idx * 60}ms`;
      taskList.appendChild(col);
    });
  }

  /* ── Build card ─────────────────────────────────────────────────────────── */
  function buildCard(task) {
    const col  = document.createElement("div");
    col.className = "col-12 col-sm-6 col-lg-4";

    const isDone    = task.status === "Done";
    const badgeCls  = isDone ? "badge-done"    : "badge-pending";
    const badgeIcon = isDone ? "bi-check-circle-fill" : "bi-hourglass-split";
    const date = new Date(task.created_at).toLocaleDateString(undefined, {
      year: "numeric", month: "short", day: "numeric",
    });

    col.innerHTML = `
      <div class="card task-card h-100">
        <div class="card-body d-flex flex-column gap-2 p-3">

          <!-- Title + badge -->
          <div class="d-flex align-items-start justify-content-between gap-2">
            <h5 class="card-title mb-0 flex-grow-1" title="${escHtml(task.title)}">
              ${escHtml(task.title)}
            </h5>
            <span class="badge rounded-pill ${badgeCls} text-nowrap px-2 py-1">
              <i class="bi ${badgeIcon} me-1"></i>${task.status}
            </span>
          </div>

          <!-- Description -->
          <p class="card-text mb-0">
            ${task.description
              ? escHtml(task.description)
              : '<span class="fst-italic" style="color:#a5b4fc;">No description</span>'}
          </p>

          <!-- Footer: date + actions -->
          <div class="mt-auto d-flex align-items-center justify-content-between pt-2"
               style="border-top:1px solid rgba(99,102,241,0.12);">
            <small style="color:#94a3b8;font-size:0.78rem;">
              <i class="bi bi-calendar3 me-1" style="color:var(--tm-indigo-light);"></i>${date}
            </small>
            <div class="d-flex gap-1">
              <button
                class="btn btn-sm btn-outline-secondary rounded-2"
                title="Edit task"
                onclick="window.__editTask(${task.id})"
              ><i class="bi bi-pencil"></i></button>
              <button
                class="btn btn-sm btn-outline-danger rounded-2"
                title="Delete task"
                onclick="window.__deleteTask(${task.id}, '${escHtml(task.title)}')"
              ><i class="bi bi-trash"></i></button>
            </div>
          </div>

        </div>
      </div>`;
    return col;
  }

  /* ── Update stats counters ──────────────────────────────────────────────── */
  function updateStats() {
    const total   = allTasks.length;
    const pending = allTasks.filter(t => t.status === "Pending").length;
    const done    = allTasks.filter(t => t.status === "Done").length;

    animateCount(statTotal,   total);
    animateCount(statPending, pending);
    animateCount(statDone,    done);
  }

  /** Counts up from the element's current text to `target` over ~400 ms. */
  function animateCount(el, target) {
    const start  = parseInt(el.textContent, 10) || 0;
    const diff   = target - start;
    const dur    = 400;
    const fps    = 40;
    const steps  = Math.max(1, Math.round(dur / (1000 / fps)));
    let   step   = 0;
    const timer  = setInterval(() => {
      step++;
      el.textContent = Math.round(start + diff * (step / steps));
      if (step >= steps) clearInterval(timer);
    }, 1000 / fps);
  }

  /* ── Open create modal ──────────────────────────────────────────────────── */
  function openCreateModal() {
    editingId = null;
    taskModalLabel.innerHTML = '<i class="bi bi-plus-circle-fill me-2" style="color:var(--tm-indigo);"></i>New Task';
    saveBtnText.textContent  = "Save Task";
    taskIdInput.value   = "";
    taskTitle.value     = "";
    taskDesc.value      = "";
    taskStatus.value    = "Pending";
    taskTitle.classList.remove("is-invalid");
    titleError.textContent = "";
    taskModal.show();
  }

  /* ── Open edit modal ────────────────────────────────────────────────────── */
  window.__editTask = function (id) {
    const task = allTasks.find(t => t.id === id);
    if (!task) return;
    editingId = id;
    taskModalLabel.innerHTML = '<i class="bi bi-pencil-square me-2" style="color:var(--tm-indigo);"></i>Edit Task';
    saveBtnText.textContent  = "Update Task";
    taskIdInput.value   = id;
    taskTitle.value     = task.title;
    taskDesc.value      = task.description || "";
    taskStatus.value    = task.status;
    taskTitle.classList.remove("is-invalid");
    titleError.textContent = "";
    taskModal.show();
  };

  /* ── Save (create or update) ────────────────────────────────────────────── */
  saveTaskBtn.addEventListener("click", async () => {
    const title = taskTitle.value.trim();
    if (!title) {
      taskTitle.classList.add("is-invalid");
      titleError.textContent = "Title is required.";
      taskTitle.focus();
      return;
    }
    taskTitle.classList.remove("is-invalid");

    saveTaskBtn.disabled = true;
    saveBtnSpinner.classList.remove("d-none");

    try {
      const payload = {
        title,
        description: taskDesc.value.trim(),
        status: taskStatus.value,
      };

      const isEdit = editingId !== null;
      const { ok, status, data } = await apiFetch(
        isEdit ? `/api/tasks/${editingId}` : "/api/tasks",
        { method: isEdit ? "PUT" : "POST", body: JSON.stringify(payload) }
      );

      if (status === 0) {
        // Network-level failure returned by our safe apiFetch wrapper
        showToast(data.message || "Network error – please try again.", "danger");
      } else if (ok) {
        taskModal.hide();
        showToast(isEdit ? "Task updated!" : "Task created!", "success");
        await fetchTasks();
      } else if (data.errors) {
        if (data.errors.title) {
          taskTitle.classList.add("is-invalid");
          titleError.textContent = data.errors.title;
        }
        showToast("Please fix the errors.", "warning");
      } else {
        showToast(data.message || "Something went wrong.", "danger");
      }
    } catch (err) {
      console.error("Save task error:", err);
      showToast("Unexpected error – please try again.", "danger");
    } finally {
      // Always restore the button, even if something threw unexpectedly
      saveTaskBtn.disabled = false;
      saveBtnSpinner.classList.add("d-none");
    }
  });

  // Also allow Enter key in title field to submit
  taskTitle.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); saveTaskBtn.click(); }
  });

  /* ── Open delete confirmation ───────────────────────────────────────────── */
  let pendingDeleteId = null;
  window.__deleteTask = function (id, title) {
    pendingDeleteId = id;
    deleteTaskTitle.textContent = title;
    deleteModal.show();
  };

  confirmDeleteBtn.addEventListener("click", async () => {
    if (pendingDeleteId === null) return;
    confirmDeleteBtn.disabled = true;
    confirmDeleteBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Deleting…';

    try {
      const { ok, status, data } = await apiFetch(`/api/tasks/${pendingDeleteId}`, { method: "DELETE" });
      deleteModal.hide();

      if (status === 0) {
        showToast(data.message || "Network error – please try again.", "danger");
      } else if (ok) {
        showToast("Task deleted.", "success");
        await fetchTasks();
      } else {
        showToast(data.message || "Delete failed.", "danger");
      }
    } catch (err) {
      console.error("Delete task error:", err);
      showToast("Unexpected error – please try again.", "danger");
      deleteModal.hide();
    } finally {
      confirmDeleteBtn.disabled = false;
      confirmDeleteBtn.innerHTML = '<i class="bi bi-trash me-1"></i>Delete';
      pendingDeleteId = null;
    }
  });

  /* ── Logout ─────────────────────────────────────────────────────────────── */
  async function logout() {
    await apiFetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  /* ── Utility ────────────────────────────────────────────────────────────── */
  function escHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
})();

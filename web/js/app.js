// DevHive shared helpers: loaded by every page.

const TOKEN_KEY = "devhive_token";
let currentUser = null;

// ---------- small helpers ----------

// Escape text before putting it into innerHTML (prevents XSS).
function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Only allow http(s) links (blocks "javascript:" URLs in user profiles).
function safeUrl(url) {
  return /^https?:\/\//i.test(url || "") ? esc(url) : "#";
}

// Read a value from the URL, e.g. qs("id") on job.html?id=3 -> "3"
function qs(name) {
  return new URLSearchParams(location.search).get(name);
}

function money(n) {
  return "$" + Number(n).toLocaleString("en-US");
}

function stars(rating) {
  const full = Math.round(rating || 0);
  return '<span class="stars">' + "★".repeat(full) + '<span class="off">' + "★".repeat(5 - full) + "</span></span>";
}

function ratingText(avg, count) {
  if (avg == null) return '<span class="text-muted small">No reviews yet</span>';
  return `${stars(avg)} <strong>${avg.toFixed(1)}</strong> <span class="text-muted small">(${count})</span>`;
}

// Round circle with the person's initials
function avatar(name, big = false) {
  const initials = String(name || "?")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return `<span class="avatar${big ? " big" : ""}">${esc(initials)}</span>`;
}

const STATUS = {
  pending: ["warning", "Pending"],
  accepted: ["primary", "In progress"],
  completed: ["success", "Completed"],
  rejected: ["danger", "Declined"],
  cancelled: ["secondary", "Cancelled"],
};

function statusBadge(status) {
  const [color, label] = STATUS[status] || ["secondary", status];
  return `<span class="badge text-bg-${color}">${label}</span>`;
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatTime(iso) {
  return new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function showError(elementId, message) {
  document.getElementById(elementId).innerHTML = message
    ? `<div class="alert alert-danger py-2">${esc(message)}</div>`
    : "";
}

// ---------- API ----------

// Call the backend. Throws an Error with a readable message on failure.
async function api(path, method = "GET", body) {
  const headers = {};
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers["Authorization"] = "Bearer " + token;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    let msg = data && data.detail;
    if (Array.isArray(msg)) {
      // FastAPI validation errors -> "password: String should have at least 6 characters"
      msg = msg.map((e) => `${e.loc[e.loc.length - 1]}: ${e.msg}`).join(", ");
    }
    const err = new Error(msg || "Something went wrong");
    err.status = res.status;
    throw err;
  }
  return data;
}

// ---------- auth ----------

async function getMe() {
  if (!localStorage.getItem(TOKEN_KEY)) return null;
  try {
    return await api("/auth/me");
  } catch (e) {
    localStorage.removeItem(TOKEN_KEY); // expired token or banned user
    return null;
  }
}

function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function logout() {
  localStorage.removeItem(TOKEN_KEY);
  location.href = "index.html";
}

// ---------- navbar ----------

function renderNavbar() {
  const u = currentUser;
  let right;
  if (u) {
    right = `
      <li class="nav-item"><a class="nav-link" href="dashboard.html">Dashboard</a></li>
      ${u.role === "admin" ? '<li class="nav-item"><a class="nav-link" href="admin.html">Admin</a></li>' : ""}
      <li class="nav-item"><a class="nav-link" href="profile.html">${esc(u.name)}
        <span class="badge text-bg-light">${u.role}</span></a></li>
      <li class="nav-item"><a class="nav-link" href="#" onclick="logout()">Log out</a></li>`;
  } else {
    right = `
      <li class="nav-item"><a class="nav-link" href="login.html">Log in</a></li>
      <li class="nav-item"><a class="btn btn-warning btn-sm ms-lg-2 mt-1" href="signup.html">Sign up</a></li>`;
  }

  document.getElementById("nav").innerHTML = `
    <nav class="navbar navbar-expand-lg navbar-dark bg-dark mb-4">
      <div class="container">
        <a class="navbar-brand fw-bold" href="index.html">Dev<span class="text-warning">Hive</span></a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="menu">
          <ul class="navbar-nav me-auto">
            <li class="nav-item"><a class="nav-link" href="index.html">Find developers</a></li>
          </ul>
          <ul class="navbar-nav">${right}</ul>
        </div>
      </div>
    </nav>`;
}

// Every page calls this first. If `role` is given, the page needs a login (and that role).
async function startPage(options = {}) {
  currentUser = await getMe();
  renderNavbar();

  if (options.login && !currentUser) {
    location.href = "login.html";
    return null;
  }
  if (options.role && currentUser && currentUser.role !== options.role) {
    document.getElementById("page").innerHTML =
      '<div class="alert alert-warning">Your account type cannot open this page.</div>';
    return null;
  }
  return currentUser;
}

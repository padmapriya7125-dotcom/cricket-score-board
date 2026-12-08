// The API key is NOT here. "/api" is handled by functions/api.js on Cloudflare,
// which reads the key from the Cloudflare variable CRICKET_API_KEY.
var API_URL = "/api";

var apiMatches = [];
var user = null;

// ---------- sample matches (shown if the API fails or returns nothing) ----------
var SAMPLE = [
  { id: "s1", name: "India vs Australia, 2nd T20I", type: "T20", status: "Live", result: "India need 24 runs in 18 balls", venue: "Wankhede Stadium, Mumbai",
    scores: [{ team: "Australia", text: "174/9", extra: "20 ov" }, { team: "India", text: "151/4", extra: "17.0 ov" }] },
  { id: "s2", name: "England vs South Africa, 1st ODI", type: "ODI", status: "Live", result: "Match in progress", venue: "Lord's, London",
    scores: [{ team: "England", text: "276/8", extra: "50 ov" }, { team: "South Africa", text: "112/3", extra: "21.4 ov" }] },
  { id: "s3", name: "Pakistan vs New Zealand, 3rd Test", type: "TEST", status: "Completed", result: "Pakistan won by 6 wickets", venue: "National Stadium, Karachi",
    scores: [{ team: "New Zealand", text: "204/10", extra: "71 ov" }, { team: "Pakistan", text: "208/4", extra: "52 ov" }] },
  { id: "s4", name: "Sri Lanka vs Bangladesh, 1st T20I", type: "T20", status: "Upcoming", result: "Match not started", venue: "R. Premadasa Stadium, Colombo", scores: [] }
];

// ---------- helpers ----------
function get(key) { return JSON.parse(localStorage.getItem(key)) || []; }
function set(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
function $(id) { return document.getElementById(id); }
function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function toast(msg) {
  $("toast").innerText = msg;
  $("toast").classList.add("show");
  setTimeout(function () { $("toast").classList.remove("show"); }, 2000);
}
function openDialog(id) { $(id).showModal(); }
function closeDialog(id) { $(id).close(); }

// ---------- DEMO ACCOUNTS (created the first time the site opens) ----------
if (get("users").length == 0) {
  set("users", [
    { name: "Demo Admin", email: "admin@demo.com", pass: "admin123", role: "admin", team: "India" },
    { name: "Demo User", email: "user@demo.com", pass: "user123", role: "user", team: "" }
  ]);
}

// ---------- FETCH MATCHES ----------
function getMatches() {
  $("info").innerText = "Loading matches...";
  fetch(API_URL)
    .then(function (res) { return res.json(); })
    .then(function (data) {
      if (data.status != "success") {
        apiMatches = SAMPLE;
        $("info").innerText = "API message: " + data.reason + " (showing sample matches)";
      } else if (!data.data || data.data.length == 0) {
        apiMatches = SAMPLE;
        $("info").innerText = "No live data right now (showing sample matches)";
      } else {
        apiMatches = data.data.map(convert);
        $("info").innerText = "Live data. Updated at " + new Date().toLocaleTimeString();
      }
      showMatches();
    })
    .catch(function () {
      apiMatches = SAMPLE;
      $("info").innerText = "Could not reach the API (showing sample matches)";
      showMatches();
    });
}

function convert(m) {
  var status = "Upcoming";
  if (m.matchEnded) status = "Completed";
  else if (m.matchStarted) status = "Live";
  var scores = [];
  if (m.score) {
    m.score.forEach(function (s) {
      scores.push({ team: String(s.inning).replace(/\s*Inning\s*\d+/i, ""), text: s.r + "/" + s.w, extra: s.o + " ov" });
    });
  }
  return { id: m.id, name: m.name, type: (m.matchType || "").toUpperCase(), status: status,
           result: m.status, venue: m.venue || "Venue to be confirmed", scores: scores };
}

// ---------- SHOW MATCHES (dashboard + search + filter) ----------
function manualMatches() {
  return get("manual").map(function (m) {
    var scores = [];
    if (m.status != "Upcoming") scores = [{ team: m.a, text: m.sa, extra: "" }, { team: m.b, text: m.sb, extra: "" }];
    return { id: m.id, name: m.a + " vs " + m.b, type: "MANUAL", status: m.status,
             result: "Added by admin", venue: m.venue || "Venue to be confirmed", scores: scores };
  });
}
function allMatches() { return manualMatches().concat(apiMatches); }

function showMatches() {
  var list = allMatches();
  var text = $("search").value.toLowerCase();
  var filter = $("filter").value;

  var live = 0, up = 0, done = 0;
  list.forEach(function (m) {
    if (m.status == "Live") live++;
    if (m.status == "Upcoming") up++;
    if (m.status == "Completed") done++;
  });
  $("stats").innerHTML =
    "<div class='stat'><b>" + list.length + "</b><span>Total</span></div>" +
    "<div class='stat live'><b>" + live + "</b><span>Live now</span></div>" +
    "<div class='stat'><b>" + up + "</b><span>Upcoming</span></div>" +
    "<div class='stat'><b>" + done + "</b><span>Completed</span></div>";

  var html = "";
  list.forEach(function (m) {
    if (filter != "all" && m.status != filter) return;
    if ((m.name + " " + m.venue).toLowerCase().indexOf(text) == -1) return;

    var scoreHtml = "";
    m.scores.forEach(function (s) {
      scoreHtml += "<div class='team-score'><span>" + esc(s.team) + "</span><span>" + esc(s.text) +
                   " <small>" + esc(s.extra) + "</small></span></div>";
    });
    html += "<div class='card is-" + m.status.toLowerCase() + "'>" +
      "<div class='card-top'><span class='badge " + m.status + "'>" + m.status + "</span>" +
      "<span class='type'>" + esc(m.type) + "</span></div>" +
      "<h4>" + esc(m.name) + "</h4>" + scoreHtml +
      "<div class='result'>" + esc(m.result) + "</div>" +
      "<div class='venue'>" + esc(m.venue) + "</div>" +
      "<button class='btn small outline-dark' onclick=\"addWatch('" + esc(m.id) + "')\">&#9733; Add to watchlist</button>" +
      "</div>";
  });
  if (html == "") html = "<p>No matches found. Clear the search or filter.</p>";
  $("matches").innerHTML = html;
}

// ---------- LOGIN / REGISTER ----------
function showTab(tab) {
  $("loginPane").hidden = tab != "login";
  $("registerPane").hidden = tab != "register";
  $("tabLogin").className = tab == "login" ? "on" : "";
  $("tabReg").className = tab == "register" ? "on" : "";
}

function register() {
  var name = $("regName").value.trim();
  var email = $("regEmail").value.trim().toLowerCase();
  var pass = $("regPass").value;
  var msg = $("regMsg");

  if (name.length < 2) { msg.innerText = "Enter your full name."; return; }
  if (email.indexOf("@") == -1 || email.indexOf(".") == -1) { msg.innerText = "Enter a valid email."; return; }
  if (pass.length < 6) { msg.innerText = "Password must be at least 6 characters."; return; }

  var users = get("users");
  for (var i = 0; i < users.length; i++) {
    if (users[i].email == email) { msg.innerText = "Email already registered."; return; }
  }
  var u = { name: name, email: email, pass: pass, role: "user", team: "" };
  users.push(u);
  set("users", users);
  msg.innerText = "";
  startSession(u);
  toast("Account created. Welcome!");
}

function login() {
  var email = $("logEmail").value.trim().toLowerCase();
  var pass = $("logPass").value;
  var users = get("users");
  for (var i = 0; i < users.length; i++) {
    if (users[i].email == email && users[i].pass == pass) {
      $("logMsg").innerText = "";
      startSession(users[i]);
      return;
    }
  }
  $("logMsg").innerText = "Wrong email or password.";
}

function demoLogin(type) {
  var email = type == "admin" ? "admin@demo.com" : "user@demo.com";
  var found = get("users").filter(function (u) { return u.email == email; })[0];
  if (!found) { $("logMsg").innerText = "Demo account was deleted. Register a new one."; return; }
  startSession(found);
}

function startSession(u) {
  user = u;
  localStorage.setItem("loggedIn", u.email);
  closeDialog("authDlg");
  updateScreen();
  toast("Logged in as " + u.name);
}

function logout() {
  user = null;
  localStorage.removeItem("loggedIn");
  updateScreen();
}

function updateScreen() {
  var on = user != null;
  $("btnLogin").hidden = on;
  $("btnProfile").hidden = !on;
  $("btnLogout").hidden = !on;
  $("btnAdmin").hidden = !(on && user.role == "admin");
  $("watchBox").hidden = !on;
  $("hello").innerText = on ? "Hi, " + user.name.split(" ")[0] + " (" + user.role + ")" : "";
  if (on) showWatch();
  showMatches();
}

// ---------- PROFILE ----------
function openProfile() {
  $("profName").value = user.name;
  $("profEmail").value = user.email;
  $("profTeam").value = user.team || "";
  $("profMsg").innerText = "";
  openDialog("profDlg");
}
function saveProfile() {
  var name = $("profName").value.trim();
  if (name.length < 2) { $("profMsg").innerText = "Enter your full name."; return; }
  var users = get("users");
  for (var i = 0; i < users.length; i++) {
    if (users[i].email == user.email) {
      users[i].name = name;
      users[i].team = $("profTeam").value.trim();
      user = users[i];
    }
  }
  set("users", users);
  closeDialog("profDlg");
  updateScreen();
  toast("Profile updated");
}

// ---------- WATCHLIST (Create, Read, Update, Delete) ----------
function addWatch(id) {
  if (!user) { toast("Please login to save matches"); openDialog("authDlg"); return; }
  var list = get("watch_" + user.email);
  for (var i = 0; i < list.length; i++) {
    if (list[i].id == id) { toast("Already in your watchlist"); return; }
  }
  var match = allMatches().filter(function (m) { return m.id == id; })[0];
  list.push({ id: id, name: match.name, note: "" });
  set("watch_" + user.email, list);
  showWatch();
  toast("Added to watchlist");
}

function showWatch() {
  var list = get("watch_" + user.email);
  var html = "";
  list.forEach(function (w, i) {
    html += "<div class='item'><b>" + esc(w.name) + "</b>" +
      "<input id='note" + i + "' value=\"" + esc(w.note) + "\" placeholder='Add a note'>" +
      "<div class='row'><button class='btn small' onclick='saveNote(" + i + ")'>Save note</button>" +
      "<button class='btn small red' onclick='removeWatch(" + i + ")'>Delete</button></div></div>";
  });
  if (html == "") html = "<p>Nothing saved yet. Click \"Add to watchlist\" on a match.</p>";
  $("watchlist").innerHTML = html;
}
function saveNote(i) {
  var list = get("watch_" + user.email);
  list[i].note = $("note" + i).value.trim();
  set("watch_" + user.email, list);
  toast("Note saved");
}
function removeWatch(i) {
  var list = get("watch_" + user.email);
  list.splice(i, 1);
  set("watch_" + user.email, list);
  showWatch();
}

// ---------- ADMIN ----------
function openAdmin() {
  clearAdminForm();
  showAdminLists();
  openDialog("adminDlg");
}
function clearAdminForm() {
  ["mId", "mA", "mB", "mSA", "mSB", "mV"].forEach(function (id) { $(id).value = ""; });
  $("mS").value = "Live";
  $("mMsg").innerText = "";
}
function saveManual() {
  var a = $("mA").value.trim(), b = $("mB").value.trim();
  if (a == "" || b == "") { $("mMsg").innerText = "Enter both team names."; return; }
  if (a.toLowerCase() == b.toLowerCase()) { $("mMsg").innerText = "Teams must be different."; return; }

  var m = { id: $("mId").value || "m" + Date.now(), a: a, b: b, sa: $("mSA").value.trim(),
            sb: $("mSB").value.trim(), venue: $("mV").value.trim(), status: $("mS").value };
  var list = get("manual");
  var found = false;
  for (var i = 0; i < list.length; i++) {
    if (list[i].id == m.id) { list[i] = m; found = true; }
  }
  if (!found) list.push(m);
  set("manual", list);
  clearAdminForm();
  showAdminLists();
  showMatches();
  toast("Match saved");
}
function editManual(id) {
  var m = get("manual").filter(function (x) { return x.id == id; })[0];
  $("mId").value = m.id; $("mA").value = m.a; $("mB").value = m.b;
  $("mSA").value = m.sa; $("mSB").value = m.sb; $("mV").value = m.venue; $("mS").value = m.status;
}
function deleteManual(id) {
  set("manual", get("manual").filter(function (x) { return x.id != id; }));
  showAdminLists();
  showMatches();
}
function deleteUser(email) {
  if (!confirm("Delete this user?")) return;
  set("users", get("users").filter(function (u) { return u.email != email; }));
  localStorage.removeItem("watch_" + email);
  showAdminLists();
}
function showAdminLists() {
  var html = "";
  get("manual").forEach(function (m) {
    html += "<div class='item'><b>" + esc(m.a) + " vs " + esc(m.b) + "</b> (" + m.status + ")" +
      "<div class='row'><button class='btn small' onclick=\"editManual('" + m.id + "')\">Edit</button>" +
      "<button class='btn small red' onclick=\"deleteManual('" + m.id + "')\">Delete</button></div></div>";
  });
  $("manualList").innerHTML = html || "<p>No manual matches yet.</p>";

  html = "";
  get("users").forEach(function (u) {
    html += "<div class='item'><b>" + esc(u.name) + "</b> &middot; " + esc(u.email) + " &middot; " + u.role;
    if (u.email != user.email) {
      html += "<div class='row'><button class='btn small red' onclick=\"deleteUser('" + esc(u.email) + "')\">Delete user</button></div>";
    }
    html += "</div>";
  });
  $("userList").innerHTML = html;
}

// ---------- START ----------
var savedEmail = localStorage.getItem("loggedIn");
if (savedEmail) {
  get("users").forEach(function (u) { if (u.email == savedEmail) user = u; });
}
updateScreen();
getMatches();
setInterval(getMatches, 300000); // refresh every 5 minutes (saves the free API limit)

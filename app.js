(function () {
"use strict";
var C = window.Core, $ = function (id) { return document.getElementById(id); };
var COLORS = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return "var(--f" + i + ")"; }); // finger colors live in style.css per theme
var FNAMES = ["Left pinky", "Left ring", "Left middle", "Left index", "Right index", "Right middle", "Right ring", "Right pinky", "Thumbs"];
var NEXT_SITES = [["Monkeytype", "https://monkeytype.com", "clean, popular speed tests"], ["Keybr", "https://www.keybr.com", "adapts to your weak letters"], ["TypingClub", "https://www.typingclub.com", "more structured lessons"], ["Typing.com", "https://www.typing.com", "free courses and games"], ["10FastFingers", "https://10fastfingers.com", "quick tests and rankings"], ["Nitro Type", "https://www.nitrotype.com", "race other typists"]];
var ROWS = ["1234567890-=", "qwertyuiop", "asdfghjkl;'", "zxcvbnm,./"], OFFS = [0, 1.5, 1.9, 0];

// ---- progress storage ---------------------------------------------------------
var loadInfo = {}, prog = (function () { var raw = null; try { raw = JSON.parse(localStorage.getItem("typingclass2")); } catch (e) { loadInfo.bad = true; } return C.sanitize(raw, loadInfo); })();
var storeMsg = loadInfo.bad || loadInfo.dropped ? "Some of your saved progress could not be read, so that part was reset." : "";
function save() { try { localStorage.setItem("typingclass2", JSON.stringify(prog)); } catch (e) { storeMsg = "Progress will not be saved in this browser (storage is blocked or full)."; showStoreMsg(); } }
function showStoreMsg() { $("storenote").textContent = storeMsg; $("storenote").classList.toggle("hidden", !storeMsg); }
function unlocked(i) { return prog.all || i === 0 || !!prog.stars[i - 1]; }

// ---- look and feel (own storage key so Reset progress keeps accessibility choices) ----
var look = (function () { try { return C.sanitizeSettings(JSON.parse(localStorage.getItem("typingclass-settings"))); } catch (e) { return C.sanitizeSettings(); } })();
function applyLook() {
  var r = document.documentElement;
  look.theme === "auto" ? r.removeAttribute("data-theme") : r.setAttribute("data-theme", look.theme);
  r.setAttribute("data-size", look.size); look.motion ? r.setAttribute("data-motion", "reduced") : r.removeAttribute("data-motion");
  $("theme").value = look.theme; $("size").value = look.size; $("motion").checked = look.motion;
}
function lookChanged() { look = C.sanitizeSettings({theme: $("theme").value, size: $("size").value, motion: $("motion").checked}); applyLook(); try { localStorage.setItem("typingclass-settings", JSON.stringify(look)); } catch (e) {} }
["theme", "size", "motion"].forEach(function (id) { $(id).onchange = lookChanged; });
applyLook();

// ---- views ---------------------------------------------------------------------
var booted = false, HEAD = {menu: "h1", stats: "stl", settings: "setl", intro: "itl", play: "text"}, NAVOF = {menu: "navlessons", intro: "navlessons", play: "navlessons", stats: "statsbtn", settings: "navsettings"};
function show(id) {
  ["menu", "stats", "settings", "intro", "play"].forEach(function (v) { $(v).classList.toggle("hidden", v !== id); }); window.scrollTo(0, 0);
  Object.keys(NAVOF).forEach(function (v) { var b = $(NAVOF[v]); if (v === id) b.setAttribute("aria-current", "page"); }); ["navlessons", "statsbtn", "navsettings"].forEach(function (b) { if (b !== NAVOF[id]) $(b).removeAttribute("aria-current"); });
  var h = HEAD[id] === "h1" ? document.querySelector("h1") : $(HEAD[id]); if (booted && h) h.focus({preventScroll: true}); // keyboard and screen reader users land at the top of the new view
}
var cur = null, timer = null, idleTimer = null, view = "menu", pending = null, caps = false;

function renderMenu() {
  view = "menu"; cur = null; clearInterval(timer); clearTimeout(idleTimer); show("menu"); showStoreMsg();
  var done = Object.keys(prog.stars).length, best = 0; for (var k in prog.best) best = Math.max(best, prog.best[k]);
  $("summary").textContent = done + " of " + C.LESSONS.length + " lessons complete" + (best ? " · best " + best + " WPM" : "");
  var h = "", firstRun = !done && !prog.all, nx = C.nextLesson(prog, C.LESSONS);
  C.UNITS.forEach(function (u, ui) {
    var ls = C.LESSONS.filter(function (L) { return L.unit === ui; }), n = ls.filter(function (L) { return prog.stars[L.idx]; }).length, open = ls.some(function (L) { return unlocked(L.idx); });
    h += (open ? '<div class="unit">' : '<details class="unit locked"><summary>🔒 Unit ' + (ui + 1) + ": " + u.name + " (locked: finish Unit " + ui + " first)</summary>") +
      (open ? "<h2>Unit " + (ui + 1) + ": " + u.name + "<span>" + u.blurb + '</span></h2><p class="uprog"><span class="bar"><i style="width:' + Math.round(100 * n / ls.length) + '%"></i></span> ' + n + "/" + ls.length + " done</p>" : "") + '<div class="lessons">';
    ls.forEach(function (L) {
      var s = prog.stars[L.idx] || 0, ok = unlocked(L.idx), name = L.id + " " + L.title;
      h += '<button class="lesson" data-i="' + L.idx + '" aria-label="' + name + (ok ? ", " + s + " of 3 stars" : ', locked. Finish the lesson before it to open this one.') + '"' + (ok ? "" : " disabled") + "><b>" + (ok ? "" : "🔒 ") + name + '</b><span class="stars" aria-hidden="true">' + "★".repeat(s) + "☆".repeat(3 - s) + "</span></button>";
    });
    h += "</div>" + (open ? "</div>" : "</details>");
  });
  $("units").innerHTML = h;
  $("units").classList.toggle("hidden", firstRun); $("welcome").classList.toggle("hidden", !firstRun);
  if (firstRun) drawHands();
  var hero = $("nexthero"); hero.classList.toggle("hidden", firstRun || !nx);
  if (nx && !firstRun) hero.innerHTML = '<p class="dim" style="margin:0">Next up</p><h2>Lesson ' + nx.id + ": " + nx.title + '</h2><p style="margin:0 0 12px">About ' + (nx.mode === "timed" ? 1 : 2) + ' to 4 minutes. Take your time.</p><button class="btn big" id="herogo">Continue</button>';
  if ($("herogo")) $("herogo").onclick = function () { openLesson(nx); };
  $("nokb").classList.toggle("hidden", !noKeyboard());
  drawCity();
  var g = $("grad"), gradIdx = C.LESSONS.length - 1;
  var showGrad = prog.stars[gradIdx] || location.hash === "#graduation"; // the hash lets anyone preview it
  g.classList.toggle("hidden", !showGrad);
  if (showGrad) g.innerHTML = graduationHtml();
  var w = C.weakKeys(prog.keys); $("weaknote").textContent = w ? " Your trouble keys: " + w.split("").join(" ") + ". These are keys you often mistype. The button makes a short drill of just them." : " I keep track of keys you mistype. Finish a few lessons and they will show up here.";
}
function noKeyboard() { return !!(window.matchMedia && matchMedia("(pointer:coarse)").matches && !matchMedia("(any-pointer:fine)").matches); }
function drawHands() { // 8 fingers on the home row, colored like the on-screen keyboard
  var keys = "ASDFJKL;", len = [34, 44, 50, 46, 46, 50, 44, 34], h = "";
  keys.split("").forEach(function (k, i) {
    var x = 20 + i * 36 + (i > 3 ? 36 : 0), top = 20 + (50 - len[i]);
    h += '<rect x="' + x + '" y="' + top + '" width="28" height="' + (80 - top) + '" rx="13" style="fill:' + COLORS[i] + '"/><text x="' + (x + 14) + '" y="72" text-anchor="middle" style="font:700 15px ui-monospace,monospace;fill:var(--onkey)">' + k + "</text>";
  });
  $("hands").innerHTML = h + '<text x="90" y="102" text-anchor="middle" class="hl">left hand</text><text x="250" y="102" text-anchor="middle" class="hl">right hand</text>';
}
function graduationHtml() {
  return "<h2>🎓 You graduated!</h2><p>You can type with all ten fingers. Now go test your skills out in the wild. These sites are great for building speed:</p><div class='links'>" +
    NEXT_SITES.map(function (s) { return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + s[0] + "</a> <span class='dim'>" + s[2] + "</span><br>"; }).join("") + "</div>";
}
function drawCity() {
  var svg = $("city"), h = '<rect x="0" y="92" width="656" height="4" style="fill:var(--line)"/>', n = 0;
  C.LESSONS.forEach(function (L) {
    var f = prog.city[L.idx]; if (!f) return; n++;
    var ht = 8 + f * 3, x = 6 + L.idx * 15.8, hue = (L.idx * 47) % 360;
    h += '<rect x="' + x + '" y="' + (92 - ht) + '" width="12" height="' + ht + '" fill="hsl(' + hue + ',40%,42%)"/>';
    for (var y = 92 - ht + 4; y < 88; y += 7) h += '<rect x="' + (x + 2) + '" y="' + y + '" width="3" height="3" style="fill:var(--window)" opacity=".8"/><rect x="' + (x + 7) + '" y="' + y + '" width="3" height="3" style="fill:var(--window2)" opacity=".7"/>';
  });
  svg.innerHTML = h;
  $("citycap").textContent = n ? "Your city: every lesson you finish adds a building, as tall as you built it." : "Your city is empty. Finish a lesson to build your first building.";
}

// ---- keyboard ------------------------------------------------------------------
function bases(chars) { var o = {}, sh = {}; chars.split("").forEach(function (c) { if (c === " ") { o[" "] = 1; return; } var b = C.baseOf(c); o[b.base] = 1; if (b.shift) sh[C.fingerFor(c).shift] = 1; }); return {k: o, s: sh}; }
function drawKb(el, lesson) {
  var al = bases(lesson.allowed), nw = bases(lesson.nw), h = '<div class="kb">';
  function key(c, extra) { var f = C.fingerFor(c).f, cls = "key" + (extra || ""); if (!al.k[c]) cls += " dim"; if (nw.k[c]) cls += " new"; return '<div class="' + cls + '" data-k="' + c + '" style="--f:' + COLORS[f] + '">' + c.toUpperCase() + "</div>"; }
  function shiftKey(side) { var cls = "key wide" + (al.s[side] ? "" : " dim") + (nw.s[side] ? " new" : ""); return '<div class="' + cls + '" data-k="shift' + side + '" style="--f:' + COLORS[side === "L" ? 0 : 7] + '">shift</div>'; }
  ROWS.forEach(function (r, ri) {
    h += '<div class="row" style="margin-left:' + (ri === 3 ? 0 : OFFS[ri] * 3.25) + 'em">' + (ri === 3 ? shiftKey("L") : "");
    r.split("").forEach(function (c) { h += key(c, c === "f" || c === "j" ? " bump" : ""); });
    h += (ri === 3 ? shiftKey("R") : "") + "</div>";
  });
  h += '<div class="row" style="margin-left:9em"><div class="key space" data-k=" " style="--f:' + COLORS[8] + '">space</div></div></div>';
  el.innerHTML = h;
}
function hint(ch) {
  document.querySelectorAll("#kb .key.next").forEach(function (k) { k.classList.remove("next"); });
  var f = C.fingerFor(ch), ids = [f.base]; if (f.shift) ids.push("shift" + f.shift);
  document.querySelectorAll("#kb .key").forEach(function (k) { if (ids.indexOf(k.dataset.k) >= 0) k.classList.add("next"); }); // chars with no on-screen key are simply skipped
}
function legend() { return FNAMES.map(function (n, i) { return "<span><i style='background:" + COLORS[i] + "'></i>" + n + "</span>"; }).join(""); }

// ---- intro ---------------------------------------------------------------------
function openLesson(L, weakStr) {
  pending = {L: L, weak: weakStr || ""}; view = "intro"; show("intro");
  $("itl").textContent = L.id + " " + L.title;
  $("iunit").textContent = L.unit != null ? "Unit " + (L.unit + 1) + ": " + C.UNITS[L.unit].name : "Practice";
  $("itip").textContent = L.tip;
  $("ichips").innerHTML = weakStr ? weakStr.split("").map(function (c) { return "<span>" + c + "</span>"; }).join("") : L.nw ? L.nw.split("").map(function (c) { return "<span>" + c + "</span>"; }).join("") : "";
  drawKb($("ikb"), L); $("ilegend").innerHTML = legend();
}
$("istart").onclick = function () { startPlay(pending.L, pending.weak); };
$("iback").onclick = renderMenu;

// ---- play ------------------------------------------------------------------------
function esc(c) { return c === "<" ? "&lt;" : c === "&" ? "&amp;" : c; }
function startPlay(L, weak) {
  var text = C.genText(L, weak || null);
  cur = {L: L, text: text, pos: 0, correct: 0, errors: 0, t0: 0, err: false, model: new C.Model(), pieces: [], miss: {}, hit: {}, weak: !!weak, limit: L.mode === "timed" ? 60000 : 0, over: false};
  view = "play"; show("play"); clearInterval(timer); clearTimeout(idleTimer);
  $("title").textContent = L.id + " " + L.title; $("tip").textContent = L.tip; $("result").classList.add("hidden");
  $("pl").innerHTML = cur.limit ? "Time left <b id='prog'>60</b>s" : "Progress <b id='prog'>0</b>%";
  $("text").innerHTML = (text.match(/\S+\s?/g) || []).map(function (w) { return '<span class="w">' + w.split("").map(function (c) { return '<span class="c">' + esc(c) + "</span>"; }).join("") + "</span>"; }).join("");
  cur.sp = $("text").querySelectorAll(".c");
  drawKb($("kb"), L);
  cur.run = 0; cur.bad = 0; cur.paused = 0; cur.idle = false; $("text").classList.add("idle");
  $("text").setAttribute("aria-label", "Typing text, " + text.length + " characters. Type the highlighted letter."); $("sr").textContent = "";
  coach("Press any key to begin. Your timer starts with your first key. First key: " + keyName(text[0]) + ", " + fingerCue(text[0]) + ".", true);
  idleTimer = setTimeout(function () { if (cur && !cur.t0) { cur.idle = true; notice(); } }, 10000); notice();
  $("scap").textContent = "Type " + 4 + " keys in a row to add a floor. A mistake knocks the top floor off!";
  drawScene(); paint();
}
function coach(msg, speak) { $("coach").textContent = msg; if (speak) $("sr").textContent = msg; } // only "speak" messages reach screen readers, so they are not spammed
// one reserved line above the text: paused beats Caps Lock beats "click here"
function notice() { $("notice").textContent = view !== "play" || !cur || cur.over ? "" : cur.paused ? "Paused. Click here or press any key to continue." : caps ? "Caps Lock is on - press it once to turn it off." : cur.idle ? "Click here, then start typing." : ""; }
function pause() { if (view === "play" && cur && cur.t0 && !cur.over && !cur.paused) { cur.paused = Date.now(); notice(); } }
function resume() { if (cur && cur.paused) { cur.t0 = C.resumeT0(cur.t0, cur.paused, Date.now()); cur.paused = 0; notice(); } }
window.addEventListener("blur", pause); document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); });
$("play").addEventListener("click", function () { resume(); if (cur && cur.idle) { cur.idle = false; notice(); } });
function keyName(c) { return c === " " ? "the space bar" : c === c.toUpperCase() && c !== c.toLowerCase() ? "capital " + c : c; }
function fingerCue(c) { var f = C.fingerFor(c), n = C.fingerName(c); return "use your " + n + (f.shift ? " and hold the " + (f.shift === "L" ? "left" : "right") + " Shift with your " + (f.shift === "L" ? "left" : "right") + " pinky" : ""); }
function drawScene() { $("scene").innerHTML = '<rect x="0" y="240" width="240" height="20" style="fill:var(--ground)"/><g id="floors"></g><g id="roof"></g>'; }
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function pieceHtml(i, idx) {
  var r = rng(idx * 131 + i), W = 100 + (idx * 37) % 40, x = (240 - W) / 2, y = 240 - (i + 1) * 9, hue = (idx * 47) % 360;
  var h = '<rect x="' + x + '" y="' + y + '" width="' + W + '" height="8.5" fill="hsl(' + hue + ",40%," + (38 + (i % 2) * 5) + '%)"/>';
  for (var j = 0; j < Math.floor((W - 14) / 18); j++) h += '<rect x="' + (x + 9 + j * 18) + '" y="' + (y + 2) + '" width="9" height="4.5" style="fill:var(' + (r() < .5 ? "--window" : "--window2") + ')" opacity=".9"/>';
  return h;
}
function addPiece() {
  var i = cur.model.floors - 1, g = document.createElementNS("http://www.w3.org/2000/svg", "g");
  g.setAttribute("class", "piece"); g.innerHTML = pieceHtml(i, cur.L.idx >= 0 ? cur.L.idx : 7); $("floors").appendChild(g); cur.pieces.push(g);
}
function reduceMotion() { return look.motion || !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
function dropPiece() {
  var g = cur.pieces.pop(); if (!g) return;
  g.style.setProperty("--dx", (Math.random() * 80 - 40) + "px"); g.style.setProperty("--rot", (Math.random() * 60 - 30) + "deg");
  if (reduceMotion()) { g.remove(); return; }
  g.setAttribute("class", "piece fall"); setTimeout(function () { g.remove(); }, 800);
}
function paint() {
  var sp = cur.sp, p = cur.pos;
  if (p > 0) sp[p - 1].className = "c done";
  if (sp[p]) { sp[p].className = "c cur" + (cur.err ? " err" : ""); hint(cur.text[p]); }
  var ms = cur.t0 ? Date.now() - cur.t0 : 0, sc = C.score(cur.correct, cur.errors, ms);
  $("wpm").textContent = sc.wpm; $("acc").textContent = sc.acc;
  $("prog").textContent = cur.limit ? Math.max(0, Math.ceil((cur.limit - ms) / 1000)) : Math.round(100 * p / cur.text.length);
  $("scap").textContent = "Floors: " + cur.model.floors + " · 4 correct keys in a row adds one. A mistake knocks one off!";
}
function capsOf(e) { return !!(e.getModifierState && e.getModifierState("CapsLock")); }
document.addEventListener("keyup", function (e) { caps = capsOf(e); notice(); });
document.addEventListener("keydown", function (e) {
  var a = document.activeElement;
  if (view === "intro" && e.key === "Enter") { // only hijack Enter when it would not activate something else
    if (!a || a === document.body || a === $("istart") || !/^(BUTTON|A|INPUT|SELECT|SUMMARY|TEXTAREA)$/.test(a.tagName)) { e.preventDefault(); $("istart").click(); }
    return;
  }
  if ((view === "play" || view === "intro") && e.key === "Escape" && !(cur && cur.over)) { renderMenu(); return; }
  if (view !== "play" || !cur || cur.over) return;
  caps = capsOf(e); notice();
  var altGr = !!(e.getModifierState && e.getModifierState("AltGraph")); // Windows reports AltGr as Ctrl+Alt
  if (e.key.length !== 1 || e.metaKey || ((e.ctrlKey || e.altKey) && !altGr)) return;
  e.preventDefault();
  if (cur.paused) { resume(); return; } // the key that wakes the lesson is not typed
  if (e.repeat) return; // holding a key down must not count as many keystrokes
  if (cur.t0 && cur.limit && Date.now() - cur.t0 >= cur.limit) { finish(); return; }
  clearTimeout(idleTimer); cur.idle = false; notice();
  if (!cur.t0) { $("text").classList.remove("idle"); cur.t0 = Date.now(); if (cur.limit) timer = setInterval(function () { if (cur.paused) return; paint(); if (Date.now() - cur.t0 >= cur.limit) finish(); }, 250); }
  var want = cur.text[cur.pos];
  if (e.key === want) {
    cur.pos++; cur.correct++; cur.err = false; cur.hit[want] = (cur.hit[want] || 0) + 1;
    cur.run++; cur.bad = 0;
    if (cur.model.correct() === "add") { addPiece(); coach("A new floor! " + cur.run + " in a row, keep it steady."); }
    else if (cur.run % 8 === 0) coach("Nice, " + cur.run + " in a row.");
    else if (cur.errors && cur.run === 3) coach("Good, you are back on track.");
  } else {
    cur.errors++; cur.err = true; cur.run = 0; cur.bad++;
    coach(cur.bad >= 3 ? "Take a breath and slow down. Accuracy first, speed comes later. Press " + keyName(want) + ": " + fingerCue(want) + "." : "Not quite. Press the highlighted key (" + keyName(want) + "): " + fingerCue(want) + ".", cur.bad === 1 || cur.bad === 3); cur.miss[want] = (cur.miss[want] || 0) + 1;
    if (cur.model.error() === "fall") dropPiece();
    var t = $("text"); t.classList.remove("shake"); void t.offsetWidth; t.classList.add("shake");
  }
  paint();
  if (cur.pos >= cur.text.length) finish();
});

// ---- finish ----------------------------------------------------------------------
function finish() {
  if (cur.over) return; cur.over = true; clearInterval(timer); clearTimeout(idleTimer); notice();
  var L = cur.L, ms = cur.limit ? Math.min(cur.limit, Date.now() - cur.t0) : Date.now() - cur.t0, sc = C.score(cur.correct, cur.errors, ms), ok = C.passed(L, sc);
  var prevBest = C.recordResult(prog, L, sc, cur.model.floors, {weak: cur.weak, hit: cur.hit, miss: cur.miss, ms: ms, now: Date.now()}).prevBest;
  save();
  if (ok) { // roof on a finished building
    var W = 100 + ((L.idx >= 0 ? L.idx : 7) * 37) % 40, x0 = (240 - W) / 2, y0 = 240 - cur.model.floors * 9;
    $("roof").innerHTML = '<polygon points="' + x0 + "," + y0 + " 120," + (y0 - 22) + " " + (x0 + W) + "," + y0 + '" style="fill:var(--roof)"/>';
  }
  var missed = Object.keys(cur.miss).sort(function (a, b) { return cur.miss[b] - cur.miss[a]; }).slice(0, 5);
  var next = !cur.weak && ok && L.idx + 1 < C.LESSONS.length, st = ok ? sc.stars : 0, h = "";
  h += "<h2>" + (ok ? "Lesson complete!" : "Almost there") + '</h2><div class="starrow" aria-label="' + st + ' of 3 stars">';
  for (var i = 0; i < 3; i++) h += '<span class="star' + (i < st ? " on" : "") + '" style="--n:' + i + '">★</span>';
  h += '</div><svg class="rbuild" viewBox="0 0 240 260" aria-hidden="true">' + $("scene").innerHTML.replace(/ id="[^"]*"/g, "") + "</svg>";
  h += "<p>You typed " + sc.wpm + " words a minute with " + sc.acc + "% right. " + (sc.acc >= 98 ? "Excellent, very clean." : ok ? "That is a great start." : "Slower and cleaner will get you there.") + "</p>";
  if (ok && prevBest) h += "<p>" + (sc.wpm > prevBest ? "New best: " + sc.wpm + " words a minute, up from " + prevBest + "." : "Your best on this lesson is " + prevBest + " words a minute.") + "</p>";
  if (!ok) {
    var sf = C.shortfall(sc, L, cur.correct, cur.errors);
    h += "<p>" + (sf.keys ? "Almost. About " + sf.keys + " more correct keys with no new mistakes would have passed." : "Your accuracy is good. To pass, aim for about " + sf.wpm + " more words a minute, with no hurry.") + "</p><p class='dim'>Tip: slow down a little and look at the highlighted key before you press. Mistakes cost more time than a slower pace.</p>";
  }
  if (missed.length) h += "<p>What to practice: " + missed.map(function (c) { return "<span class='chip'>" + (c === " " ? "space" : esc(c)) + "</span>"; }).join(" ") + "</p>";
  h += '<p><button class="btn big" id="' + (next ? "nxt" : "again") + '">' + (next ? "Next lesson" : "Try again") + "</button></p><p>" + (next ? '<button class="btn ghost" id="again">Try again</button>' : "") + '<button class="btn ghost" id="tomenu">All lessons</button></p>' +
    (ok && L.idx === C.LESSONS.length - 1 ? graduationHtml() : "");
  $("result").innerHTML = h;
  $("result").classList.remove("hidden"); $("result").focus();
  $("again").onclick = function () { startPlay(L, cur.weak ? C.weakKeys(prog.keys) || pending.weak : null); };
  if ($("nxt")) $("nxt").onclick = function () { openLesson(C.LESSONS[L.idx + 1]); };
  $("tomenu").onclick = renderMenu;
}

// ---- wiring ----------------------------------------------------------------------
$("units").onclick = function (e) { var b = e.target.closest(".lesson"); if (b && !b.disabled) openLesson(C.LESSONS[+b.dataset.i]); };
$("back").onclick = renderMenu;
$("sback").onclick = renderMenu;
function renderSettings() {
  view = "settings"; cur = null; clearInterval(timer); clearTimeout(idleTimer); show("settings");
  $("sites").innerHTML = NEXT_SITES.map(function (s) { return '<li><a href="' + s[1] + '" target="_blank" rel="noopener">' + s[0] + "</a> <span class='dim'>" + s[2] + "</span></li>"; }).join("");
}
// the navigation bar works from every page, including mid-lesson (like Escape, it leaves the lesson)
document.addEventListener("click", function (e) {
  var b = e.target.closest("[data-go]"); if (!b) return; e.preventDefault();
  var go = b.getAttribute("data-go"); clearInterval(timer); clearTimeout(idleTimer); if (cur) cur.over = true;
  if (go === "stats") renderStats(); else if (go === "settings") renderSettings(); else if (go === "weak") { renderMenu(); $("weak").onclick(); } else renderMenu();
});
function lineChart(svg, vals, lo, hi, color) {
  var W = 600, H = 130, p = 28, n = vals.length, h = '<line x1="' + p + '" y1="' + (H - 20) + '" x2="' + W + '" y2="' + (H - 20) + '" /><text x="2" y="14">' + hi + '</text><text x="2" y="' + (H - 22) + '">' + lo + "</text>";
  if (n < 2) { svg.innerHTML = h + '<text x="' + p + '" y="60">Finish a couple of lessons to see your progress here.</text>'; return; }
  var pts = vals.map(function (v, i) { return [p + i * (W - p - 8) / (n - 1), 10 + (H - 30) * (1 - (Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo))]; });
  h += '<polyline fill="none" style="stroke:' + color + '" stroke-width="2.5" points="' + pts.map(function (q) { return q.join(","); }).join(" ") + '"/>';
  pts.forEach(function (q) { h += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="2.5" style="fill:' + color + '"/>'; });
  svg.innerHTML = h + '<text x="' + (W - 60) + '" y="' + (H - 6) + '">last ' + n + " tries</text>";
}
function heatKb(el) {
  var rate = {}; Object.keys(prog.keys).forEach(function (c) { var b = C.baseOf(c).base, s = prog.keys[c], r = rate[b] = rate[b] || [0, 0]; r[0] += s[0]; r[1] += s[1]; });
  var h = '<div class="kb">';
  ROWS.forEach(function (r, ri) {
    h += '<div class="row" style="margin-left:' + (ri === 3 ? 0 : OFFS[ri] * 3.25) + 'em">' + (ri === 3 ? '<div class="key wide dim" style="--f:var(--f8)">shift</div>' : "");
    r.split("").forEach(function (c) {
      var s = rate[c], n = s ? s[0] + s[1] : 0, bg = "", tip = "no data yet";
      if (n >= 3) { var miss = s[1] / n, t = Math.min(1, miss / .2); bg = "background:hsl(" + Math.round(130 - 130 * t) + ",60%,55%);"; tip = Math.round(100 - miss * 100) + "% right (" + n + " presses)"; }
      h += '<div class="key heat' + (bg ? "" : " dim") + '" style="--f:var(--f8);' + bg + '" title="' + tip + '">' + c.toUpperCase() + "</div>";
    });
    h += (ri === 3 ? '<div class="key wide dim" style="--f:var(--f8)">shift</div>' : "") + "</div>";
  });
  el.innerHTML = h + "</div>";
}
function renderStats() {
  view = "stats"; show("stats");
  var s = C.summary(prog.hist, Date.now()), mins = Math.round(s.totalMs / 60000), done = Object.keys(prog.stars).length;
  var tiles = [[done + "/" + C.LESSONS.length, "lessons complete"], [s.best || "-", "best WPM"], [s.avgWpm || "-", "average WPM (last 10)"], [s.avgAcc ? s.avgAcc + "%" : "-", "average accuracy (last 10)"],
    [mins + " min", "time practiced"], [s.keys, "keys typed"], [s.streak + " day" + (s.streak === 1 ? "" : "s"), "practice streak"], [Object.keys(prog.city).length, "buildings in your city"]];
  $("tiles").innerHTML = tiles.map(function (t) { return '<div class="tile"><b>' + t[0] + "</b><span>" + t[1] + "</span></div>"; }).join("");
  var last = prog.hist.slice(-40), mx = Math.max(20, Math.ceil(Math.max.apply(null, last.map(function (h) { return h.w; }).concat([0])) / 10) * 10);
  lineChart($("chartW"), last.map(function (h) { return h.w; }), 0, mx, "var(--accent)");
  lineChart($("chartA"), last.map(function (h) { return h.a; }), 70, 100, "var(--ok)");
  heatKb($("heat"));
  ["chartW", "chartA"].forEach(function (id) { $(id).parentNode.classList.toggle("hidden", prog.hist.length < 2); });
  $("sempty").classList.toggle("hidden", prog.hist.length >= 2);
  var w = C.weakKeys(prog.keys); $("heatnote").textContent = w ? "Keys to practice: " + w.split("").join(" ") + ". Use the weak keys button on the lessons page." : "No trouble keys yet. Nice.";
}
$("weak").onclick = function () {
  var w = C.weakKeys(prog.keys); if (!w) { $("weaknote").textContent = " No trouble keys yet. Finish a few lessons and I will find the ones that need practice."; return; }
  var last = 0; C.LESSONS.forEach(function (L) { if (unlocked(L.idx)) last = L.idx; });
  var base = C.LESSONS[last];
  openLesson({idx: -1, unit: null, id: "Weak keys", title: "practice", nw: "", tip: "Extra practice on the keys you miss most.", mode: "weak", minWpm: 0, allowed: base.allowed}, w);
};
$("unlock").onclick = function (e) { e.preventDefault(); prog.all = true; save(); renderMenu(); };
$("reset").onclick = function (e) { e.preventDefault(); if (confirm("Erase all your stars, stats and your city and start again from lesson 1.1? This cannot be undone.")) { prog = C.sanitize(null); save(); renderMenu(); } };
$("wstart").onclick = function () { openLesson(C.LESSONS[0]); };
renderMenu(); booted = true;
if (typeof window !== "undefined") window.__app = {menu: renderMenu, start: function (i) { openLesson(C.LESSONS[i]); }, getCur: function () { return cur; }};
})();

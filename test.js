// run: node test.js  - checks the curriculum engine (no DOM needed)
var assert = require("assert"), C = require("./core.js");

// every lesson, many random generations: only unlocked keys, long enough, uses its new keys
C.LESSONS.forEach(function (L) {
  for (var r = 0; r < 40; r++) {
    var t = C.genText(L);
    assert(t.length >= 40, L.id + " too short: " + t);
    assert(C.within(t, L.allowed), L.id + " uses a locked key: " + t.split("").filter(function (c) { return L.allowed.indexOf(c) < 0; }).join("") + " in " + t);
    if (L.nw && L.mode !== "caps") assert(L.nw.split("").some(function (c) { return t.indexOf(c) >= 0; }), L.id + " never uses its new keys: " + t);
    if (L.mode === "caps") assert(/[A-Z]/.test(t), L.id + " has no capitals: " + t);
  }
});
assert.strictEqual(C.LESSONS.length, 41);

// weak-key drill uses only learned keys and includes the weak key
var L = C.LESSONS[20]; for (var i = 0; i < 20; i++) { var w = C.genText(L, "q"); assert(C.within(w, L.allowed + "Q")); assert(w.indexOf("q") >= 0, "weak: " + w); }

// finger map: every key a lesson can ask for has a finger; shift side is the opposite hand
C.LESSONS.forEach(function (L) { L.allowed.split("").forEach(function (c) { assert(C.fingerFor(c).f !== undefined, "no finger for " + c); }); });
assert.deepStrictEqual(C.fingerFor("J"), {f: 4, base: "j", shift: "L"});
assert.deepStrictEqual(C.fingerFor("A"), {f: 0, base: "a", shift: "R"});
assert.deepStrictEqual(C.fingerFor("?"), {f: 7, base: "/", shift: "L"});
assert.deepStrictEqual(C.fingerFor("!"), {f: 0, base: "1", shift: "R"});
assert.strictEqual(C.fingerFor(" ").f, 8);

// scoring + building: 4 right in a row adds a floor, a mistake drops the top one and resets the streak
assert.deepStrictEqual(C.score(98, 2, 60000), {acc: 98, wpm: 20, stars: 3});
assert.strictEqual(C.score(90, 10, 1000).stars, 0);
assert(!C.passed({minWpm: 30}, {acc: 99, wpm: 20}) && C.passed({minWpm: 0}, {acc: 92, wpm: 1}));
var m = new C.Model(), ev = [];
for (var k = 0; k < 8; k++) ev.push(m.correct());
assert.strictEqual(m.floors, 2); assert.strictEqual(ev.filter(Boolean).length, 2);
assert.strictEqual(m.error(), "fall"); assert.strictEqual(m.floors, 1);
m.correct(); m.correct(); m.error(); assert.strictEqual(m.floors, 0); assert.strictEqual(m.error(), "");
for (k = 0; k < 400; k++) m.correct(); assert.strictEqual(m.floors, C.MAXFLOORS);
// stats summary: streak counts consecutive days ending today (or yesterday), averages use the last 10
var DAY = 86400000, now = Date.now(), H = function (d, w, a) { return {t: now - d * DAY, i: 0, w: w, a: a, n: 100, ms: 60000}; };
var st = C.summary([H(3, 10, 90), H(2, 12, 92), H(1, 20, 96), H(0, 30, 98)], now);
assert.strictEqual(st.streak, 4); assert.strictEqual(st.best, 30); assert.strictEqual(st.keys, 400); assert.strictEqual(st.totalMs, 240000);
assert.strictEqual(C.summary([H(1, 10, 90), H(2, 10, 90)], now).streak, 2, "yesterday still counts");
assert.strictEqual(C.summary([H(5, 10, 90), H(0, 10, 90)], now).streak, 1, "a gap breaks the streak");
assert.strictEqual(C.summary([], now).streak, 0);
// D2/D3/D5 helpers
assert.strictEqual(C.nextLesson({stars: {}}, C.LESSONS).idx, 0);
assert.strictEqual(C.nextLesson({stars: {0: 1, 1: 2}}, C.LESSONS).idx, 2);
assert.strictEqual(C.nextLesson({stars: {0: 1, 2: 1}}, C.LESSONS).idx, 1);
var allS = {}; C.LESSONS.forEach(function (L) { allS[L.idx] = 1; }); assert.strictEqual(C.nextLesson({stars: allS}, C.LESSONS), null);
assert.strictEqual(C.shortfall({wpm: 10}, {minWpm: 12}, 90, 10).keys, 25);
assert.strictEqual(C.shortfall({wpm: 10}, {minWpm: 12}, 90, 10).wpm, 2);
assert.strictEqual(C.shortfall({wpm: 10}, {minWpm: 5}, 99, 1).keys, 0);
assert.strictEqual(C.fingerName("s"), "left ring finger"); assert.strictEqual(C.fingerName("?"), "right pinky"); assert.strictEqual(C.fingerName(" "), "thumb");
// look and feel: saved settings are sanitized, and every theme in style.css meets WCAG contrast
assert.deepStrictEqual(C.sanitizeSettings(null), {motion: false, theme: "auto", size: "m"});
assert.deepStrictEqual(C.sanitizeSettings({theme: "dark", size: "x", motion: "yes", evil: 1}), {motion: false, theme: "dark", size: "m"});
assert.deepStrictEqual(C.sanitizeSettings({theme: "contrast", size: "l", motion: true}), {motion: true, theme: "contrast", size: "l"});
var css = require("fs").readFileSync(__dirname + "/style.css", "utf8");
function block(sel) { var i = css.indexOf(sel + "{"); assert(i >= 0, "no css block " + sel); var o = {}; css.slice(i + sel.length + 1, css.indexOf("}", i)).replace(/--([\w]+):\s*([^;]+)/g, function (_, k, v) { o[k] = v.trim(); }); return o; }
function lum(h) { if (h.length === 4) h = h.replace(/\w/g, "$&$&").replace("##", "#"); var n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce(function (a, v, i) { return a + v * [.2126, .7152, .0722][i]; }, 0); }
function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
var base = block(":root"), themes = {dark: block("[data-theme=dark]"), light: block("[data-theme=light]"), contrast: block("[data-theme=contrast]"), comfort: block("[data-theme=comfort]"), autolight: block(":root:not([data-theme])")};
Object.keys(themes).concat("autodark").forEach(function (name) {
  var T = Object.assign({}, base, themes[name] || {}), min = name === "contrast" ? 7 : 4.5;
  function chk(a, b, need, what) { var r = ratio(T[a], T[b]); assert(r >= need, name + ": " + what + " " + T[a] + " on " + T[b] + " is " + r.toFixed(2) + ", needs " + need); }
  ["bg", "panel", "panel2"].forEach(function (bg) { chk("text", bg, min, "text"); chk("dim", bg, min === 7 ? 7 : 4.5, "dim text"); });
  chk("onaccent", "accent", min, "button"); chk("onbad", "bad", 4.5, "error cell"); chk("bad", "panel", 3, "error"); chk("ok", "panel", 3, "ok"); chk("gold", "panel", 3, "star"); chk("accent", "panel", 3, "focus");
  for (var f = 0; f < 9; f++) { chk("f" + f, "panel", 3, "finger " + f + " vs key"); chk("onkey", "f" + f, 4.5, "next-key label on finger " + f); }
});
console.log("ok: " + C.LESSONS.length + " lessons");

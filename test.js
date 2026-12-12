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

// ---- review-agent additions: sanitize, repair, fairness, progress logic ----
// saved progress: any junk becomes a well-formed object
var empty = {stars: {}, best: {}, keys: {}, city: {}, hist: [], all: false}, inf = {};
[null, 5, "x", [], undefined, true].forEach(function (v) { inf = {}; assert.deepStrictEqual(C.sanitize(v, inf), empty, String(v)); });
inf = {}; C.sanitize(5, inf); assert.strictEqual(inf.dropped, 1); C.sanitize(null, inf); assert.strictEqual(inf.dropped, 0, "null is a fresh start, not damage");
assert.deepStrictEqual(C.sanitize({stars: []}, inf).stars, {}); assert.strictEqual(inf.dropped, 1);
assert.deepStrictEqual(C.sanitize({hist: {}}, inf).hist, []); assert.strictEqual(inf.dropped, 1);
var good = {stars: {0: 3, 4: 1}, best: {0: 12}, keys: {a: [5, 1]}, city: {0: 4}, hist: [{t: 1, i: 0, w: 10, a: 95, n: 50, ms: 1000}], all: true};
assert.deepStrictEqual(C.sanitize(JSON.parse(JSON.stringify(good)), inf), good); assert.strictEqual(inf.dropped, 0);
var dirty = C.sanitize({stars: {0: 9, 1: "x", 2: 2.5, 3: NaN, x: 1, 5: 2}, best: {0: NaN, 1: -4}, keys: {ab: [1, 1], c: [1], d: ["1", 2], e: [NaN, 1], f: [2, 3]}, city: 7,
  hist: [null, 5, {t: 1}, {t: NaN, i: 0, w: 1, a: 1, n: 1, ms: 1}, {t: 1, i: 0, w: 1, a: 1, n: 1, ms: 1}], all: "yes"}, inf);
assert.deepStrictEqual(dirty, {stars: {5: 2}, best: {}, keys: {f: [2, 3]}, city: {}, hist: [{t: 1, i: 0, w: 1, a: 1, n: 1, ms: 1}], all: false}); assert(inf.dropped >= 10);
var big = []; for (i = 0; i < 400; i++) big.push({t: i, i: 0, w: 1, a: 1, n: 1, ms: 1}); assert.strictEqual(C.sanitize({hist: big}).hist.length, 300); assert.strictEqual(C.sanitize({hist: big}).hist[0].t, 100);
assert.strictEqual(C.sanitize(JSON.parse('{"stars":{"__proto__":1}}')).stars.__proto__, Object.prototype);

// graduation needs 95% accuracy, other lessons 92%
var GRAD = C.LESSONS[40]; assert.strictEqual(GRAD.minAcc, 95); assert.strictEqual(C.LESSONS[0].minAcc, 92);
assert(!C.passed(GRAD, {acc: 94, wpm: 50}) && C.passed(GRAD, {acc: 95, wpm: 40}) && !C.passed(GRAD, {acc: 99, wpm: 39}));
assert.strictEqual(C.shortfall({wpm: 50}, GRAD, 94, 6).keys, 6 * 95 / 5 - 94);

// every character in the sample texts has a finger (hint() relies on it)
C.SENT.concat(C.PARA, C.SYMT, C.NAMES).forEach(function (s) { s.split("").forEach(function (c) { assert(C.fingerFor(c).f !== undefined, "no finger for " + JSON.stringify(c) + " in " + s); }); });
assert.strictEqual(C.fingerFor("^").f, undefined, "unknown chars do not throw");

// seeded text is reproducible; drills are not gibberish
C.LESSONS.forEach(function (L) { assert.strictEqual(C.genText(L, null, C.rng(7)), C.genText(L, null, C.rng(7))); });
C.LESSONS.forEach(function (L) {
  for (var s = 1; s <= 30; s++) {
    var t = C.genText(L, null, C.rng(s)), tk = t.split(" "), u = new Set(tk).size / tk.length;
    if (L.mode === "drill" || L.mode === "caps" || L.mode === "num") assert(u >= .7, L.id + " seed " + s + " repeats too much: " + t);
    if (L.mode === "words") assert(u >= .6, L.id + " seed " + s + ": " + t);
    if (L.mode === "drill") tk.filter(function (w) { return C.WORDS.indexOf(w) < 0; }).forEach(function (w) { assert(w.length <= 6, L.id + " long token " + w); assert(!/[a-z][;,.\/'-][a-z]/.test(w), L.id + " punctuation inside " + w); assert(!/(.)\1\1/.test(w), L.id + " triple " + w); });
    if (L.mode === "caps") { var caps = L.nw.split(""), cnt = 0; caps.forEach(function (c) { if (t.indexOf(c) >= 0) cnt++; }); assert(cnt >= 1); assert(t.replace(/[^A-Z]/g, "").split("").every(function (c) { return L.nw.indexOf(c) >= 0 || L.allowed.indexOf(c) >= 0; })); }
  }
});
// weak-key drills include the key, even symbols and capitals
["q", "Q", "!", "?", "5", "&", "M"].forEach(function (k) { var Lw = C.LESSONS[C.LESSONS.length - 1]; for (var s = 1; s <= 10; s++) assert(C.genText(Lw, k, C.rng(s)).indexOf(k) >= 0, "weak drill lacks " + k); });

// weakKeys thresholds: needs 3+ misses and an 8% miss rate, space ignored, worst four first
assert.strictEqual(C.weakKeys({}), "");
assert.strictEqual(C.weakKeys({a: [100, 2], b: [10, 3], " ": [1, 9]}), "b");
assert.strictEqual(C.weakKeys({a: [100, 7], b: [90, 3], c: [10, 10], d: [20, 5], e: [10, 4], f: [10, 3]}), "cefd");
assert.strictEqual(C.weakKeys({a: [90, 10]}), "a"); assert.strictEqual(C.weakKeys({a: [200, 8]}), "", "4% is fine");

// recordResult: pass/lock decision, building only when passed, best speed, history clamp
var P = C.sanitize(null), L2 = C.LESSONS[1], x = {weak: false, hit: {j: 9}, miss: {k: 1}, ms: 1000, now: 5};
var r1 = C.recordResult(P, L2, C.score(90, 10, 60000), 3, x);
assert(!r1.ok && !P.stars[1] && !P.city[1] && !P.best[1], "failed try records no star, building or best"); assert.deepStrictEqual(P.keys, {j: [9, 0], k: [0, 1]}); assert.strictEqual(P.hist.length, 1);
var r2 = C.recordResult(P, L2, C.score(100, 0, 60000), 5, x);
assert(r2.ok && P.stars[1] === 3 && P.city[1] === 5 && P.best[1] === 20 && r2.prevBest === 0);
C.recordResult(P, L2, C.score(95, 5, 60000), 2, x); assert.strictEqual(P.stars[1], 3, "stars never go down"); assert.strictEqual(P.city[1], 5); assert.strictEqual(P.best[1], 20);
var slow = C.recordResult(P, C.LESSONS[33], C.score(100, 0, 600000), 4, x); assert(!slow.ok && !P.stars[33], "speed gate holds");
var wk = C.sanitize(null); C.recordResult(wk, {idx: -1, minWpm: 0}, C.score(100, 0, 60000), 4, {weak: true, hit: {a: 3}, miss: {}, ms: 1, now: 1}); assert.deepStrictEqual(wk.stars, {}); assert.strictEqual(wk.hist.length, 1);
for (i = 0; i < 350; i++) C.recordResult(P, L2, C.score(100, 0, 60000), 1, x); assert.strictEqual(P.hist.length, 300);
assert.strictEqual(C.resumeT0(1000, 5000, 9000), 5000);
console.log("ok: review tests");

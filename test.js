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
console.log("ok: " + C.LESSONS.length + " lessons");

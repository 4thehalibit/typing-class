// Pure logic (no DOM): curriculum, text generation, finger map, scoring, building model.
// Works in the browser (window.Core) and in node (module.exports) so test.js can check it.
(function (root) {
"use strict";

var WORDS = ("a add ads aid aim air all and any are art ask bad bag ban bar bat bed bee bid big bit bog box boy bud bug bun bus but buy cab can cap car cat cog cow cry cub cup cut dad dam day den did die dig dim dip dog dot dry dug ear eat egg elf elk end far fat fax fed fee few fig fin fit fix fly fog for fox fun gas get gig gum gun gut guy had ham hat hay hen her hid him hip his hit hog hop hot how hub hug hut ice ink inn jam jar jaw jet job jog joy key kid kit lab lad lap law lay leg let lid lip lit log lot low mad man map mat may men met mix mom mud mug nap net new nod nor not now nun nut oak oar odd off oil old one our out owl pad pan pat paw pay pea pen pet pie pig pin pit pot pro pub rag ran rat raw ray red rib rid rim rip rob rod row rub rug run sad sat saw say sea see set sew she shy sin sip sir sit six ski sky sly son sow spa spy sub sum sun tab tag tan tap tar tax tea ten the tie tin tip toe ton too top toy try tub tug two urn use van vet via vow wag war was wax way web wed wet who why wig win wit woe won wow yak yam yes yet you zip zoo " +
"able about above add after again alfalfa all along already also among angry apple arrow ask asks baker basic beach begin below bench black blank blind block board bread bring brown build cabin candy carry chair chase cheap check chest child clean clear climb clock close cloud coast color could count craft crowd daily dance dream drink drive eager early earth empty enjoy equal every fall falls field fires first flag flame flash flask floor focus force fresh friend front fruit funny giant glad glass globe grand grape great green group guess happy heart heavy horse house human ideal jelly joint judge juice kind knife known large laugh learn leave light limit lunch magic major maple match maybe metal model money month mouse music never night noble north novel ocean offer often order other paint paper party peace phone piano place plain plant point power price pride quick quiet radio raise range reach ready river rough round royal salad sauce scale scene sense shape share sharp shift short sight skill slash sleep small smile solid sound south space speak speed spend sport staff stand start state steam stone story sugar sunny sweet table taste teach thank thing think third those three tiger today topic touch tower trace track trade train treat trend truck trust truth under union unity upper usual value video visit voice watch water wheel where while white whole woman world worth young youth zebra").split(" ");
var NAMES_R = "John Hugh Kim Lily Hannah Paul Oliver Nick Molly Ula Ian Kyle Holly Penny Kate Jim Luke Nora Pam Ivy Olga Hank Mia Ned Uma Yuri Jill Kyla Peter Nolan Mona Ollie".split(" ");
var NAMES_L = "Sam Dave Eric Wendy Tom Greg Bill Zack Carl Fred Rita Vera Xavier Alice Betty Ted Quinn Abby Dan Cara Tess Walt Gina Bob Stan Ed Rex Faye Zoe Bea Ana Gus Tara".split(" ");
var SENT = [
"The quick brown fox jumps over the lazy dog.","Practice makes progress, so keep going.","She sells sea shells by the shore.","A good teacher can change your whole day.",
"We walked along the river until the sun went down.","Please send me the report before lunch.","Our team finished the project ahead of schedule.","Typing gets easier every single day.",
"I like to read a book on rainy afternoons.","The old clock on the wall struck noon.","Birds sing early in the morning.","Take a deep breath and relax your hands.",
"Keep your eyes on the screen, not on the keys.","Slow and steady wins the race.","Mary bought fresh bread, cheese, and apples.","After school, Tom plays guitar with his friends.",
"The library opens at nine and closes at five.","Learning new skills takes time and patience.","We planted tomatoes, peppers, and herbs in the garden.","Jack and Jill went up the hill.",
"Don't worry, we'll be there soon.","She said, \"Let's go home.\"","I can't believe it's already Friday.","They're sure we'll win the game.","That's Anna's coat on the chair.",
"\"Practice daily,\" my teacher says.","We won't stop until it's finished.","The dog's bowl is empty, so I'll fill it.","It's time to say \"good night.\"",
"What time does the movie start?","Where did you put my keys?","Do you want tea or coffee?","Remember this: accuracy comes first, speed comes later.","Here is the plan: read, type, and repeat.",
"How many people are coming to dinner?","Why is the sky blue?","Ingredients: flour, sugar, eggs, and butter.","Note: the office is closed on Monday.","Who wants to go for a walk?",
"I have 3 cats and 2 dogs.","The meeting starts at 9 and ends at 11.","She ran 5 miles in 40 minutes.","Room 204 is on the second floor.","There are 7 days in a week and 12 months in a year.",
"We sold 150 tickets on 14 May.","My locker number is 1827.","The train leaves at 6:45 every morning.","Page 36 has the answer.","He scored 98 points in the final game.",
"Great job! You finished the lesson.","Wow! That was fast!","Email me at sam@example.com when you're done.","The total is $24.50, including tax.","Save 20% on all orders today!",
"Use the code #SPRING for a free gift.","Tom & Jerry is a classic cartoon.","Remember: (a + b) * 2 = 14.","It's a well-known fact that practice helps.","Rename the file to my_notes_1 and save it.",
"Stop! Look both ways before you cross.","We're 100% sure it's going to work!"];
var PARA = [
"Learning to type is like learning to ride a bike. At first it feels slow and awkward, but with steady practice your fingers begin to remember where each key lives. Soon you will be typing without even thinking about it.",
"Every morning, Maria walks her dog along the lake. The air is cool, the birds are singing, and the water sparkles in the sun. She says it is the best part of her day, and it helps her feel calm before work.",
"A good habit is built one small step at a time. Don't try to be perfect on the first day. Focus on accuracy, keep your wrists relaxed, and trust the process. Speed will arrive naturally if you are patient.",
"The farmers' market opens at 8 a.m. on Saturdays. You can buy fresh bread, ripe tomatoes, honey, and flowers there. Bring a bag, arrive early, and say hello to the neighbors; everyone is friendly.",
"When you type, sit up straight and keep your feet flat on the floor. Let your wrists float above the keyboard, and let each finger return home after every key. Relaxed hands are fast hands, and fast hands make fewer mistakes."];
var SYMT = ["hello!","wow!","Stop!","Yes!","me@home.com","ann@mail.com","50% off","#1 fan","$5.99","$12.50","20% sale","a&b","R&D","5*6","(see note)","(a+b)","x=y+2","well-known","e-mail","one-way","top_score","my_file_1","3+4=7","10-4","(10*3)","2+2=4","bob@site.org","#win","$100","15% tip","Tom&Jerry","Go!","@home","#fun","$9","7*8=56","(yes)","(no)","safe-mode","a=b","1+1=2","100%","5%","me&you","sale!","now!"];

// ---- keyboard / fingers ---------------------------------------------------
var FING = {};
"1qaz:0 2wsx:1 3edc:2 45rfvtgb:3 67yhnujm:4 8ik,:5 9ol.:6 0p;/-='=:7".split(" ").forEach(function (g) {
  var p = g.split(":"); p[0].split("").forEach(function (c) { FING[c] = +p[1]; });
});
var SHIFT = {"!":"1","@":"2","#":"3","$":"4","%":"5","&":"7","*":"8","(":"9",")":"0","_":"-","+":"=","?":"/",":":";",'"':"'"};
function baseOf(ch) {
  if (SHIFT[ch]) return {base: SHIFT[ch], shift: true};
  if (ch !== ch.toLowerCase()) return {base: ch.toLowerCase(), shift: true};
  return {base: ch, shift: false};
}
function fingerFor(ch) { // finger 0-7 (left pinky..right pinky), 8 = thumb; shift = which Shift key to hold
  var b = baseOf(ch), f = ch === " " ? 8 : FING[b.base];
  return {f: f, base: b.base, shift: b.shift ? (f >= 4 ? "L" : "R") : null};
}

// ---- curriculum -------------------------------------------------------------
// [id-suffix, title, new chars, tip, mode, minWpm]
var UNITS = [
 {name: "Home Row", blurb: "Your fingers live on the middle row. Everything starts here.", L: [
  ["Index fingers", "fj", "Rest your index fingers on F and J. Feel the small bumps. Keep your other fingers resting on D, K, S, L, A and ;.", "drill"],
  ["Middle fingers", "dk", "Middle fingers: D (left) and K (right). Always return to the home position.", "drill"],
  ["Ring fingers", "sl", "Ring fingers: S (left) and L (right).", "drill"],
  ["Pinkies", "a;", "Pinkies take A and the semicolon. Your whole home row is now A S D F  J K L ;", "drill"],
  ["Reaching in", "gh", "Index fingers reach sideways to G (left) and H (right), then come straight home.", "drill"],
  ["Home row review", "", "Real words using only the home row and G, H. Slow and accurate.", "words"]]},
 {name: "Top Row", blurb: "Reach up from home, and always come back.", L: [
  ["E and I", "ei", "Middle fingers reach up: E (left) and I (right).", "drill"],
  ["R and U", "ru", "Index fingers reach up: R (left) and U (right).", "drill"],
  ["T and Y", "ty", "Index fingers stretch further: T (left) and Y (right).", "drill"],
  ["W and O", "wo", "Ring fingers: W (left) and O (right).", "drill"],
  ["Q and P", "qp", "Pinkies: Q (left) and P (right).", "drill"],
  ["Top row review", "", "Words from the top and home rows.", "words"]]},
 {name: "Bottom Row", blurb: "Curl your fingers down to the bottom row.", L: [
  ["C and comma", "c,", "Left middle finger types C. Right middle finger types the comma.", "drill"],
  ["V and M", "vm", "Index fingers: V (left) and M (right).", "drill"],
  ["X and period", "x.", "Ring fingers: X (left) and the period (right).", "drill"],
  ["B and N", "bn", "Index fingers stretch: B (left) and N (right).", "drill"],
  ["Z and slash", "z/", "Pinkies: Z (left) and the slash (right). That is every letter!", "drill"],
  ["Letters review", "", "All 26 letters. Look at the screen, not your hands.", "words"]]},
 {name: "Capitals & Punctuation", blurb: "Use the opposite hand's Shift key, then let go.", L: [
  ["Left Shift", "YUIOPHJKLNM", "Capitals for right-hand letters: hold LEFT Shift with your left pinky, press the letter, and release.", "caps"],
  ["Right Shift", "QWERTASDFGZXCVB", "Capitals for left-hand letters: hold RIGHT Shift with your right pinky.", "caps"],
  ["Quotes", "'\"", "The apostrophe is your right pinky. Quotation marks need the left Shift.", "sent"],
  ["Question & colon", "?:", "Question mark is Shift plus slash. Colon is Shift plus semicolon.", "sent"],
  ["Sentences review", "", "Full sentences with capitals and punctuation.", "sent"]]},
 {name: "Numbers", blurb: "The number row is a longer reach. Find each finger's number.", L: [
  ["4 5 6 7", "4567", "Index fingers: 4 and 5 (left), 6 and 7 (right).", "num"],
  ["3 and 8", "38", "Middle fingers: 3 (left) and 8 (right).", "num"],
  ["2 and 9", "29", "Ring fingers: 2 (left) and 9 (right).", "num"],
  ["1 and 0", "10", "Pinkies: 1 (left) and 0 (right).", "num"],
  ["Numbers review", "", "All ten digits with punctuation.", "num"]]},
 {name: "Symbols", blurb: "Shifted number keys and a few extras.", L: [
  ["! and @", "!@", "Hold the RIGHT Shift for ! and @ (they are on the left hand's numbers).", "sym"],
  ["# $ %", "#$%", "Right Shift again for # $ and %.", "sym"],
  ["& * ( )", "&*()", "These are on the right hand's numbers: hold the LEFT Shift.", "sym"],
  ["- _ + =", "-_+=", "Right pinky reaches up for - and =. Add the left Shift for _ and +.", "sym"],
  ["Symbols review", "", "Everything you have learned, mixed together.", "sym"]]},
 {name: "Building Speed", blurb: "Now that you know every key, let your speed grow. Accuracy still comes first.", L: [
  ["Common words", "", "Short common words. Aim for 12 words per minute.", "words", 12],
  ["Sentences", "", "Sentences with punctuation. Aim for 15 WPM.", "sent", 15],
  ["Longer sentences", "", "Keep a steady rhythm. Aim for 18 WPM.", "sent", 18],
  ["A paragraph", "", "A full paragraph. Aim for 20 WPM.", "para", 20]]},
 {name: "Fluency", blurb: "Mixed text, longer passages, and timed tests. This is the finish line.", L: [
  ["Mixed practice", "", "Letters, numbers and symbols together. Aim for 22 WPM.", "sym", 22],
  ["Paragraph practice", "", "Two paragraphs. Aim for 25 WPM.", "para", 25],
  ["One-minute test", "", "Type as much as you can in 60 seconds. Aim for 30 WPM.", "timed", 30],
  ["Graduation test", "", "One minute. Show what you have learned: 40 WPM with 95% accuracy.", "timed", 40]]}];

var LESSONS = [];
(function () {
  var allowed = " ", idx = 0;
  UNITS.forEach(function (u, ui) {
    u.L.forEach(function (d, li) {
      allowed += d[1];
      LESSONS.push({idx: idx++, unit: ui, id: (ui + 1) + "." + (li + 1), title: d[0], nw: d[1], tip: d[2], mode: d[3], minWpm: d[4] || 0, allowed: allowed});
    });
  });
})();
var LEN = {drill: 100, words: 110, caps: 100, sent: 170, num: 90, sym: 110, para: 300, timed: 560, weak: 110};

// ---- text generation --------------------------------------------------------
function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function within(s, allowed) { for (var i = 0; i < s.length; i++) if (allowed.indexOf(s[i]) < 0) return false; return true; }
function hasAny(s, chars) { for (var i = 0; i < chars.length; i++) if (s.indexOf(chars[i]) >= 0) return true; return false; }
function pseudo(allowed, focus) {
  var pool = allowed.replace(/ /g, "").split(""), n = 3 + Math.floor(Math.random() * 3), w = "";
  for (var i = 0; i < n; i++) w += rnd(pool);
  if (focus.length && !hasAny(w, focus)) w = w.slice(0, -1) + rnd(focus.split(""));
  return w;
}
function fill(tokens, target) { var out = "", i = 0; while (out.length < target) { out += (out ? " " : "") + tokens[i++ % tokens.length]; } return out; }

function genText(lesson, weak) {
  var al = lesson.allowed, fc = weak || lesson.nw, mode = weak ? "weak" : lesson.mode, target = LEN[mode], t = [], pool;
  var lowerOnly = al.replace(/[^a-z ;,./'-]/g, "");
  if (mode === "drill" || mode === "weak" || mode === "words") {
    var real = WORDS.filter(function (w) { return within(w, weak ? al.toLowerCase() : al); });
    var focusReal = fc ? real.filter(function (w) { return hasAny(w, fc.toLowerCase()); }) : real;
    for (var i = 0; i < 60; i++) {
      var r = Math.random();
      if (focusReal.length >= 3 && r < .55) t.push(rnd(focusReal));
      else if (mode === "words" && real.length > 8) t.push(rnd(real));
      else t.push(weak && !hasAny(weak, lowerOnly) ? weak.split("").map(function (c) { return c + rnd("asdfjkl".split("")); }).join("") : pseudo(weak ? (lowerOnly + fc.toLowerCase()) : lowerOnly, mode === "words" ? "" : fc.toLowerCase().replace(/[^a-z;,./']/g, "")));
    }
    return fill(t, target);
  }
  if (mode === "caps") {
    var names = (fc.indexOf("Y") >= 0 ? NAMES_R : NAMES_L).filter(function (n) { return within(n, al); });
    var lw = WORDS.filter(function (w) { return w.length > 2 && within(w, al); });
    for (var k = 0; k < 40; k++) t.push(Math.random() < .6 ? rnd(names) : rnd(lw));
    return fill(t, target);
  }
  if (mode === "num") {
    var D = al.replace(/[^0-9]/g, ""), F = fc.replace(/[^0-9]/g, "");
    for (var q = 0; q < 40; q++) {
      var len = 2 + Math.floor(Math.random() * 3), s = "";
      for (var z = 0; z < len; z++) s += rnd((F && Math.random() < .6 ? F : D).split(""));
      if (Math.random() < .25 && len > 2) s = s.slice(0, 1) + "." + s.slice(1);
      t.push(s);
    }
    return fill(t, target);
  }
  var src = mode === "sym" ? SYMT : mode === "para" ? PARA : SENT;
  pool = src.filter(function (s) { return within(s, al); });
  if (mode === "sym") { // sprinkle short sentences in the review so it is not only tokens
    var focused = fc ? pool.filter(function (s) { return hasAny(s, fc); }) : pool;
    if (focused.length >= 4) pool = focused;
    else if (!fc) pool = pool.concat(SENT.filter(function (s) { return within(s, al); }));
  } else if (fc) {
    var f2 = pool.filter(function (s) { return hasAny(s, fc); });
    if (f2.length >= 3) pool = f2;
  }
  if (mode === "timed") pool = SENT.filter(function (s) { return within(s, al); });
  if (!pool.length) pool = SENT.filter(function (s) { return within(s, al); });
  var order = shuffle(pool), out = "", j = 0;
  while (out.length < target) { out += (out ? " " : "") + order[j++ % order.length]; }
  return out;
}

// ---- scoring & building model ----------------------------------------------
function score(correct, errors, ms) {
  var tot = correct + errors, acc = tot ? Math.round(100 * correct / tot) : 100, wpm = ms > 0 ? Math.round(correct / 5 / (ms / 60000)) : 0;
  return {acc: acc, wpm: wpm, stars: acc >= 98 ? 3 : acc >= 95 ? 2 : acc >= 92 ? 1 : 0};
}
function passed(lesson, sc) { return sc.acc >= 92 && sc.wpm >= lesson.minWpm; }
// A floor is earned after STREAK correct keys in a row; any mistake knocks the top floor off.
var STREAK = 4, MAXFLOORS = 25;
function Model() { this.floors = 0; this.streak = 0; }
Model.prototype.correct = function () { if (++this.streak >= STREAK && this.floors < MAXFLOORS) { this.floors++; this.streak = 0; return "add"; } return ""; };
Model.prototype.error = function () { this.streak = 0; if (this.floors > 0) { this.floors--; return "fall"; } return ""; };

function dayKey(t) { var d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
function summary(hist, now) {
  var days = {}, s = {sessions: hist.length, totalMs: 0, keys: 0, best: 0, avgWpm: 0, avgAcc: 0, streak: 0};
  hist.forEach(function (h) { days[dayKey(h.t)] = 1; s.totalMs += h.ms; s.keys += h.n; if (h.w > s.best) s.best = h.w; });
  var rec = hist.slice(-10); if (rec.length) { s.avgWpm = Math.round(rec.reduce(function (a, h) { return a + h.w; }, 0) / rec.length); s.avgAcc = Math.round(rec.reduce(function (a, h) { return a + h.a; }, 0) / rec.length); }
  var d = new Date(now); if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);
  while (days[dayKey(d)]) { s.streak++; d.setDate(d.getDate() - 1); }
  return s;
}

var FNAMES = ["left pinky", "left ring finger", "left middle finger", "left index finger", "right index finger", "right middle finger", "right ring finger", "right pinky", "thumb"];
function fingerName(ch) { return FNAMES[fingerFor(ch).f] || ""; }
// First unlocked lesson without a star (the "Continue" lesson); null when all are done.
function nextLesson(prog, lessons) {
  for (var i = 0; i < lessons.length; i++) { if (!prog.all && i > 0 && !prog.stars[i - 1]) return null; if (!prog.stars[i]) return lessons[i]; }
  return null;
}
// How far a failed try was from passing: extra correct keys needed for 92% accuracy, and the WPM gap.
function shortfall(sc, lesson, correct, errors) {
  return {keys: Math.max(0, Math.ceil(errors * 92 / 8) - correct), wpm: Math.max(0, lesson.minWpm - sc.wpm)}; // c/(c+e) >= .92
}
// saved look-and-feel settings: keep only known keys with known values, anything else falls back to the default
var SETTINGS = {theme: ["auto", "light", "dark", "contrast", "comfort"], size: ["m", "s", "l"]};
function sanitizeSettings(o) {
  o = o && typeof o === "object" ? o : {};
  var out = {motion: o.motion === true};
  Object.keys(SETTINGS).forEach(function (k) { out[k] = SETTINGS[k].indexOf(o[k]) >= 0 ? o[k] : SETTINGS[k][0]; });
  return out;
}
var api = {sanitizeSettings: sanitizeSettings, SETTINGS: SETTINGS, fingerName: fingerName, nextLesson: nextLesson, shortfall: shortfall, summary: summary, WORDS: WORDS, UNITS: UNITS, LESSONS: LESSONS, genText: genText, fingerFor: fingerFor, baseOf: baseOf, score: score, passed: passed, Model: Model, MAXFLOORS: MAXFLOORS, within: within, SENT: SENT};
if (typeof module !== "undefined") module.exports = api; else root.Core = api;
})(this);

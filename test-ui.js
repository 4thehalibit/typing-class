// run: node test-ui.js  - plays the whole app in a fake browser (jsdom), including failure paths
const {JSDOM,VirtualConsole}=require("jsdom"),assert=require("assert"),fs=require("fs"),path=require("path").join(__dirname,"index.html");
const html=fs.readFileSync(path,"utf8").replace(/<script src="([^"?]+)[^"]*"><\/script>/g,(_,f)=>"<script>"+fs.readFileSync(__dirname+"/"+f,"utf8").replace(/<\/script>/g,"<\\/script>")+"<\/script>");
const wins=[];
// boot a fresh page (scripts inlined so localStorage works); seed = {storageKey: string} to pre-load saved data
function boot(seed,opt){
 opt=opt||{};const errs=[],vc=new VirtualConsole();vc.on("jsdomError",e=>errs.push(e.message));
 const dom=new JSDOM(html,{url:"http://localhost/",runScripts:"dangerously",pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
  Object.keys(seed||{}).forEach(k=>w.localStorage.setItem(k,seed[k]));w.scrollTo=()=>{};if(opt.noStorage)Object.defineProperty(w,"localStorage",{get(){throw new Error("blocked")}});
 }});
 const w=dom.window;wins.push(w);w.addEventListener("error",e=>errs.push(e.message));return {w,d:w.document,errs};
}
const kdown=(w,k,o)=>w.document.dispatchEvent(new w.KeyboardEvent("keydown",Object.assign({key:k,bubbles:true,cancelable:true},o||{})));
function clock(w){const c={t:1e12};w.Date.now=()=>c.t;return c}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function main(){
 const {w,d,errs}=boot();
 {
  const $=id=>d.getElementById(id), key=k=>d.dispatchEvent(new w.KeyboardEvent("keydown",{key:k,bubbles:true,cancelable:true}));
  const btns=[...d.querySelectorAll(".lesson")];
  assert.strictEqual(btns.length,41); assert(!btns[0].disabled && btns[1].disabled);
  assert(!$("welcome").classList.contains("hidden")&&$("units").classList.contains("hidden")&&$("nexthero").classList.contains("hidden"),"first run shows welcome only");
  assert(d.querySelectorAll("details.locked .lesson[disabled][aria-label]").length>=30,"locked units collapsed with aria-labels");
  // open lesson 0 via click, intro -> Enter -> play
  btns[0].click(); assert(!$("intro").classList.contains("hidden"));
  key("Enter"); assert(!$("play").classList.contains("hidden"));
  let cur=w.__app.getCur(); assert(cur.text.length>50);
  // type 6 correct, then a wrong key: floors grow then one falls
  for(let i=0;i<8;i++)key(cur.text[i]); assert.strictEqual(cur.model.floors,2); assert.strictEqual($("floors").children.length,2);
  const wrong=cur.text[8]==="x"?"y":"x"; key(wrong); assert.strictEqual(cur.model.floors,1); assert.strictEqual(cur.errors,1); assert(/highlighted key.*use your/.test($("coach").textContent),$("coach").textContent);
  assert(d.querySelectorAll(".piece.fall").length===1);
  assert.strictEqual(cur.pos,8,"wrong key must not advance");
  // finish perfectly -> result
  for(let i=8;i<cur.text.length;i++)key(cur.text[i]);
  assert(!$("result").classList.contains("hidden")); assert(/Lesson complete/.test($("result").textContent),$("result").textContent);
  assert(/words a minute with [0-9]+% right/.test($("result").textContent)&&d.querySelectorAll(".starrow .star").length===3);
  $("tomenu").click(); assert($("welcome").classList.contains("hidden")&&/Lesson 1.2/.test($("nexthero").textContent),"hero points at next lesson"); assert(/1 of 6|1\/6 done/.test($("units").textContent));
  assert(![...d.querySelectorAll(".lesson")][1].disabled,"lesson 2 should unlock");
  // every lesson plays through without errors (unlock all first)
  $("unlock").click();
  for(let i=0;i<41;i++){
    w.__app.start(i); key("Enter"); cur=w.__app.getCur();
    for(const c of cur.text){ key(c); if(w.__app.getCur().over)break; }
    assert(w.__app.getCur().over,"lesson "+i+" did not finish");
    assert(!$("result").classList.contains("hidden"),"no result "+i);
    assert($("kb").querySelectorAll(".key").length>=44,"keyboard not drawn");
  }
  assert(!$("grad")||true); d.querySelector("#tomenu").click();
  assert(!$("grad").classList.contains("hidden"),"graduation panel should show"); assert(/monkeytype/i.test($("grad").innerHTML));
  assert.deepStrictEqual(errs,[],errs.join("|"));
  d.querySelector("#statsbtn").click(); assert(!$("stats").classList.contains("hidden"));
  assert.strictEqual(d.querySelectorAll("#tiles .tile").length,8); assert(d.querySelectorAll("#heat .key.heat").length>=30);
  assert(d.querySelectorAll("#heat .key.heat:not(.dim)").length>10,"heat map has data"); assert($("chartW").innerHTML.includes("polyline"),"wpm chart");
  assert(/lessons complete/.test($("tiles").textContent)); $("sback").click(); assert(!$("menu").classList.contains("hidden"));
  assert.deepStrictEqual(errs,[],errs.join("|"));
  // look and feel: theme, size, reduce motion apply to <html>, persist under their own key, and survive Reset
  const root=d.documentElement,set=(id,v)=>{const e=$(id);if(e.type==="checkbox")e.checked=v;else e.value=v;e.dispatchEvent(new w.Event("change"))};
  set("theme","contrast");set("size","l");set("motion",true);
  assert.strictEqual(root.getAttribute("data-theme"),"contrast");assert.strictEqual(root.getAttribute("data-size"),"l");assert.strictEqual(root.getAttribute("data-motion"),"reduced");
  set("theme","auto");assert(!root.hasAttribute("data-theme"),"auto removes data-theme");
  const css=require("fs").readFileSync(path.replace("index.html","style.css"),"utf8");
  assert(!/hsl\(|#[0-9a-f]{3,6}/i.test(require("fs").readFileSync(path.replace("index.html","app.js"),"utf8").replace(/hsl\([^)]*\)/g,"")),"app.js has no hard-coded hex colors");
  const mi=css.indexOf("@media (prefers-reduced-motion:no-preference)"),blk=css.slice(mi);assert(mi>0&&!/@keyframes/.test(css.slice(0,mi)),"keyframes only inside motion media");
  assert(blk.split(String.fromCharCode(10)).filter(l=>/animation:/.test(l)).every(l=>l.includes("data-motion=reduced")),"every animation gated by data-motion");
  console.log("e2e ok: 41 lessons typed through, unlocks, falling pieces, graduation links");
 }
}
const J=s=>JSON.stringify(s);
function typeAll(w,cur,wrongFirst){for(let i=0;i<(wrongFirst||0);i++)kdown(w,"~");for(const c of cur.text){kdown(w,c);if(w.__app.getCur().over)break}}
const saved=w=>JSON.parse(w.localStorage.getItem("typingclass2")||"{}");
const hid=(d,id)=>d.getElementById(id).classList.contains("hidden");
async function scenarios(){
 // R1: corrupted storage never blanks the app
 for(const bad of ["5",'"x"',"[]","null","not json",'{"stars":[]}','{"hist":{}}','{"stars":{"0":"NaN"},"keys":5,"hist":[null,1]}','{"best":{"0":null},"city":"x","all":"yes"}']){
  const {w,d,errs}=boot({typingclass2:bad});
  assert.deepStrictEqual(errs,[],bad+" threw: "+errs); assert.strictEqual(d.querySelectorAll(".lesson").length,41,"menu renders for "+bad);
  assert(!hid(d,"welcome"),"fresh start for "+bad);
  if(bad!=="null")assert(!hid(d,"storenote")&&/could not be read/.test(d.getElementById("storenote").textContent),"notice for "+bad); else assert(hid(d,"storenote"));
 }
 { // blocked storage: app works, user is told
  const {w,d,errs}=boot({}, {noStorage:true}); assert.deepStrictEqual(errs,[]);
  w.__app.start(0); kdown(w,"Enter"); typeAll(w,w.__app.getCur()); d.getElementById("tomenu").click();
  assert(!hid(d,"storenote")&&/will not be saved/.test(d.getElementById("storenote").textContent));
 }
 // R2: key repeat, Enter with Back focused, AltGr, Esc
 { const {w,d}=boot(); const $=id=>d.getElementById(id);
  w.__app.start(0); $("iback").focus(); kdown(w,"Enter"); assert(!hid(d,"intro")&&hid(d,"play"),"Enter on Back must not start the lesson");
  assert.strictEqual(d.activeElement,$("iback")); $("istart").focus(); kdown(w,"Enter"); assert(!hid(d,"play"),"Enter on Start starts");
  const cur=w.__app.getCur(); assert.strictEqual(d.activeElement,$("text"),"focus moves to the text"); assert(/Typing text, \d+ characters/.test($("text").getAttribute("aria-label")));
  kdown(w,cur.text[0]); kdown(w,"~",{repeat:true}); kdown(w,cur.text[1],{repeat:true});
  assert.strictEqual(cur.errors,0,"repeat counts nothing"); assert.strictEqual(cur.pos,1);
  kdown(w,"@",{ctrlKey:true,altKey:true}); assert.strictEqual(cur.errors,0,"Ctrl+Alt without AltGr is a shortcut, ignored");
  kdown(w,"@",{ctrlKey:true,altKey:true,modifierAltGraph:true}); assert.strictEqual(cur.errors,1,"AltGr typing counts");
  kdown(w,"a",{ctrlKey:true}); assert.strictEqual(cur.errors,1,"Ctrl+A ignored");
  kdown(w,"Escape"); assert(!hid(d,"menu")&&d.activeElement===d.querySelector("h1"),"Esc returns to the lessons list with focus on heading");
 }
 { const {w,d}=boot({typingclass2:J({all:true})}),$=id=>d.getElementById(id),c=clock(w); // timed lesson: 60s cutoff
  w.__app.start(39); kdown(w,"Enter"); const cur=w.__app.getCur(); kdown(w,cur.text[0]); c.t+=30000; kdown(w,cur.text[1]); assert.strictEqual(cur.correct,2);
  c.t+=31000; kdown(w,cur.text[2]); assert(cur.over,"key after 60s finishes"); assert.strictEqual(cur.correct,2,"late key is not counted");
  assert(!hid(d,"result")&&d.activeElement===$("result")&&$("result").getAttribute("role")==="status","result owns focus and is announced");
  const sc=saved(w).hist.pop(); assert.strictEqual(sc.ms,60000,"elapsed is capped at the limit");
 }
 // R3: Caps Lock banner and focus-loss pause
 { const {w,d}=boot(),$=id=>d.getElementById(id),c=clock(w); w.__app.start(0); kdown(w,"Enter"); const cur=w.__app.getCur();
  kdown(w,cur.text[0],{modifierCapsLock:true}); assert(/Caps Lock is on/.test($("notice").textContent),"banner"); assert.strictEqual($("notice").getAttribute("role"),"alert");
  d.dispatchEvent(new w.KeyboardEvent("keyup",{key:"CapsLock"})); assert.strictEqual($("notice").textContent,"","banner clears");
  const t0=cur.t0; w.dispatchEvent(new w.Event("blur")); assert(/Paused/.test($("notice").textContent)); c.t+=20000;
  const pos=cur.pos; kdown(w,cur.text[pos]); assert.strictEqual(cur.pos,pos,"waking key is not typed"); assert.strictEqual(cur.t0,t0+20000,"clock skips the pause"); assert.strictEqual($("notice").textContent,"");
  w.dispatchEvent(new w.Event("blur")); w.dispatchEvent(new w.Event("blur")); c.t+=5000; $("play").click(); assert.strictEqual(cur.t0,t0+25000);
 }
 // R4/R9: failing a lesson, speed gate, graduation accuracy
 { const {w,d}=boot(),$=id=>d.getElementById(id); w.__app.start(0); kdown(w,"Enter"); typeAll(w,w.__app.getCur(),25);
  assert(/Almost there/.test($("result").textContent)&&/more correct keys/.test($("result").textContent),$("result").textContent); assert.strictEqual($("again").tagName,"BUTTON"); assert(!$("nxt"));
  $("tomenu").click(); assert(d.querySelectorAll(".lesson")[1].disabled,"lesson 2 stays locked"); const p=saved(w); assert.deepStrictEqual(p.stars,{}); assert.deepStrictEqual(p.city,{},"no building for a failed try"); assert.strictEqual(p.hist.length,1);
  assert(!hid(d,"welcome"),"still the first run");
 }
 { const {w,d}=boot({typingclass2:J({all:true})}),$=id=>d.getElementById(id),c=clock(w); w.__app.start(33); kdown(w,"Enter"); const cur=w.__app.getCur();
  kdown(w,cur.text[0]); c.t+=3600000; typeAll(w,cur); assert(cur.over&&/Almost there/.test($("result").textContent)&&/more words a minute/.test($("result").textContent),$("result").textContent);
  assert.strictEqual(saved(w).stars[33],undefined,"speed gate: no star");
 }
 { const {w,d}=boot({typingclass2:J({all:true})}),c=clock(w); w.__app.start(40); kdown(w,"Enter"); const cur=w.__app.getCur();
  kdown(w,cur.text[0]); for(let i=0;i<Math.round(cur.text.length*.07);i++)kdown(w,"~"); // about 93% accuracy
  for(let i=1;i<cur.text.length&&!cur.over;i++){kdown(w,cur.text[i]);c.t+=100;}
  if(!cur.over){c.t+=60000;kdown(w,"a")}
  const sc=saved(w).hist.pop(); assert(sc.a<95&&sc.a>=92,"setup: accuracy between 92 and 95, was "+sc.a+" wpm "+sc.w); assert(!saved(w).stars[40],"graduation needs 95%, not 92%");
 }
 // R9: weak keys from the UI, reset, unlock persistence across reload
 { const {w,d}=boot({typingclass2:J({all:true,keys:{q:[10,5],e:[100,1]}})}),$=id=>d.getElementById(id);
  assert(/q/.test($("weaknote").textContent)); $("weak").click(); assert(!hid(d,"intro")&&/q/.test($("ichips").textContent)); kdown(w,"Enter"); assert(w.__app.getCur().text.indexOf("q")>=0,"weak drill has q");
 }

 // weak drill "Try again" once keys are no longer weak must stay a weak drill (nothing saved under lesson -1)
 { const {w,d}=boot({typingclass2:J({all:true,keys:{q:[0,3]}})}),$=id=>d.getElementById(id); $("weak").click(); kdown(w,"Enter");
  for(let r=0;r<4;r++){ const c=w.__app.getCur(); for(const ch of c.text){ kdown(w,ch); if(c.over)break; } $("again").click(); }
  assert(w.__app.getCur().weak,"again keeps weak drill"); assert(!/"-1"/.test(w.localStorage.getItem("typingclass2")),"no stars for lesson -1"); }
 { const {w,d}=boot(),$=id=>d.getElementById(id); $("weak").click(); assert(hid(d,"intro")&&/No trouble keys/.test($("weaknote").textContent),"weak button with no data"); }
 { const a=boot(),$=id=>a.d.getElementById(id); $("unlock").click(); assert(saved(a.w).all===true);
  const b=boot({typingclass2:a.w.localStorage.getItem("typingclass2")}); assert([...b.d.querySelectorAll(".lesson")].every(x=>!x.disabled),"unlock-all survives a reload");
  b.d.getElementById("theme").value="dark"; b.d.getElementById("theme").dispatchEvent(new b.w.Event("change"));
  b.w.confirm=()=>false; b.d.getElementById("reset").click(); assert.strictEqual(saved(b.w).all,true,"cancelled reset keeps progress");
  b.w.confirm=()=>true; b.d.getElementById("reset").click(); assert.strictEqual(saved(b.w).all,false); assert(!hid(b.d,"welcome")); assert(/dark/.test(b.w.localStorage.getItem("typingclass-settings")),"reset keeps look and feel");
 }
 // R5/R6: reduced motion drops fallen pieces at once; spoken errors are sparse; aria
 { const {w,d}=boot(),$=id=>d.getElementById(id); w.__app.start(0); kdown(w,"Enter"); const cur=w.__app.getCur();
  for(let i=0;i<4;i++)kdown(w,cur.text[i]); kdown(w,"~"); assert.strictEqual(d.querySelectorAll(".piece.fall").length,1,"animated fall by default");
  assert(/Press the highlighted key/.test($("coach").textContent)&&/Press the highlighted key/.test($("sr").textContent),"first miss is spoken");
  const before=$("sr").textContent; kdown(w,"~"); assert.strictEqual($("sr").textContent,before,"second miss is not re-announced");
  $("motion").checked=true; $("motion").dispatchEvent(new w.Event("change"));
  for(let i=4;i<8;i++)kdown(w,cur.text[i]); kdown(w,"~"); assert.strictEqual(d.querySelectorAll(".piece.fall").length,1,"reduced motion: the old fall is the only one left");
  for(let i=8;i<12;i++)kdown(w,cur.text[i]); const n=d.querySelectorAll(".piece").length; kdown(w,"~"); assert(d.querySelectorAll(".piece").length<n&&d.querySelectorAll(".piece.fall").length<=1,"reduced motion: piece removed at once");
  const css=fs.readFileSync(__dirname+"/style.css","utf8"); assert(/@media \(prefers-reduced-motion:no-preference\)/.test(css)&&/text-decoration:underline wavy/.test(css),"motion media + non-colour error cue");
  assert(d.querySelector("#city").getAttribute("aria-hidden")==="true"&&d.querySelector("#scene").getAttribute("aria-hidden")==="true");
  $("back").click(); const b=d.querySelector(".lesson"); assert(/1\.1 Index fingers, 0 of 3 stars/.test(b.getAttribute("aria-label")),b.getAttribute("aria-label"));
 }
 // navigation bar: present on every page, marks the current page, and works mid-lesson
 { const {w,d}=boot(); const $=id=>d.getElementById(id), cur=()=>[...d.querySelectorAll("nav button[aria-current=page]")].map(b=>b.id).join(",");
   const nav=d.querySelector("header.nav nav"); assert(nav&&nav.getAttribute("aria-label")==="Main"&&!nav.closest("section"),"nav is outside every page");
   assert.deepStrictEqual([...nav.querySelectorAll("button")].map(b=>b.textContent),["Lessons","Practice","Stats","Settings"]);
   assert.strictEqual(cur(),"navlessons");
   $("navsettings").click(); assert(!hid(d,"settings")&&hid(d,"menu")&&cur()==="navsettings","settings page");
   assert($("theme")&&$("size")&&$("motion")&&$("unlock")&&$("reset"),"settings page holds the options");
   assert(d.querySelectorAll("#sites a").length===6,"graduation sites listed in settings"); assert(/US QWERTY/.test($("settings").textContent));
   $("theme").value="dark"; $("theme").dispatchEvent(new w.Event("change")); assert.strictEqual(d.documentElement.getAttribute("data-theme"),"dark","theme still changes from settings");
   $("statsbtn").click(); assert(!hid(d,"stats")&&hid(d,"settings")&&cur()==="statsbtn","stats page");
   $("navlessons").click(); assert(!hid(d,"menu")&&cur()==="navlessons");
   $("navpractice").click(); assert(!hid(d,"menu"),"practice with no trouble keys stays on lessons"); assert(/No trouble keys yet/.test($("weaknote").textContent));
   // mid-lesson: nav leaves the lesson, later keystrokes do nothing
   w.__app.start(0); d.dispatchEvent(new w.KeyboardEvent("keydown",{key:"Enter",bubbles:true})); assert(!hid(d,"play")); const c0=w.__app.getCur();
   $("navsettings").click(); assert(hid(d,"play")&&!hid(d,"settings")&&cur()==="navsettings");
   d.dispatchEvent(new w.KeyboardEvent("keydown",{key:c0.text[0],bubbles:true})); assert.strictEqual(c0.pos,0,"typing after leaving does nothing");
   d.querySelector("h1 a").click(); assert(!hid(d,"menu")&&cur()==="navlessons","brand link goes home");
   // keyboard users can tab to every nav button
   assert([...nav.querySelectorAll("button")].every(b=>b.tabIndex>=0&&b.type==="button"));
 }
 // R8: touch device banner
 { const {w,d}=boot(); w.matchMedia=q=>({matches:q==="(pointer:coarse)"}); w.__app.menu(); assert(!hid(d,"nokb"),"needs-a-keyboard banner");
   w.matchMedia=q=>({matches:q==="(pointer:fine)"||q==="(any-pointer:fine)"}); w.__app.menu(); assert(hid(d,"nokb"));
 }
}
function fail(e){console.error(e);wins.forEach(w=>{try{w.close()}catch(_){}});process.exit(1)}
try{main()}catch(e){fail(e)}
scenarios().then(()=>{console.log("scenarios ok: corrupted storage, key repeat, AltGr, Enter, timed cutoff, Caps Lock, pause, failed lessons, speed gate, graduation accuracy, weak keys, reset, reload, motion, touch");wins.forEach(w=>w.close());process.exit(0)},fail);

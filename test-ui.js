// run: npm i jsdom@22 && node test-ui.js  - types every lesson through the real page in a fake browser
const {JSDOM}=require("jsdom"),assert=require("assert"),path=require("path").join(__dirname,"index.html");
JSDOM.fromFile(path,{runScripts:"dangerously",resources:"usable",pretendToBeVisual:true}).then(dom=>{
 const w=dom.window,d=w.document;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=()=>{};
 const errs=[];w.addEventListener("error",e=>errs.push(e.message));
 w.addEventListener("load",()=>setTimeout(()=>{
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
  w.close();
 },300));
}).catch(e=>{console.error(e);process.exit(1)});

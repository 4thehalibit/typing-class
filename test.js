// run: node test.js  (loads index.html's script with a stub DOM, checks lesson generation + scoring)
var fs=require("fs"),assert=require("assert");
var src=fs.readFileSync(__dirname+"/index.html","utf8").match(/<script>([\s\S]*)<\/script>/)[1];
var el=function(){return{style:{},classList:{toggle(){},add(){},remove(){}},set innerHTML(v){},set textContent(v){},set onclick(v){}}};
global.document={getElementById:el,addEventListener(){},querySelector(){return null}};
global.localStorage={getItem(){return null},setItem(){}};
global.confirm=()=>false;
var m=new Function("module",src+";return module.exports")({exports:{}});
for(var i=0;i<m.TOTAL;i++)for(var r=0;r<20;r++){
  var t=m.makeText(i),ok=i<m.FJ.length?m.unlockedLetters(i)+" ":"abcdefghijklmnopqrstuvwxyz .";
  assert(t.length>20,"lesson "+i+" too short");
  t.split("").forEach(c=>assert(ok.indexOf(c)>=0,"lesson "+i+" has locked char '"+c+"' in: "+t));
  if(i<m.FJ.length)assert(m.FJ[i].l.split("").some(c=>t.indexOf(c)>=0),"lesson "+i+" never uses a new key");
}
assert.deepStrictEqual(m.score(98,2,60000),{acc:98,wpm:20,stars:3});
assert.strictEqual(m.score(90,10,1000).stars,0);
console.log("ok: "+m.TOTAL+" lessons");

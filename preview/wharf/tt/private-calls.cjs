'use strict';
// This local build has no template strings. A name also present in a literal,
// regular expression, property or exported reference is deliberately left alone.
module.exports=function shorten(source){
  const names=new Map();
  for(const [,name] of source.matchAll(/\bfunction ([A-Za-z]\w{3,})\(/g)){
    if(name!=='inspectWeek')names.set(name,0);
  }
  const word=/[A-Za-z_$][\w$]*/g;
  const token=/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|\/(?:\\.|[^/\n\\])+\/[gimuy]*|[A-Za-z_$][\w$]*/g;
  // Slashes can also be division. If a slash pair encloses code, exclude
  // every name inside from shortening instead of guessing its purpose.
  const seen=new Map();
  for(const m of source.matchAll(token)){
    const [item]=m;
    if(/^['"/]/.test(item))continue;
    if(!names.has(item))continue;
    const i=m.index;
    if(source[i-1]==='.'||source[i+item.length]!=='(')names.delete(item);
    else seen.set(item,(seen.get(item)||0)+1);
  }
  for(const [name] of source.matchAll(word))if(names.has(name))names.set(name,names.get(name)+1);
  const ids=new Map();
  let index=0;
  for(const [name,count] of [...names].sort((a,b)=>b[1]-a[1])){
    if(count!==seen.get(name)||!count)continue;
    let id;
    do { id='$'+(index++).toString(36); } while(source.includes(id));
    ids.set(name,id);
  }
  return source.replace(word,w=>ids.get(w)||w);
};

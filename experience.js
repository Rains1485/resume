"use strict";
const $=id=>document.getElementById(id);
const panel=$("panel"),modal=document.querySelector("dialog"),thread=$("thread"),suggestions=$("suggestions"), query=$("query");
const shop=document.body.classList.contains("guide");
const prefix=shop?"zmz-guide-v1:":"zmz-closet-v1:";
const byId=new Map(goods.map(x=>[x.id,x]));
const money=n=>"¥"+n.toLocaleString("zh-CN",{maximumFractionDigits:2});
const read=(key,defaultValue)=>{
  try {return JSON.parse(localStorage.getItem(prefix+key))??defaultValue;}catch{return defaultValue;}
};
function storeLocal(key,value){
  try{localStorage.setItem(prefix+key,JSON.stringify(value));}catch{notify("存储受限，当前页面仍可使用");}
}
function node(tag,text,cls){
  const n=document.createElement(tag);
  if(text!=null)n.textContent=text;
  if(cls)n.className=cls;
  return n;
}
function button(label,fn,cls){
  const b=node("button",label,cls);
  b.type="button";b.onclick=fn;return b;
}
function actions(...items){
  const a=node("div",null,"actions");a.append(...items);return a;
}
function photo(item,cls){
  const img=node("img",null,cls);img.alt=item.name;img.src="catalog/"+item.id+".webp";
  img.loading="lazy";return img;
}
function say(text){thread.append(node("div",text,"reply"))}
function choices(...labels){
  suggestions.replaceChildren(...labels.map(x=>button(x,()=>send(x))));
}
function show(title,...items){
  $("sheet-title").textContent=title;
  panel.replaceChildren(...items);if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function selector(label,items){
  const field=node("label",label),sel=node("select");
  items.forEach((s,i)=>sel.add(new Option(s,i)));
  field.append(sel);return [field,sel];
}
let timer;
function notify(msg){
  const t=document.querySelector(".toast");t.textContent=msg;t.hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,2300);
}
$("close").onclick=()=>modal.close();
modal.onclick=e=>{
  const r=modal.getBoundingClientRect();
  if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close();
};
function send(q){
  q=q.trim().slice(0,160);
  if(!q)return;
  if(modal.open)modal.close();
  thread.append(node("div",q,"user"));
  suggestions.replaceChildren();
  respond(q);
  const main=document.querySelector("main");
  requestAnimationFrame(()=>{
    const turns=thread.querySelectorAll(".user");
    const start=turns[turns.length-1];
    main.scrollTop+=start.getBoundingClientRect().top-main.getBoundingClientRect().top-10;
  });
}
$("composer").onsubmit=e=>{
  e.preventDefault();send(query.value);query.value="";
};
$("restart").onclick=()=>{
  modal.close();thread.replaceChildren();query.value="";document.querySelector("main").scrollTop=0;begin();
};
function parseBudget(s){
  if(/不限预算|预算不限|价格不限|不限价|取消预算/.test(s))return 0;
  const digits="零一二三四五六七八九";
  s=s.replace(/([一二两三四五六七八九])(万|千|百)([一二三四五六七八九])?/g,(_,n,u,t)=>{
    const mul={万:10000,千:1000,百:100}[u];
    return (n==="两"?2:digits.indexOf(n))*mul+(t?digits.indexOf(t)*mul/10:0);
  });
  const k=s.match(/(\d+(?:\.\d+)?)\s*([kK千万])/);
  if(k)return Number(k[1])*(k[2]==="万"?10000:1000);
  const match=s.match(/(?:预算|最多|不超[过]?|上限|控制在|低于|不高于|改为|加到|降到|调到|小于|[¥￥])\s*(\d{1,7})|(\d{1,7})\s*(?:元|块|以内|以下|左右|之内)/);
  if(match)return Number(match[1]||match[2]);
  const plain=s.match(/(?:^|[^\da-z])(\d{3,6})(?![\da-z英寸])/i);
  return plain?Number(plain[1]):undefined;
}
function ordinal(s){
  const m=s.match(/(?:^|第)([1-9一二三四五六七八九])(?:个|件|款|笔|双|台|种|单|$)/);
  if(!m)return -1;
  return "一二三四五六七八九123456789".indexOf(m[1])%9;
}
function productCards(items){
  const cards=node("div",null,"cards");
  for(const p of items){
    const block=node("article",null,"product");
    block.append(photo(p),node("strong",p.name),node("small",shop?p.cat+" · "+p.options.length+" 种规格":p.color+"色 · "+p.sex),node("b",money(p.price)+(shop&&p.options.length>1?" 起":"")));
    const buttons=[button("看详情",()=>detail(p))];
    if(shop)buttons.push(button("加入购物车",()=>detail(p,true),"solid"));
    else buttons.push(button("同款颜色",()=>variants(p),"solid"));
    block.append(actions(...buttons));cards.append(block);
  }
  thread.append(cards);
}
function compare(items){
  if(!items.length){say("先挑几款商品，再来比较。");return;}
  const lowest=Math.min(...items.map(p=>p.price));
  say(items.map((p,i)=>(i+1)+" · "+p.name+"  "+money(p.price)+(p.price===lowest?"（最低）":"")+"\n"+(shop?p.options[0][0]:p.color+"色 · "+p.sizes.join(" / "))).join("\n\n"));
}

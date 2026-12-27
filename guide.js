"use strict";
let cart=read("cart",[]).filter(row=>byId.get(row.id)?.options[row.option]&&Number.isInteger(row.qty)&&row.qty>0);
let pref=read("pref",{}),current,recent,offset;
const homeChoices=()=>choices("8000 元内的轻薄本","900 元以内的运动鞋","推荐降噪耳机","看看手机","浏览商品库");
function begin(){current={};recent=[];offset=0;homeChoices();}
function updateCart(){
  $("amount").textContent=cart.reduce((n,x)=>n+x.qty,0);
  storeLocal("cart",cart);
}
function detail(p,adding=false){
  const [field,sel]=selector("选择规格",p.options.map(([name,price])=>name+" · "+money(price)));
  const price=node("strong",null,"price");
  const hint=node("small");
  function refresh(){
    const value=p.options[sel.selectedIndex][1];
    price.textContent=money(value);
    hint.textContent=current.budget&&value>current.budget?"这项规格超出本轮预算 "+money(value-current.budget)+"。":"演示商品，价格以所选规格为准。";
  }
  sel.onchange=refresh;refresh();
  const add=button("确认加入购物车",()=>{
    const option=sel.selectedIndex;
    const existing=cart.find(x=>x.id===p.id&&x.option===option);
    if(existing)existing.qty++;else cart.push({id:p.id,option,qty:1});
    updateCart();modal.close();notify("已加入购物车");
  },"solid");
  show(adding?"选择规格":"商品详情",photo(p,"large"),node("strong",p.name),price,field,hint,actions(add,button("返回导购",()=>modal.close())));
}
function viewCart(){
  const nodes=[];let total=0;
  for(const x of cart){
    const p=byId.get(x.id),[option,cost]=p.options[x.option];
    const row=node("div",null,"item"),body=node("div");
    total+=Math.round(cost*100)*x.qty;
    function change(amount){
      x.qty+=amount;
      cart=cart.filter(v=>v.qty>0);
      updateCart();viewCart();
    }
    const dec=button("−",()=>change(-1)),inc=button("+",()=>change(1));
    dec.setAttribute("aria-label","减少数量");inc.setAttribute("aria-label","增加数量");
    dec.disabled=x.qty===1;
    body.append(node("strong",p.name),node("small",option+" · "+money(cost)),actions(dec,node("span",x.qty),inc,button("删除",()=>change(-x.qty))));
    row.append(photo(p),body);nodes.push(row);
  }
  if(!cart.length)nodes.push(node("p","还没有商品。选中喜欢的商品，确认规格后加入购物车。"));
  else nodes.push(node("strong","合计 "+money(total/100),"price"),node("small","此购物车保存在当前浏览器，不会产生真实订单。"));
  nodes.push(button("继续选购",()=>modal.close(),"solid"));
  show("购物车 · "+$("amount").textContent+" 件",...nodes);
}
function preferences(){
  const budget=node("input");budget.type="number";budget.min="1";budget.max="1000000";budget.placeholder="不限";
  budget.value=pref.budget||"";
  const label=node("label","常用预算上限（元）");label.append(budget);
  const brand=node("input");brand.maxLength=25;brand.placeholder="例如 华为、联想、Apple，填写一个品牌";brand.value=pref.brand||"";
  const bl=node("label","优先品牌");bl.append(brand);
  show("购物偏好",node("p","偏好只保存在本机。对话中指定的条件优先。","note"),label,bl,actions(button("保存偏好",()=>{
    if(!budget.reportValidity())return;
    pref={budget:Number(budget.value),brand:brand.value.trim()};storeLocal("pref",pref);
    current={};recent=[];modal.close();notify("已保存，下次选品生效");homeChoices();
  },"solid"),button("清除偏好",()=>{
    pref={};storeLocal("pref",pref);current={};recent=[];modal.close();notify("偏好已清除");homeChoices();
  })));
}
const groups=[
  ["笔记本电脑",/笔记本|游戏本|轻薄本|电脑|办公本|macbook|thinkbook|thinkpad|matebook/i,/笔记本电脑/],
  ["平板电脑",/平板|ipad/i,/平板电脑/],
  ["手机",/手机|iphone/i,/智能手机/],
  ["耳机",/耳机|耳麦|airpods/i,/耳机/],
  ["音箱",/音箱|音响/,/音箱/],
  ["跑步鞋",/跑鞋|跑步鞋|慢跑|马拉松/,/跑步鞋/],
  ["篮球鞋",/篮球鞋/,/篮球鞋/],
  ["运动鞋",/运动鞋|球鞋/,/运动鞋|运动休闲鞋|跑步鞋|篮球鞋|徒步鞋/],
  ["鞋",/鞋/,/鞋/],["背包",/背包|书包|双肩包/,/背包|双肩包/],
  ["手表",/手表|腕表/,/腕表|手表/],["化妆水",/爽肤水|化妆水|神仙水/,/化妆水/],
  ["美妆",/美妆|护肤/,/精华|面霜|眼霜|化妆水|防晒|面膜|洁面/],
  ["服装",/衣服|服装/,/女装|男装|短袖|卫衣|T恤|裤/]
];
const categories=[...new Set(goods.map(p=>p.cat))].sort((a,b)=>b.length-a.length);
const brandNames=["苹果","华为","联想","小米","三星","耐克","阿迪达斯","戴尔","华硕",...goods.map(p=>p.brand)].filter(s=>s.length>1).sort((a,b)=>b.length-a.length);
const normalize=s=>s.toLowerCase().replace(/苹果|iphone|macbook|airpods|ipad/g,"apple").replace(/华为/g,"huawei").replace(/联想|thinkbook|thinkpad/g,"lenovo").replace(/小米/g,"xiaomi").replace(/三星/g,"samsung").replace(/耐克/g,"nike").replace(/阿迪达斯/g,"adidas").replace(/戴尔/g,"dell").replace(/华硕/g,"asus");
function matchesBrand(p,term){
  return normalize(p.name+" "+p.brand).includes(normalize(term));
}
function parse(q){
  const category=categories.find(c=>q.includes(c));
  const group=(q.includes("平板")?groups[1]:groups.find(g=>g[1].test(q)));
  const cat=group?.[0]||category;
  const brand=brandNames.find(b=>q.toLowerCase().includes(b.toLowerCase()));
  const budget=parseBudget(q);
  const focus=q.match(/轻薄|通勤|办公|上课|游戏|降噪|蓝牙|拍照|跑步|缓震|便宜|性价比|运动|学生/);
  if(cat&&cat!==current.cat)current=current.cat?{cat}:{cat,budget:current.budget,brand:current.brand};
  if(budget!==undefined)current.budget=budget;
  if(current.budget==null)current.budget=pref.budget;
  if(brand)current.brand=(/不要|排除|不想要|不喜欢|除了/.test(q)?"!":"")+brand;
  if(/品牌不限|不限品牌|全部品牌/.test(q))delete current.brand;
  if(focus)current.focus=focus[0];
  if(/不限用途|取消限制/.test(q))delete current.focus;
  return !!(cat||brand||budget!==undefined||focus||/不限|换一批|换一组|推荐|取消限制/.test(q));
}
function findProducts(q){
  const valid=parse(q);
  if(!valid&&!current.cat){
    const hits=goods.filter(p=>p.name.toLowerCase().includes(q.toLowerCase()));
    if(!hits.length){say("暂时没看懂品类。可以选一个示例，或在商品库里按名称查找。");homeChoices();return;}
    current={keyword:q};
  }else if(!valid){say("可以继续调整预算、品牌，或打开一款商品看详情。");choices("换一批","比较这几款","浏览商品库");return;}
  if(!current.cat&&!current.brand&&!current.keyword){
    say("想挑什么商品？"+(current.budget?"会按 "+money(current.budget)+" 以内筛选。":""));choices("笔记本电脑","运动鞋","耳机","手机","浏览商品库");return;
  }
  const f=current,group=groups.find(g=>g[0]===f.cat);
  const base=goods.filter(p=>{
    if(f.keyword&&!p.name.toLowerCase().includes(f.keyword.toLowerCase()))return false;
    if(f.cat){
      const inGroup=group?group[2].test(p.name+" "+p.cat):p.cat===f.cat;
      if(!inGroup||(f.cat==="耳机"&&p.name.includes("音箱"))||(f.cat==="音箱"&&p.name.includes("耳机")))return false;
    }
    if(f.brand&&(f.brand[0]==="!"?matchesBrand(p,f.brand.slice(1)):!matchesBrand(p,f.brand)))return false;
    return true;
  });
  const criteria=[f.cat||f.keyword,f.brand?.replace("!","排除 "),f.budget&&money(f.budget)+" 以内"].filter(Boolean).join(" · ");
  if(!base.length){
    recent=[];say("没有同时满足「"+criteria+"」的商品。要换个品牌或品类吗？");
    choices("品牌不限","浏览商品库");return;
  }
  const pool=base.filter(x=>!f.budget||x.price<=f.budget);
  if(!pool.length){
    const low=Math.min(...base.map(p=>p.price));
    recent=[];say("没有符合「"+criteria+"」的商品。当前最低起价是 "+money(low)+"，需要调整预算吗？");
    choices("预算改为 "+Math.ceil(low)+" 元","预算不限","浏览商品库");return;
  }
  const tag=/通勤|轻薄|办公|学生|上课/.test(f.focus)?/轻薄|商务|学习|便携|Air |X1 Carbon/:f.focus&&!/便宜|性价比/.test(f.focus)?new RegExp(f.focus):null;
  const score=p=>(!f.brand&&pref.brand&&matchesBrand(p,pref.brand)?1:0)+(tag&&tag.test(p.name)?2:0);
  pool.sort((a,b)=>score(b)-score(a)||a.price-b.price);
  offset=/换一批|换一组/.test(q)&&offset+3<pool.length?offset+3:0;
  recent=pool.slice(offset,offset+3);
  const note=tag&&pool.some(x=>tag.test(x.name))?"优先展示符合「"+f.focus+"」场景的款式。":tag?"商品资料未明确标注「"+f.focus+"」，以下仅按品类、品牌和价格筛选。":"同等条件下按起价从低到高排列。";
  say((criteria?criteria+"，":"")+"找到 "+pool.length+" 件。"+note);
  productCards(recent);
  choices(...(pool.length>3?["换一批"]:[]),...(recent.length>1?["比较这几款"]:[]),"查看第一款","查看购物车","浏览商品库");
}
function browse(){
  const list=node("div",null,"stack");
  const input=node("input");input.placeholder="搜索品牌、型号或品类";input.setAttribute("aria-label","搜索商品");
  const [field,filter]=selector("品类",["全部品类",...categories]);
  function render(){
    list.replaceChildren();
    const rows=goods.filter(p=>(!filter.selectedIndex||p.cat===categories[filter.selectedIndex-1])&&(p.name+" "+p.brand+" "+p.cat).toLowerCase().includes(input.value.toLowerCase().trim()));
    let n=0;
    function more(){
      for(const p of rows.slice(n,n+12)){
        const line=node("div",null,"item");
        line.append(photo(p),node("div",p.name+" · "+money(p.price)+" 起"),button("详情",()=>detail(p)));list.append(line);
      }
      n+=12;
      if(n<rows.length){const b=button("加载更多",()=>{b.remove();more()});list.append(b);}
    }
    more();if(!rows.length)list.append(node("p","没有匹配的商品，试试其他关键词。"));
  }
  filter.onchange=input.oninput=render;render();
  show("商品库 · "+goods.length+" 件",input,field,list);
}
function respond(q){
  if(/浏览商品库|所有商品|全部商品/.test(q)){browse();homeChoices();return;}
  if(/购物偏好|我的偏好/.test(q)){preferences();homeChoices();return;}
  const index=ordinal(q);
  if(recent.length&&/比较|对比|区别|哪.+便宜/.test(q)){
    compare(recent);choices("查看第一款",...(recent.length>1?["查看第二款"]:[]),"查看购物车","换一批");return;
  }
  if(index>=0||/加入购物车|加购/.test(q)){
    if(recent[index]||(index<0&&recent.length===1))detail(recent[index]||recent[0],/加购|加入/.test(q));
    else say("请在商品卡上选择想要的那一款。");
    choices(...(recent.length?["查看第一款","换一批"]:[]),"浏览商品库","查看购物车");return;
  }
  if(q.includes("购物车")){viewCart();homeChoices();return;}
  findProducts(q);
}
$("prefs").onclick=preferences;
$("cart").onclick=viewCart;
updateCart();begin();

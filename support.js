"use strict";
// Browser edition of the store: the same public catalog and example orders, no real customer data.
const orders=[
 {id:"A101",name:"白衬衫",size:"M",status:"已发货"},
 {id:"A102",name:"黑色运动鞋",size:"40",status:"待发货"},
 {id:"A103",name:"黑色运动鞋",size:"40",status:"已签收"},
 {id:"A104",name:"灰色卫衣",size:"M",status:"已签收"},
 {id:"A105-01",name:"帆布包",size:"均码",status:"已签收"},
 {id:"A105-02",name:"灰色围巾",size:"均码",status:"已签收"}
];
const sizes=o=>o.size==="40"?["38","39","41","42","43"]:["XS","S","L","XL","XXL"];
const categories=[...new Set(goods.map(p=>p.cat))];
const colors=[...new Set(goods.map(p=>p.color))].sort((a,b)=>b.length-a.length);
const inactive=new Set(read("hidden",[]));
const tickets=read("tickets",[]);
let exchange=read("exchange",true),pref=read("preferences",{});
let selected,draft,waiting,recent,filters,offset,manual;
const homeChoices=()=>choices("推荐一件卫衣","黑色运动鞋发货了吗？","灰色卫衣想换大一码","我的订单","售后进度","查看偏好");
function begin(){
  selected=draft=waiting=null;manual=false;recent=[];filters={...pref};offset=0;
  homeChoices();
}
function detail(p){
  show(p.name,photo(p,"large"),node("strong",p.brand+" · "+p.color+"色 · "+p.sex+"   "+money(p.price)),
    node("p","可选尺码  "+(p.sizes.join(" / ")||"请咨询客服")),
    actions(button("同款颜色",()=>variants(p)),button("记住我喜欢"+p.color+"色",()=>send("记住我喜欢"+p.color+"色"),"solid")));
}
function variants(p){
  const variants=goods.filter(x=>x.family===p.family&&!inactive.has(x.id));
  const box=node("div",null,"stack");
  for(const item of variants){
    const row=node("div",null,"item");
    row.append(photo(item),node("div",item.color+"色 · "+money(item.price)),button("详情",()=>detail(item)));box.append(row);
  }
  show("同款颜色",node("p",variants.length===1?"目前只有这一款颜色在售。":"当前在售 "+variants.length+" 个款色。"),box);
}
function constraints(q){
  const obj={};
  if(/短袖|t恤/i.test(q))obj.cat="T恤";
  if(/牛仔裤|裤子/.test(q))obj.cat="长裤";
  const cat=categories.find(c=>q.toLowerCase().includes(c.toLowerCase()));
  if(cat)obj.cat=cat;
  const color=colors.find(c=>q.includes(c));
  if(color)obj.color=/不要|排除|不喜欢/.test(q)?"!"+color:color;
  if(/不限颜色|颜色不限|所有颜色/.test(q))obj.color="";
  const budget=parseBudget(q);
  if(budget!==undefined)obj.budget=budget;
  if(/男款|男生|男士|男装/.test(q))obj.sex="男款";
  if(/女款|女生|女士|女装/.test(q))obj.sex="女款";
  const shape=q.match(/连帽|圆领|拉链|抓绒|宽松|保暖|短款/);
  if(shape)obj.shape=shape[0];
  const size=q.toUpperCase().match(/(?:^|[^A-Z])(XXL|XL|XS|S|M|L)(?:码|$)/);
  if(size)obj.size=size[1];
  return obj;
}
function description(f){
  return [f.sex,f.color&&(f.color.startsWith("!")?"排除"+f.color.slice(1):f.color)+"色",f.shape,f.cat,f.size&&f.size+"码",f.budget&&f.budget+" 元以内"].filter(Boolean).join(" · ");
}
function recommend(q){
  const next=constraints(q);
  if(next.cat&&next.cat!==filters.cat)filters={...pref};
  if(q==="清空筛选")filters={};
  filters={...filters,...next};
  if(/便宜|最低/.test(q))filters.cheap=true;
  const f=filters;
  const matches=goods.filter(p=>!inactive.has(p.id)&&(!f.cat||p.cat===f.cat)&&
    (!f.sex||p.sex===f.sex||p.sex==="中性")&&(!f.budget||p.price<=f.budget)&&
    (!f.shape||p.name.includes(f.shape))&&(!f.size||p.sizes.includes(f.size))&&
    (!f.color||(f.color.startsWith("!")?!p.color.includes(f.color.slice(1)):p.color.includes(f.color))));
  if(f.cheap)matches.sort((a,b)=>a.price-b.price);
  const families=new Set(),pool=[],rest=[];
  for(const p of matches){
    (families.has(p.family)?rest:pool).push(p);families.add(p.family);
  }
  pool.push(...rest);
  offset=/换一批|换一组|看看其他/.test(q)&&offset+3<pool.length?offset+3:0;
  recent=pool.slice(offset,offset+3);
  const label=description(f)||"在售服饰";
  if(!recent.length){
    say(label+" 暂时没有在售款。可以调整预算，或去掉颜色限制。");
    choices("预算不限","颜色不限","清空筛选");return;
  }
  say(label+"，有 "+families.size+" 款可选。"+(f.cheap?"已按价格从低到高排列。":""));
  productCards(recent);
  choices(...(pool.length>3?["换一批"]:[]),...(recent.length>1?["比较这几款"]:[]),...(!f.color?["黑色的，200 元以内"]:[]),"记住当前偏好","清空筛选","我的订单");
}
function orderList(list,kind){
  selected=draft=null;
  if(!list.length){waiting=null;say("没有找到这笔订单，请核对商品或订单号。");choices("我的订单","转人工");return;}
  if(list.length===1)return select(list[0],kind);
  waiting={list,kind};
  say("找到 "+list.length+" 笔订单，请点选一笔，或回复「第一个」。");
  const box=node("div",null,"orders");
  for(const o of list){
    const row=button("",()=>send(o.id),"order");
    row.append(node("small",o.id),node("strong",o.name),node("span",o.status+" ›"));box.append(row);
  }
  thread.append(box);choices("第一个","第二个","取消");
}
function select(o,kind){
  selected=o;waiting=null;draft=null;
  say(o.id+" · "+o.name+" · "+o.size+"  "+o.status+(o.status==="已签收"?"，已签收 2 天。":"。"));
  if(kind)return applyFor(kind);
  choices(...(o.status==="已签收"?["申请退货",...(o.size!=="均码"?["申请换货"]:[])]:[]),"我的订单","售后进度","转人工");
}
function applyFor(kind,q=""){
  const o=selected;
  if(!o)return orderList(orders,kind);
  const active=tickets.find(t=>t.id===o.id);
  if(active){say("这笔订单已有"+active.kind+"申请，当前"+active.status+"。");draft=null;choices("售后进度","我的订单");return;}
  if(o.status!=="已签收"||(kind==="换货"&&(!exchange||o.size==="均码"))){
    say(o.status!=="已签收"?"这笔订单尚未签收，暂时无法自助退换。":o.size==="均码"?"这件商品是均码，暂不支持换码。":"商家已暂停自助换货。");
    draft=null;choices("我的订单","转人工");return;
  }
  if(draft?.kind!==kind)draft={kind};
  if(/换大|换小|太小|太大|不合适/.test(q))draft.reason="尺码不合适";
  if(/不想要/.test(q))draft.reason="不想要了";
  if(/款式不喜欢/.test(q))draft.reason="款式不喜欢";
  if(kind==="换货"){
    const allowed=sizes(o);
    const size=q.toUpperCase().match(/(?:^|[^A-Z0-9])(XXL|XL|XS|S|M|L|38|39|40|41|42|43)(?![A-Z0-9])/);
    if(size)draft.size=size[1];
    if(/换大|换小/.test(q)&&!size)draft.size=o.size==="40"?(/换大/.test(q)?"41":"39"):(/换大/.test(q)?"L":"S");
    if(!allowed.includes(draft.size)){say("原尺码为 "+o.size+"，请选择希望换到的尺码。");choices(...allowed,"取消");return;}
  }
  if(!draft.reason){
    if(draft.ask&&q&&!/申请|确认|换货|退货/.test(q))draft.reason=q.slice(0,50);
    else {draft.ask=true;say("请补充"+kind+"原因。");choices("尺码不合适","款式不喜欢","不想要了","取消");return;}
  }
  draft.ready=true;
  say("请核对"+kind+"申请\n"+o.id+" · "+o.name+"  "+o.size+(draft.size?" → "+draft.size:"")+"\n原因 · "+draft.reason);
  choices("确认提交",...(kind==="换货"?["改尺码"]:[]),"取消");
}
function progress(){
  say(tickets.map(t=>t.ref+" · "+t.id+" "+t.name+"\n"+t.kind+(t.size?" → "+t.size:"")+" · "+t.status).join("\n\n")||"你还没有提交售后申请。");
  choices("我的订单","推荐一件卫衣");
}
function respond(q){
  if(/取消|重置|不换了|不退了|结束人工/.test(q)){begin();say("已退出本次操作，已提交的申请仍可查看。");return;}
  if(/转人工|人工客服|投诉/.test(q)){
    manual=true;draft=null;say("已生成模拟转接记录，可在右上角「商家工作台」接手回复。");choices("结束人工");return;
  }
  if(manual){say("消息已留在本次模拟会话，等待商家接手。");choices("结束人工");return;}
  if(/进度|售后记录/.test(q)){draft=null;progress();return;}
  if(/政策|规则|几天内/.test(q)){say("签收后 7 天内可申请退货"+(exchange?"或换货":"")+"，审核通过后再寄回。");choices("我的订单","转人工");return;}
  if(/运费|包邮|多久发货|发货时间/.test(q)){say(/运费|包邮/.test(q)?"模拟店铺满 199 元包邮，否则运费 8 元。":"通常付款后 48 小时内发货。");choices("我的订单","转人工");return;}
  if(/查看偏好|清除偏好|记住|我喜欢|我不喜欢/.test(q)){
    if(q==="清除偏好"){pref={};filters={};}
    else if(q!=="查看偏好"){pref=q==="记住当前偏好"?{...filters}:{...pref,...constraints(q)};filters={...pref};}
    storeLocal("preferences",pref);
    say(description(pref)?"已保存偏好 · "+description(pref):"没有保存偏好。试试「记住我喜欢黑色，预算200元」。");
    choices("按偏好推荐","推荐一件卫衣","清除偏好");return;
  }
  if(/^(确认提交|确认|确定提交)$/.test(q)){
    if(!selected||!draft?.ready){say("当前没有待确认的申请。");homeChoices();return;}
    if(tickets.some(t=>t.id===selected.id)||(!exchange&&draft.kind==="换货")){draft=null;say("申请状态或店铺规则已变更，请重新选择。");homeChoices();return;}
    const ref="R"+(1001+tickets.length);
    tickets.push({...draft,ref,id:selected.id,name:selected.name,status:"待审核"});
    storeLocal("tickets",tickets);draft=null;
    say("模拟申请 "+ref+" 已提交，等待商家审核。");choices("售后进度","我的订单");return;
  }
  const id=q.toUpperCase().match(/[A-Z]\d{3,}(?:-\d+)?/)?.[0];
  const kind=/换货|换大|换小|换成|换一件|换码/.test(q)?"换货":/退货|退款|想退|退掉/.test(q)?"退货":null;
  if(id){const o=orders.find(o=>o.id===id);return o?select(o,kind||waiting?.kind):orderList([]);}
  const index=ordinal(q);
  if(waiting&&index>=0){
    if(waiting.list[index])select(waiting.list[index],kind||waiting.kind);
    else {say("请从上面的订单中选择。");choices(...waiting.list.map(o=>o.id));}return;
  }
  const orderIntent=/订单|我买|买的|发货|物流|签收|查单|快递/.test(q);
  if(orderIntent||kind){
    const terms=["卫衣","运动鞋","衬衫","帆布包","围巾","鞋","黑","灰","白"].filter(t=>q.includes(t));
    if(/我的订单|所有订单|全部订单/.test(q)&&!terms.length)return orderList(orders,kind);
    if(!terms.length&&selected)return kind?applyFor(kind,q):select(selected);
    const status=["已签收","待发货","已发货"].find(s=>q.includes(s));
    const candidates=waiting&&!terms.length?waiting.list:orders;
    const list=candidates.filter(o=>terms.every(t=>o.name.includes(t))&&(!status||status===o.status));
    if(kind&&list.length===1){selected=list[0];waiting=draft=null;return applyFor(kind,q);}
    return orderList(list,kind||waiting?.kind);
  }
  if(draft){
    if(q==="改尺码"){draft.size=null;draft.ready=false;}
    return applyFor(draft.kind,q);
  }
  if(/比较|对比|区别/.test(q)&&recent.length){compare(recent.filter(p=>!inactive.has(p.id)));choices("换一批","最便宜的","我的订单");return;}
  if(recent[index]){detail(recent[index]);choices("换一批","比较这几款");return;}
  if(Object.keys(constraints(q)).length||/推荐|挑选|换一批|看看|便宜|清空筛选|衣服|选款|买一件/.test(q)){
    waiting=selected=null;return recommend(q);
  }
  say("可以说出想找的衣服、颜色和预算，或查一笔订单。");homeChoices();
}
function desk(){
  const controls=node("div",null,"stack"),stat=node("div",null,"note");
  const toggle=node("input");toggle.type="checkbox";toggle.checked=exchange;
  toggle.onchange=()=>{exchange=toggle.checked;storeLocal("exchange",exchange);};
  const field=node("label","允许签收后 7 天内自助换货","switch");field.prepend(toggle);
  const search=node("input");search.placeholder="按品类、颜色、款号搜索";search.setAttribute("aria-label","查找商品");
  const refresh=()=>{
    stat.textContent=(goods.length-inactive.size)+" 个款色在售 · "+tickets.filter(t=>t.status==="待审核").length+" 笔待审核。更改仅对本浏览器有效。";
    controls.replaceChildren();
    const term=search.value.trim().replace(/色/g,"").toLowerCase();
    const matches=goods.filter(x=>[x.color+x.name,x.color+x.cat,x.id].some(value=>value.toLowerCase().includes(term)));
    let n=0;
    function more(){
      for(const p of matches.slice(n,n+15)){
        const row=node("div",null,"item");
        const flip=button(inactive.has(p.id)?"上架":"下架",()=>{
          if(inactive.has(p.id))inactive.delete(p.id);else inactive.add(p.id);
          storeLocal("hidden",[...inactive]);flip.textContent=inactive.has(p.id)?"上架":"下架";
          stat.textContent=(goods.length-inactive.size)+" 个款色在售，下次推荐时生效。";
        });
        row.append(photo(p),node("div",p.color+"色"+p.name+" · "+money(p.price)),flip);controls.append(row);
      }
      n+=15;
      if(n<matches.length){const b=button("加载更多",()=>{b.remove();more()});controls.append(b);}
    }
    more();if(!matches.length)controls.append(node("p","没有匹配的款色。"));
  };
  search.oninput=refresh;refresh();
  const items=[stat,field];
  if(manual){
    const reply=node("input");reply.placeholder="输入商家回复";reply.maxLength=160;
    const context=[...thread.querySelectorAll(".user")].slice(-3).map(v=>v.textContent).join(" / ");
    items.push(node("strong","待接手 · "+context),reply,button("回复并交回客服",()=>{
      if(!reply.value.trim()){reply.focus();return;}
      say("商家回复 · "+reply.value.trim());begin();modal.close();document.querySelector("main").scrollTop=thread.scrollHeight+300;
    },"solid"));
  }
  for(const t of tickets){
    const row=node("div",null,"item");
    row.append(node("div",t.ref+" · "+t.name+" "+t.kind+" "+(t.size||"")+" · "+t.reason+" · "+t.status));
    if(t.status==="待审核")row.append(button("通过审核",()=>{t.status="待寄回";storeLocal("tickets",tickets);desk();}));
    items.push(row);
  }
  items.push(node("strong","商品管理"),search,controls);
  show("商家工作台",...items);
}
$("desk").onclick=desk;
begin();

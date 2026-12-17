import {linkRoadmaps,activeSequence,nextTopic,unitKey,practiceItems,reviewItems,bindEditor} from "./practice.js?v=1.6";
import {organize, summarize, compare} from "./organize.js";

const $ = id => document.getElementById(id);
const local = ["localhost","127.0.0.1"].includes(location.hostname) && location.pathname === "/studio/";
const labels = {languages:"编程语言",lessons:"课程库", tracks:"编程路线", problems:"算法题库"};
const learner=local ? read("tutor_learner") || "default" : "visitor";
const store="llm-tutor:studio:1:"+learner;
let library, current, mode = "lessons", tab, imports = [], progress = {}, drafts = new Map();
function read(key) { try { return localStorage.getItem(key); } catch { return null; } }
try {
  const value=JSON.parse(read(store));
  if (value && typeof value==="object" && !Array.isArray(value)) progress=value;
} catch {}
function save() {
  try { localStorage.setItem(store, JSON.stringify(progress)); return true; }
  catch { $("status").textContent = "浏览器禁止存储，本次进度仅在当前页面有效。"; }
}

function el(tag, text, parent, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  parent.append(node);
  return node;
}
function button(text, action, parent, cls = "plain") {
  const b = el("button", text, parent, cls);
  b.onclick = action;
  return b;
}
function display(text, parent) {
  if (text.length > 40000) { el("pre",text,parent); return; }
  for (const [index,part] of text.split("```").entries()) {
    if (index % 2) { el("pre",part.replace(/^[\w+.-]*\n/,"").trimEnd(),parent); continue; }
    for (const block of part.trim().split(/\n\s*\n|\n(?=#{1,4} )|(?<=^#{1,4} [^\n]{1,180})\n/m)) {
      if (!block) continue;
      const box = el(/^#{1,4} /.test(block) ? "h3" : "p", null, parent);
      for (const s of block.replace(/^#+ +/,"").split(/(\*\*[^*]+\*\*|`[^`]+`)/)) {
        if (s.startsWith("**")) el("b",s.slice(2,-2),box);
        else if (s.startsWith("`")) el("code",s.slice(1,-1),box);
        else box.append(s);
      }
    }
  }
}
let items=[], activeCase=0;
function studyKey(d, kind) {
  return kind==="languages" ? "lang/"+d.id : kind+"/"+d.id;
}
function updateOverview() {
  const records=progress.results || {};
  const due=reviewItems(items,records);
  const passed=items.filter(item=>records[item.key]?.right).length;
  $("score").textContent=passed+" / "+items.length+" 项预测正确";
  $("meter").value=passed;
  $("meter").max=items.length;
  const queue=$("queue");
  queue.replaceChildren();
  $("due").textContent="待复习 · "+due.length;
  if (!due.length) el("small","答错后可在这里重练，答对 3 天后再复习。",queue);
  for (const item of due) {
    const state=records[item.key].right ? "到期" : "错题";
    button(state+" · "+item.doc.title+" · "+item.label,()=>{
      $("review").open=false;
      choose(item.doc,item.mode,true,item.index,true);
    },queue,"link");
  }
  updateResume();
}
function updateResume(){
  const last=progress.resume;
  const doc=last && Object.hasOwn(labels,last.mode) && library[last.mode].find(x=>x.id===last.id);
  const resume=$("resume");
  resume.hidden=!doc;
  if(doc){
    const seq=doc.units && activeSequence(doc,last.index);
    resume.textContent="继续 · "+doc.title+(seq?" · "+(seq.offset?"路线":"入门")+"第 "+seq.number+" 课":"")+" →";
    resume.onclick=()=>choose(doc,last.mode,true,last.index,last.practice);
  }
}
function touch(d,kind,index=0,practice=true) {
  if(d.imported || !d.id) return;
  if(d.units){
    progress.positions??={};
    progress.positions[d.id]=index;
    const group=index<d.units.length?"labPositions":"topicPositions";
    progress[group]??={};
    progress[group][d.id]=index;
  }
  progress.resume={mode:kind,id:d.id,index,practice:tab==="边学边练" ? "split" : practice};
  save();
  updateOverview();
}
function mark(doc,kind,index,right) {
  const key=kind==="languages" ? unitKey(doc,doc.units[index]) : "case/"+doc.id+"/"+index;
  progress.results ??= {};
  progress.results[key]={right,time:Date.now()};
  touch(doc,kind,index);
}
function draftFor(item,doc) {
  if(doc.imported || item===doc.extra) return null;
  return studyKey(doc,doc.signature?"problems":doc.minutes?"lessons":"languages")+"/"+(item.id||"code");
}
function initial(item,doc,starter="") {
  const key=draftFor(item,doc);
  return drafts.get(item) ?? (key ? progress.drafts?.[key] : undefined) ?? starter;
}
function setupEditor(editor,item,doc,starter,parent) {
  const key=draftFor(item,doc);
  const kind=mode;
  editor.value=initial(item,doc,starter);
  const line=el("div",null,parent,"editor-line");
  const note=el("small",key?"草稿自动保存在此浏览器":"仅在当前页面保留草稿",line);
  if(key && progress.drafts?.[key]!==undefined) note.textContent="已恢复本机草稿";
  bindEditor(editor,value=>{
    drafts.set(item,value);
    if(!key) return;
    progress.drafts ??= {};
    if(value===starter) delete progress.drafts[key];
    else progress.drafts[key]=value;
    progress.resume={id:doc.id,mode:kind,index:activeCase,practice:tab==="边学边练" ? "split" : true};
    note.textContent=save() ? "已保存到此浏览器" : "存储不足，请导出草稿";
    updateResume();
  });
  button("重置代码",()=>{
    if(editor.value!==starter && confirm("放弃这份草稿并恢复起始内容？")){
      editor.value=starter;
      editor.dispatchEvent(new Event("input"));
    }
  },line);
  el("small","Tab 缩进 · Shift+Tab 反缩进 · Esc 后按 Tab 离开",parent);
}

function localCoach(d,editor,parent) {
  const panel=el("div",null,parent,"coach");
  const output=el("div",null,panel);
  output.setAttribute("role","status");
  const run=button("本机运行判题",()=>submit(false),panel,"primary");
  const question=el("input",null,panel);
  question.placeholder="结合这道题追问，例如为什么超时？";
  question.setAttribute("aria-label","向编程导师追问");
  const ask=button("追问导师",()=>submit(true),panel,"link");
  const history=[];
  async function submit(chat) {
    const q=question.value.trim();
    if(chat && !q){question.focus();return;}
    if(!editor.value.trim()){output.textContent="请先填写代码。";return;}
    if(!confirm(chat?"题目、代码和问题会提交到本机配置的模型，可能包含外部供应商。继续吗？":
        "将在本机执行编辑框中的 Python 代码，请确认只运行自己信任的代码。"))return;
    run.disabled=ask.disabled=true;
    output.textContent=chat?"导师正在阅读代码…":"正在运行测试…";
    const headers={"Content-Type":"application/json"};
    const token=read("tutor_token");
    if(token) headers["X-Access-Token"]=token;
    const body=chat ? {message:["请辅导我解决算法题，优先提示思路。",d.title,d.description,
       "当前代码",editor.value.slice(0,6000),q].join("\n"),use_web:false} :
       {problem_id:d.id,code:editor.value};
    try{
      const res=await fetch(chat?"/api/chat":"/api/leetcode/run",{
        method:"POST",headers,body:JSON.stringify({...body,learner_id:learner})});
      if(!res.ok) throw Error(res.status===401?"请从学习助手主页登录。":"请求失败，请检查本机服务及模型配置。");
      const result=await res.json();
      output.replaceChildren();
      if(chat){
        history.push(q,result.reply);
        for(const text of history) el("p",text,output);
        question.value="";
      }else{
        const status={accepted:"全部通过",wrong:"有用例未通过",blocked:"已拦截",error:"运行错误",timeout:"运行超时"};
        el("b",(status[result.verdict]||"未通过")+" · "+result.passed+"/"+result.total,output);
        for(const test of result.results||[]) {
          if(!test.pass) el("p","用例 "+(test.i+1)+" · 期望 "+test.expected+" · 实际 "+(test.error||test.got),output);
        }
        if(result.stderr_tail || result.violations) el("pre",result.stderr_tail||result.violations.join("\n"),output);
      }
    }catch(e){output.textContent=e.message;}
    finally{run.disabled=ask.disabled=false;}
  }
}

function matchesSearch(d,q) {
  return [d.title,...(d.tags||[]),d.goal,d.focus,d.topic,d.feature,...(d.units||[]).map(u=>u.title),...(d.path||d.language?.path||[]).map(t=>t.title)].join(" ").toLowerCase().includes(q);
}
function list() {
  const q = $("search").value.toLowerCase().trim();
  const nav = $("list");
  nav.replaceChildren();
  const rows = mode === "lessons" ? [...imports,...library.lessons] : library[mode];
  const matches = rows.filter(d => matchesSearch(d,q));
  if (q) matches.sort((a,b)=>Number(b.title.toLowerCase()===q)-Number(a.title.toLowerCase()===q));
  $("count").textContent = matches.length + " / " + rows.length;
  $("collection").textContent = labels[mode];
  for (const d of matches) {
    const b = button("", () => choose(d),nav);
    b.setAttribute("aria-current", String(d===current));
    const num = String(library[mode].indexOf(d)+1).padStart(2,"0");
    const path=d.path||d.language?.path;
    const done=path ? path.every(t=>progress[t.key]) : progress[d.id];
    el("small",d.imported ? "IN" : done ? "✓" : num,b);
    el("span",d.title,b);
    b.title = d.title;
  }
  if (!matches.length) el("p","没有匹配项，试试更短的关键词。",nav);
  for (const b of $("modes").children) b.setAttribute("aria-pressed",String(b.dataset.mode===mode));
}
function choose(doc, kind = mode, scroll = true, index=progress.positions?.[doc.id] ?? (doc.units?nextTopic(doc,progress):0), practice=false) {
  if (kind !== mode || !matchesSearch(doc,$("search").value.trim().toLowerCase())) $("search").value = "";
  const prefix={languages:"lang",problems:"problem",lessons:"lesson",tracks:"track"}[kind];
  const valid=doc.units ? index<doc.units.length+doc.path.length : doc.tests?.[index];
  activeCase=Number.isInteger(index) && index>=0 && valid ? index : 0;
  const seq=doc.units && activeSequence(doc,activeCase);
  const route="#"+prefix+"/"+encodeURIComponent(doc.id)+(seq?(seq.offset?"/topic/":"/")+seq.number:"");
  history.replaceState(null,"",doc.imported ? location.pathname+location.search : route);
  mode = kind;
  current = doc;
  tab = mode==="languages" ? "知识讲解" : mode==="tracks" ? "阶段计划" : mode==="problems" ? "动手练习" : "提纲笔记";
  if(practice && kind==="languages") tab="动手练习";
  if(practice && kind==="lessons") tab="动手练习 · "+doc.exercises.length;
  if(practice==="split" && (kind==="lessons" || kind==="problems")) tab="边学边练";
  list();
  if ((scroll || doc.units) && !doc.imported) touch(doc,kind,activeCase,practice || kind==="problems");
  const active=$("list").querySelector('[aria-current="true"]');
  if(active) {
    const nav=$("list");
    const a=active.getBoundingClientRect(), b=nav.getBoundingClientRect();
    if(a.top<b.top || a.bottom>b.bottom) nav.scrollTop+=a.top-b.top;
    if(a.left<b.left || a.right>b.right) nav.scrollLeft+=a.left-b.left;
  }
  render();
  if (scroll && (innerWidth < 800 || $("meta").getBoundingClientRect().top < 0))
    $("meta").scrollIntoView({block:"start"});
}
function reveal(parent,label,body) {
  const d = el("details",null,parent);
  el("summary",label,d);
  display(body,d);
}
function related(d, parent) {
  const text = [d.title,d.body?.slice(0,3000),d.goal].join(" ").toLowerCase();
  const scores = [...library.lessons,...library.problems].filter(x=>x!==d).map(x=>({
    x,score:x.tags.filter(t=>text.includes(t.toLowerCase())).length
  })).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,3);
  if (!scores.length) return;
  el("h3","相关课程与练习",parent);
  for (const {x} of scores) button(x.title+" →",()=>choose(x,x.signature?"problems":"lessons"),parent,"link");
}
function predict(d, parent) {
  const panel = el("section", null, parent, "task");
  el("h3", "预测输出", panel);
  let index = activeCase;
  const question = el("pre", null, panel);
  const input = el("input", null, panel);
  input.placeholder = "输入 JSON，如 3、true 或 [0,1]";
  input.setAttribute("aria-label", "预测输出");
  const result = el("p", "", panel);
  result.setAttribute("role", "status");
  const selector=el("select",null,panel,"cases");
  selector.setAttribute("aria-label","选择测试用例");
  function draw(){
    selector.replaceChildren();
    d.tests.forEach((_,i)=>{
      const record=progress.results?.["case/"+d.id+"/"+i];
      el("option","用例 "+(i+1)+(record ? record.right?" ✓":" · 待复习":""),selector).value=i;
    });
    selector.value=index;
    question.textContent = "用例 " + (index+1) + " / " + d.tests.length + "\n" +
      d.signature.split("(")[0].slice(4) + "(" + d.tests[index].args.map(a=>JSON.stringify(a)).join(", ") + ")";
    input.value = result.textContent = "";
  }
  function check(){
    try {
      const value = JSON.parse(input.value);
      const right=compare(value,d.tests[index].expected,d.match);
      mark(d,"problems",index,right);
      const typed=input.value;
      draw();
      input.value=typed;
      result.textContent=right ? "回答正确" : "已加入待复习，再推演一次。";
    } catch (error) {
      if(!(error instanceof SyntaxError)) throw error;
      result.textContent = "请使用 JSON 格式，布尔值用 true 或 false。";
    }
  }
  input.onkeydown = e => { if(e.key==="Enter") check(); };
  button("核对答案",check,panel,"primary");
  button("查看结果",()=>result.textContent=JSON.stringify(d.tests[index].expected),panel);
  function jump(n){
    index=activeCase=n;
    touch(d,"problems",index);
    draw();
  }
  selector.onchange=()=>jump(Number(selector.value));
  button("下一例 →",()=>jump((index+1)%d.tests.length),panel);
  draw();
}

function exercise(ex, i, parent) {
  const card = el("section",null,parent,"task");
  el("small","练习 " + (i+1),card);
  display(ex.prompt,card);
  if(current.signature) predict(current,card);
  const editor = el("textarea",null,card);
  editor.rows = 7;
  editor.spellcheck = false;
  editor.setAttribute("aria-label","练习 "+(i+1)+" 作答");
  editor.placeholder = "写下思路或代码，展开提示与参考内容自行核对。";
  setupEditor(editor,ex,current,ex.starter||"",card);
  if(current.signature && local) localCoach(current,editor,card);
  (ex.hints || []).forEach((hint,j)=>reveal(card,"提示 "+(j+1),hint));
  if (current.followup && !current.hints.includes(current.followup) && tab!=="边学边练") reveal(card,"延伸思考",current.followup);
  if (ex.solution) reveal(card, ex.output ? "预期输出" : ex.recall ? "对照原文" : "参考答案", ex.solution);
}
function courseProgress(guide){
  return guide.path.filter(t=>progress[t.key]).length+" / "+guide.path.length;
}

function roadmap(d, parent) {
  const guide = d.language;
  el("p",d.goal,parent);
  if(guide) {
    const start=nextTopic(guide,progress);
    const row=el("div",null,parent,"path-intro");
    el("b","路线课程 · 已完成 "+courseProgress(guide)+" 课",row);
    button((guide.path.every(t=>progress[t.key])?"复习":"继续学习")+" · "+guide.path[start-guide.units.length].title+" →",
      ()=>openUnit(guide,start),row,"primary");
    button("打开 "+guide.name+" 入门 8 课 →",()=>openUnit(guide,0),parent,"link");
  }
  let n=0;
  for(const [stage,topics] of Object.entries(d.stages)) {
    el("h3",stage,parent);
    topics.forEach((title,i)=>{
      const lesson=guide?.path[n++];
      const row=el(lesson?"div":"label",null,parent,lesson?"check path-row":"check");
      const input=el("input",null,row);
      const key=lesson?.key ?? d.id+":"+stage+":"+i;
      input.type="checkbox";
      input.checked=!!progress[key];
      input.setAttribute("aria-label","完成 · "+title);
      input.onchange=()=>{
        progress[key]=input.checked;
        save();
        if(lesson){
          list();
          render();
          document.querySelectorAll(".path-row input")[lesson.index-guide.units.length]?.focus({preventScroll:true});
        }
      };
      if(!lesson){row.append(title);return;}
      const link=button("",()=>openUnit(guide,lesson.index),row,"path-topic");
      link.setAttribute("aria-label","学习 "+title);
      el("small",String(n).padStart(2,"0"),link);
      el("span",title,link);
      if(lesson.index===progress.topicPositions?.[guide.id]) link.setAttribute("aria-current","step");
      button("练习 →",()=>choose(guide,"languages",true,lesson.index,true),row,"link").setAttribute("aria-label","练习 "+title);
    });
  }
  el("h3","实战 · " + d.capstone.name,parent);
  el("p",d.capstone.desc,parent);
  related(d,parent);
}
let comparison = "javascript";
function exampleBlock(lang, parent) {
  const card=el("section",null,parent,"sample");
  const top=el("div",null,card,"row");
  el("b",lang.name,top);
  copyButton(lang.example,top);
  el("pre",lang.example,card);
  el("h3",lang.topic,card);
  el("p",lang.explain,card);
  const run=el("details",null,card);
  el("summary","本机运行方式",run);
  el("code",lang.run,run);
}
function copyButton(code,top,label="复制代码") {
  button(label,async e=>{
    const b=e.currentTarget;
    try { await navigator.clipboard.writeText(code); b.textContent="已复制"; }
    catch { b.textContent="请手动选中复制"; }
    setTimeout(()=>b.textContent=label,1800);
  },top);
}
function openUnit(d, index, complete=false) {
  if(complete){
    const step=d.path[activeCase-d.units.length];
    progress[step?.key??unitKey(d,d.units[activeCase])]=true;
  }
  // choose saves both the completed lesson and the new reading position.
  choose(d,"languages",true,index);
}

function showPlan(){
  tab="阶段计划";
  render();
  $("meta").scrollIntoView({block:"start"});
}

function lessonNavigation(d) {
  const bar=$("lesson-nav");
  bar.replaceChildren();
  bar.hidden=!d.units;
  if(!d.units) return;
  const index=activeCase;
  const {steps,number}=activeSequence(d,index);
  const prev=button("← 上一课",()=>openUnit(d,index-1),bar,"previous");
  prev.disabled=number===1;
  if(!prev.disabled) prev.title=steps[number-2].title;
  const info=el("div",null,bar,"lesson-position");
  el("b","第 "+number+" / "+steps.length+" 课",info);
  el("span",steps[number-1].title,info);
  const next=steps[number];
  if(next){
    button("下一课 →",()=>openUnit(d,index+1),bar,"next").title=next.title;
  } else if(tab==="阶段计划"){
    button("回到本课",()=>openUnit(d,index),bar,"next");
  } else {
    button("阶段计划",showPlan,bar,"next");
  }
}

function courseDirectory(d,box) {
  const count=d.units.filter(u=>progress[unitKey(d,u)]).length;
  const line=el("div",null,box,"row course-line");
  el("b","入门课程",line);
  el("small","已完成 "+count+" / "+d.units.length+" 课",line);
  const grid=el("div",null,box,"syllabus");
  grid.setAttribute("role","group");
  grid.setAttribute("aria-label","课程目录");
  d.units.forEach((u,i)=>{
    const done=progress[unitKey(d,u)];
    const b=button("",()=>choose(d,"languages",true,i),grid,"unit");
    b.setAttribute("aria-current",i===activeCase ? "step" : "false");
    el("small",done ? "✓" : String(i+1).padStart(2,"0"),b);
    el("span",u.title,b);
  });
}

function studyUnit(d,box){
  const u=d.units[activeCase], key=unitKey(d,u);
  const practice=tab==="动手练习";
  courseDirectory(d,box);
  el("h2","第 "+(activeCase+1)+" 课 · "+u.title,box);
  if(!practice){
    el("p",u.concept,box);
    const card=el("section",null,box,"sample lesson-demo");
    const head=el("div",null,card,"row");
    el("b",d.name+" · 示例",head);
    copyButton(u.example,head);
    el("pre",u.example,card);
    el("p","输出  "+u.value,card,"demo-output");
    el("h3","逐步推演",box);
    el("p",u.trace,box);
    el("p","易错点 · "+u.pitfall,box,"caution");
    reveal(box,"怎样在本机运行？",d.run);
    button("开始本课练习 →",()=>choose(d,"languages",true,activeCase,true),box,"primary");
  } else {
    reveal(box,"回顾本课讲解",u.concept+"\n\n"+u.trace+"\n\n"+u.pitfall);
    el("h3","01　概念自测",box);
    el("p",u.question,box);
    const answers=el("div",null,box,"choices");
    const feedback=el("p","",box);
    feedback.setAttribute("role","status");
    const select=i=>{
      [...answers.children].forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
      const right=i===u.answer;
      feedback.className=right?"trace":"caution";
      feedback.textContent=(right?"回答正确。":"再想一想。")+u.reason;
    };
    u.choices.forEach((option,i)=>button("ABC"[i]+"　"+option,()=>{
      progress.quiz??={};
      progress.quiz[key]=i;
      select(i);
      touch(d,"languages",activeCase);
    },answers,"choice"));
    if(Number.isInteger(progress.quiz?.[key])) select(progress.quiz[key]);

    el("h3","02　预测输出",box);
    el("p","请根据下面的代码独立推演，再填写输出，字符串无需引号。",box);
    el("pre",u.code,box);
    const form=el("form",null,box,"answer");
    const input=el("input",null,form);
    input.placeholder="预测输出";
    input.setAttribute("aria-label","预测输出");
    input.required=true;
    const result=el("p",progress.results?.[key]?.right?"上次预测正确，可再次练习。":"",box);
    result.setAttribute("role","status");
    el("button","核对答案",form);
    form.onsubmit=event=>{
      event.preventDefault();
      if(!input.value.trim())return;
      const right=input.value.trim()===u.output;
      mark(d,"languages",activeCase,right);
      result.textContent=right ? "回答正确！"+u.why : "再试一次。"+u.pitfall;
      result.className=right?"trace":"caution";
    };
    reveal(box,"查看输出和解析",u.output+"\n"+u.why);
    el("h3","03　改写代码",box);
    el("p",u.task,box);
    reveal(box,"需要提示？",u.hint);
    const editor=el("textarea",null,box);
    editor.rows=Math.max(5,u.code.split("\n").length+1);
    editor.setAttribute("aria-label","改写代码");
    editor.spellcheck=false;
    setupEditor(editor,u,d,u.code,box);
    el("p","改写代码请在本机运行，自行核对输出。",box,"fine");
    reveal(box,"本机运行方式",d.run);
    const ref=el("details",null,box);
    el("summary","参考改法与输出",ref);
    el("pre",u.edit,ref);
    el("p","预期输出 · "+u.expected,ref);
  }
  unitFooter(d,key,box,practice,false);
}

function unitFooter(d,key,box,practice,topic){
  const {steps,offset,number}=activeSequence(d,activeCase);
  const foot=el("footer",null,box,"unit-footer");
  if(number>1) button("← 上一课",()=>openUnit(d,activeCase-1),foot);
  if(practice) button(progress[key]?"✓ 本课已完成 · 撤销":"标记本课完成",()=>{
    progress[key]=!progress[key];
    save();
    list();
    render();
  },foot,"primary");
  const next=steps[number];
  if(next){
    const complete=practice && !progress[key];
    const label=complete ? "完成本课并进入下一课 →" : "下一课 · "+next.title+" →";
    button(label,()=>openUnit(d,activeCase+1,complete),foot,"next");
  } else {
    const gap=steps.findIndex(step=>!progress[step.key??unitKey(d,step)]);
    if(gap<0) el("b",topic?"已完成全部路线课":"已完成全部入门课",foot);
    else if(gap+offset!==activeCase) button("回到未完成的第 "+(gap+1)+" 课",()=>openUnit(d,offset+gap),foot,"link");
    button("继续 · 阶段计划与实战 →",showPlan,foot,"link");
  }
}

function learningMode(d,box,topic){
  const bar=el("div",null,box,"learning-mode");
  const route=button("路线课程 · "+d.path.length,()=>openUnit(d,progress.topicPositions?.[d.id]??nextTopic(d,progress)),bar);
  const lab=button("入门练习 · "+d.units.length,()=>openUnit(d,progress.labPositions?.[d.id]??0),bar);
  route.setAttribute("aria-pressed",String(!!topic));
  lab.setAttribute("aria-pressed",String(!topic));
}

function studyTopic(d,t,box){
  const practice=tab==="动手练习";
  const head=el("div",null,box,"row course-line");
  const stage=el("select",null,head,"stage-picker");
  stage.setAttribute("aria-label","选择路线阶段");
  for(const name of new Set(d.path.map(u=>u.stage))){
    el("option",name,stage).value=name;
  }
  stage.value=t.stage;
  stage.onchange=()=>openUnit(d,d.path.find(x=>x.stage===stage.value).index);
  el("small","已完成 "+courseProgress(d)+" 课",head);
  const grid=el("div",null,box,"syllabus route-units");
  for(const step of d.path.filter(u=>u.stage===t.stage)){
    const b=button("",()=>openUnit(d,step.index),grid,"unit");
    b.setAttribute("aria-current",step===t?"step":"false");
    el("small",progress[step.key]?"✓":String(step.index-d.units.length+1).padStart(2,"0"),b);
    el("span",step.title,b);
  }
  el("h2","第 "+(activeCase-d.units.length+1)+" 课 · "+t.title,box);
  el("p",t.concept,box);
  const demo=el("section",null,box,"sample lesson-demo topic-demo");
  const line=el("div",null,demo,"row");
  el("b",d.name+" · 示例 / 情境",line);
  copyButton(t.example,line,"复制示例");
  el("pre",t.example,demo);
  if(!practice){
    el("h3","想一想",box);
    el("p",t.task,box);
    button("开始本课练习 →",()=>choose(d,"languages",true,t.index,true),box,"primary");
  } else {
    el("h3","本课练习",box);
    el("p",t.task,box);
    const editor=el("textarea",null,box);
    editor.rows=5;
    editor.setAttribute("aria-label","路线练习作答");
    editor.placeholder="写下推演过程、代码或答案…";
    editor.spellcheck=false;
    setupEditor(editor,t,d,"",box);
    el("p","对照参考解答自评。此处不会运行代码。",box,"fine");
    const ref=el("details",null,box);
    el("summary","查看参考解答",ref);
    el("p",t.solution,ref);
  }
  if(t.labs?.length){
    const labs=el("details",null,box);
    el("summary","配套入门练习 · "+t.labs.length,labs);
    for(const n of t.labs){
      button(n+" · "+d.units[n-1].title+" →",()=>{
        choose(d,"languages",true,n-1,true);
      },labs,"link");
    }
  }
  unitFooter(d,t.key,box,practice,true);
}

function languagePanel(d,box) {
  if (tab==="阶段计划") {
    roadmap(library.tracks.find(t=>t.name===d.name),box);
    return;
  }
  if (tab!=="语法对照") {
    const topic=d.path[activeCase-d.units.length];
    learningMode(d,box,topic);
    if(topic) studyTopic(d,topic,box);
    else studyUnit(d,box);
    return;
  }
  const bar=el("div",null,box,"compare-bar");
  el("h3","只对正数求和",bar);
  const label=el("label","对照语言 ",bar);
  const select=el("select",null,label);
  const grid=el("div",null,box,"samples");
  for (const other of library.languages) {
    if(other!==d) el("option",other.name,select).value=other.id;
  }
  select.value=d.id===comparison ? "python" : comparison;
  function draw(){
    const other=library.languages.find(x=>x.id===select.value);
    grid.replaceChildren();
    exampleBlock(d,grid);
    exampleBlock(other,grid);
  }
  select.onchange=()=>{comparison=select.value;draw();};
  draw();
  el("p","共同输出 · 11　　跳过 −2 和 0，保留 4 和 7。",box,"trace");
  button("练习 · 筛选与求和 →",()=>choose(d,"languages",true,5,true),box,"link");
}

function explainProblem(d,box) {
  for (const [heading,text] of [["解题思路",d.guide.idea],["手动推演",d.guide.walk],["复杂度",d.guide.cost]]) {
    el("h3",heading,box);
    el("p",text,box);
  }
  el("h3","再想一步",box);
  el("p",d.followup,box);
}

function render() {
  const d = current, box = $("content");
  $("meta").textContent = mode==="languages" ? "语言实验室   /   "+d.focus : d.imported ? "导入资料  /  仅当前页面" : d.minutes ?
    d.track.toUpperCase()+"   /   预计 "+d.minutes+" 分钟" : d.difficulty || "LEARN AGENT   /   编程路线";
  $("title").textContent = d.title;
  lessonNavigation(d);
  $("status").textContent = "";
  $("tabs").replaceChildren();
  box.replaceChildren();
  const tabs = mode === "languages" ? ["知识讲解","动手练习","语法对照","阶段计划"] : mode === "tracks" ? ["阶段计划"] : mode === "problems" ? ["动手练习","思路精讲","边学边练"] :
    ["提纲笔记","完整讲义","动手练习 · "+d.exercises.length,"边学边练"];
  for (const name of tabs) {
    const b = button(name,()=>{
      tab=name;
      render();
      touch(d,mode,activeCase,name.startsWith("动手练习") || name==="边学边练");
    },$("tabs"));
    b.setAttribute("aria-pressed",String(name===tab));
  }
  box.classList.toggle("split",tab==="边学边练");
  if (mode==="languages") return languagePanel(d,box);
  else if (tab==="边学边练") {
    const reading=el("section",null,box,"reading");
    if(d.guide) explainProblem(d,reading);
    else display(d.body || "本章仅有练习。",reading);
    const work=el("section",null,box,"work");
    d.exercises.forEach((ex,i)=>exercise(ex,i,work));
  }
  else if (tab==="思路精讲") explainProblem(d,box);
  else if (tab==="提纲笔记") {
    const parts = summarize(d.body);
    if (!parts.length) el("p","本章只包含练习，请切换到动手练习。",box);
    if (parts.length===80) el("p","提纲最多显示 80 段，完整内容请查看讲义。",box);
    for (const [i,p] of parts.entries()) {
      const item = el("section",null,box,"note");
      el("small",String(i+1).padStart(2,"0"),item);
      const body = el("div",null,item);
      el("h3",p.title,body);
      display(p.summary,body);
      if (p.body!==p.summary) reveal(body,"展开原文",p.body);
    }
    related(d,box);
  } else if (tab==="阶段计划") roadmap(d,box);
  else if (tab==="完整讲义") display(d.body,box);
  else d.exercises.forEach((ex,i)=>exercise(ex,i,box));
  if (d.ai) {
    el("h3","导师补充 · "+d.ai.concept,box);
    el("blockquote",d.ai.evidence,box);
    exercise(d.extra,d.exercises.length,box);
  }
  const foot = el("footer",null,box);
  if (!d.imported && !d.language) button(progress[d.id] ? "✓ 已完成 · 撤销" : "标记完成",()=>{
    progress[d.id]=!progress[d.id]; save(); list(); render();
  },foot,"primary");
  if(!d.imported && mode!=="tracks") {
    const next=library[mode].find((x,i)=>i>library[mode].indexOf(d) && !progress[x.id]);
    if(next) button("下一项 · "+next.title+" →",()=>choose(next),foot,"link");
  }
  if (local && !d.imported && mode==="lessons") {
    const a = el("a","进入导师课堂 →",foot);
    a.href = "/?lesson="+encodeURIComponent(d.id);
    a.target = "_blank"; a.rel = "noopener";
  }
  if (local && d.body?.length>=12 && !d.ai) {
    const b = button(d.busy?"审校中…":"三位导师协作出题",()=>analyze(d),foot);
    b.disabled=!!d.busy;
  }
  if (d.imported) button("移除本次导入",()=>{discardImports(); $("search").value=""; choose(library.lessons[0]);},foot);
}
async function analyze(d) {
  if (!confirm("将讲义前 12000 字发送到本机服务配置的模型，可能包含外部供应商。是否继续？")) return;
  d.busy=true; render();
  let message;
  try {
    const headers={"Content-Type":"application/json"};
    const token=read("tutor_token");
    if(token) headers["X-Access-Token"]=token;
    const res=await fetch("/api/studio/analyze",{method:"POST",headers,body:JSON.stringify({text:d.body.slice(0,12000)})});
    if (!res.ok) throw Error(res.status===401?"请先回到本机主页登录。":"模型不可用或审校未通过。原笔记和练习已保留。");
    d.ai=await res.json();
    d.extra={prompt:d.ai.task,hints:[d.ai.hint],solution:d.ai.answer};
    message="已生成一道练习，见本页末尾。";
  } catch(e) { message=e.message; }
  finally { d.busy=false; if(current===d){render();$("status").textContent=message;} }
}
function download() {
  const d=current;
  const lines=[d.title,d.body || d.goal];
  if(d.guide) lines.push(d.guide.idea,d.guide.walk,d.guide.cost,d.followup);
  if (mode==="languages") {
    const route = library.tracks.find(t=>t.name===d.name);
    lines.push(d.focus,d.run);
    for(const t of d.path) lines.push(t.stage+" · "+t.title,t.concept,t.example,t.task,
      "我的作答",initial(t,d),"参考解答",t.solution);
    lines.push("入门练习");
    for(const [i,u] of d.units.entries()){
      lines.push("第 "+(i+1)+" 课 · "+u.title,u.concept,u.example,"输出 "+u.value,u.trace,u.pitfall,
        u.question,u.choices.join(" / "),u.choices[u.answer],u.reason,u.code,u.output,u.why,
        u.task,"我的草稿",initial(u,d,u.code),"参考改法",u.edit,u.expected);
    }
    lines.push(route.capstone.name,route.capstone.desc);
    for (const [stage,topics] of Object.entries(route.stages)) lines.push(stage,...topics);
  }
  for(const [name,items] of Object.entries(d.stages||{})) lines.push(name,...items);
  if(d.capstone) lines.push(d.capstone.name,d.capstone.desc);
  if(d.ai) lines.push(d.ai.concept,d.ai.evidence);
  for(const e of [...(d.exercises||[]),...(d.extra?[d.extra]:[])])
    lines.push(e.prompt,initial(e,d,e.starter),...(e.hints||[]),e.solution);
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([lines.filter(Boolean).join("\n\n")],{type:"text/plain;charset=utf-8"}));
  a.download="study-notes.txt"; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function discardImports(){
  for(const d of imports){
    for(const e of d.exercises) drafts.delete(e);
    if(d.extra) drafts.delete(d.extra);
  }
  imports=[];
}
async function start(){
  const res=await fetch("./catalog.json?v=1.6");
  if(!res.ok) throw Error();
  library=await res.json();
  for(const d of library.languages) {
    d.title=d.name;
    if(progress[d.id]){
      progress["lang/"+d.id]??=true;
      delete progress[d.id];
    }
  }
  for(const d of library.tracks){ d.title=d.name; d.id="track:"+d.name; }
  for(const d of library.problems) d.exercises=[{prompt:d.description,starter:d.signature+"\n    ",hints:d.hints}];
  // Pre-course bookmarks referred to the single syntax exercise.
  if(progress.resume?.mode==="languages" && !progress.positions){
    progress.resume.index=6;
  }
  linkRoadmaps(library);
  items=practiceItems(library);
  updateOverview();
  if(local){ $("edition").href="/"; $("edition").textContent="返回学习助手"; }
  for(const b of $("modes").children) b.onclick=()=>{
    const kind=b.dataset.mode;
    const linked=kind==="languages" ? current.language :
      kind==="tracks" && current.units ? library.tracks.find(t=>t.language===current) : null;
    const doc=linked || (mode===kind ? current : library[kind][0]);
    const index=linked && doc.units ? progress.topicPositions?.[doc.id]??nextTopic(doc,progress) : undefined;
    choose(doc,kind,kind==="languages"||!!linked,index);
  };
  $("search").oninput=list;
  $("clear").onclick=()=>{ if(confirm("清除本档案的完成记录、复习记录和内置练习草稿？")){
    for(const d of [...library.lessons,...library.problems,...library.languages]){
      drafts.delete(d);
      for(const u of d.units||[]) drafts.delete(u);
      for(const t of d.path||[]) drafts.delete(t);
      for(const ex of d.exercises||[]) drafts.delete(ex);
    }
    progress={};save();updateOverview();list();render();
  } };
  $("export").disabled=false; $("export").onclick=download;
  $("import").onclick=()=>$("importer").showModal();
  $("close").onclick=()=>$("importer").close();
  $("source").oninput=()=>{$("file").value="";};
  $("file").onchange=()=>{$("source").value="";};
  $("organize").onclick=async()=>{
    try{
      const file=$("file").files[0];
      if(file?.size>4194304) throw Error("文件超过 4 MB，请按章节拆分。");
      const docs=organize(file?await file.text():$("source").value,file?.name);
      discardImports();
      imports=docs;
      $("search").value=""; $("importer").close(); choose(imports[0],"lessons");
    } catch(e){$("error").textContent=e.message;}
  };
  $("importer").onclose=()=>{$("file").value="";$("source").value="";$("error").textContent="";};
  openRoute();
  window.addEventListener("hashchange",openRoute);
  document.querySelectorAll("[data-mode],#import,#clear").forEach(b=>b.disabled=false);
}

function openRoute(){
  const routes={lang:"languages",lesson:"lessons",problem:"problems",track:"tracks"};
  const [prefix,id,chapter,topicNumber]=location.hash.slice(1).split("/");
  const kind=Object.hasOwn(routes,prefix) ? routes[prefix] : null;
  const target=kind && library[kind].find(d=>encodeURIComponent(d.id)===id);
  if(target) {
    const last=progress.resume;
    const same=last && last.mode===kind && last.id===target.id;
    const index=target.units && chapter==="topic" ? target.units.length+Math.max(1,Number(topicNumber)||1)-1 :
      target.units && chapter ? Number(chapter)-1 : same ? last.index : undefined;
    choose(target,kind,kind==="languages",index,same && index===last.index && last.practice);
  }
  else choose(library.lessons[1],"lessons",false);
}
start().catch(()=>{$("title").textContent="课程加载失败，请刷新重试。";});

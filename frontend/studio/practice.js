// Persistent data uses built-in IDs only. Imported material stays in memory.
export function unitKey(doc,unit) {
  const base="lang/"+doc.id;
  return unit.id===doc.id ? base : base+"/"+unit.id;
}

export function practiceItems(library) {
  const items = [];
  for (const doc of library.languages) {
    doc.units.forEach((unit,index)=>items.push({
      doc, mode:"languages", index, key:unitKey(doc,unit), label:unit.title
    }));
  }
  for (const doc of library.problems) {
    doc.tests.forEach((_, index) => items.push({
      doc, mode:"problems", index, key:"case/"+doc.id+"/"+index, label:"用例 "+(index+1)
    }));
  }
  return items;
}

export function reviewItems(items, records, now = Date.now()) {
  const due = now - 3*86400000;
  return items.filter(({key}) => {
    const r = records[key];
    return r && (!r.right || r.time <= due);
  }).sort((a,b) => Number(records[a.key].right) - Number(records[b.key].right)
                      || records[a.key].time - records[b.key].time);
}

export function indent(text,start,end,outdent) {
  const line = start ? text.lastIndexOf("\n", start-1)+1 : 0;
  const selected = text.slice(start,end);
  if (!outdent && !selected.includes("\n")) {
    return {text:text.slice(0,start)+"    "+text.slice(end), start:start+4,end:start+4};
  }
  // Selecting up to the start of the next line must leave that line alone.
  const last = selected.endsWith("\n") ? end-1 : end;
  const next = text.indexOf("\n",last);
  const stop = next<0 ? text.length : next;
  let delta=0, first=0;
  const block=text.slice(line,stop).split("\n").map((row,i)=>{
    const changed=outdent ? row.replace(/^(?:\t| {1,4})/,"") : "    "+row;
    delta+=changed.length-row.length;
    if(!i) first=delta;
    return changed;
  }).join("\n");
  const anchor=Math.max(line,start+first);
  return {text:text.slice(0,line)+block+text.slice(stop),start:anchor,end:Math.max(anchor,end+delta)};
}

export function bindEditor(editor,onChange) {
  let escape=false;
  editor.addEventListener("input",()=>onChange(editor.value));
  editor.addEventListener("keydown",ev=>{
    const release=escape;
    escape=ev.key==="Escape";
    if(release || ev.key!=="Tab" || ev.ctrlKey || ev.altKey || ev.metaKey) return;
    ev.preventDefault();
    const change=indent(editor.value,editor.selectionStart,editor.selectionEnd,ev.shiftKey);
    if(change.text===editor.value) return;
    editor.value=change.text;
    editor.setSelectionRange(change.start,change.end);
    editor.dispatchEvent(new Event("input",{bubbles:true}));
  });
}

// Keep the original eight lab indices and the original checklist storage keys.
export function linkRoadmaps(library) {
  for (const guide of library.languages) {
    const track=library.tracks.find(t=>t.name===guide.name);
    track.language=guide;
    guide.path=[];
    for(const [stage,titles] of Object.entries(track.stages)){
      titles.forEach((title,i)=>{
        const key=track.id+":"+stage+":"+i;
        guide.path.push({...guide.topics[title],stage,title,key,id:"topic/"+title,
                         index:guide.units.length+guide.path.length});
      });
    }
  }
}

export function activeSequence(guide,index) {
  const first=guide.units.length;
  return index<first ? {steps:guide.units,offset:0,number:index+1}
                     : {steps:guide.path,offset:first,number:index-first+1};
}

export function nextTopic(guide,progress) {
  const unfinished=guide.path.filter(t=>!progress[t.key]);
  const saved=progress.topicPositions?.[guide.id];
  return (unfinished.find(t=>t.index===saved) || unfinished[0] || guide.path[0]).index;
}

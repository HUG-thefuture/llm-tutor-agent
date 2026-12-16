// Import only data fields. Never evaluate exercise tests or embed imported markup.
const str = x => typeof x === "string" ? x.trim() : "";
const strings = a => Array.isArray(a) ? a.map(str).filter(Boolean) : [];
function rows(a) {
  if (!Array.isArray(a) || a.some(x => !x || typeof x !== "object" || Array.isArray(x)))
    throw Error("章节或练习格式不正确，请检查导出文件。");
  return a;
}
export function notes(text) {
  const parts = [];
  let code = false, title = "", lines = [];
  function flush() {
    if (lines.join("").trim()) parts.push({title: title || "摘录 " + (parts.length + 1), body: lines.join("\n").trim()});
    lines = [];
  }
  const headings = /^#{1,4} +/m.test(text);
  for (const line of text.replaceAll("\r", "").split("\n")) {
    if (parts.length >= 80) break;
    if (line.startsWith("```")) code = !code;
    if (!code && /^#{1,4} +/.test(line)) {
      flush();
      title = line.replace(/^#+ +/, "");
    } else if (!code && !headings && !line.trim()) {
      flush();
    } else lines.push(line);
  }
  if (parts.length < 80) flush();
  return parts;
}

function fromSection(s) {
  const blocks = strings(s.goals);
  for (const k of rows(s.knowledge_points ?? [])) {
    const content = [str(k.time), str(k.title), str(k.concept) || str(k.detail),
      str(k.example) && "示例\n" + k.example, str(k.pitfall) && "易错点 · " + k.pitfall];
    blocks.push(content.filter(Boolean).join("\n"));
  }
  for (const n of rows(s.key_nodes ?? []))
    blocks.push([n.time,n.label,n.why].map(str).filter(Boolean).join(" · "));
  for (const e of rows(s.expansions ?? []))
    blocks.push("课外拓展 · " + [e.topic,e.content].map(str).join("  "));
  const exercises = rows(s.exercises ?? []).map(e => ({
    prompt: [str(e.question), ...strings(e.options).map((o,i) => String.fromCharCode(65+i) + ". " + o)].join("\n"),
    starter: str(e.starter_code), hints: [...strings(e.hints), ...strings(e.check_points)],
    solution: [str(e.answer), str(e.explanation)].filter(Boolean).join("\n")
  }));
  return {title: str(s.title), body: blocks.join("\n\n"), exercises};
}

export function organize(raw, name = "") {
  const text = raw.trim();
  if (!text || new TextEncoder().encode(text).length > 4194304) throw Error("请提供 4 MB 以内的非空资料。");
  const label = name.replace(/\.[^.]+$/, "") || "我的课程";
  let docs;
  if (/\.json$/i.test(name) || /^[\[{]/.test(text) && !name) {
    let data;
    try { data = JSON.parse(text); } catch { throw Error("JSON 解析失败，请使用原始导出文件。"); }
    if (Array.isArray(data)) docs = rows(data).map(fromSection);
    else if (data && Array.isArray(data.items)) {
      docs = [{title: str(data.topic) || label, body: str(data.lang) + " · 实操练习",
        exercises: rows(data.items).map(e => ({
          prompt: [str(e.title), str(e.task)].filter(Boolean).join("\n"),
          starter: str(e.starter), hints: [], solution: strings(e.expects).join("\n"), output: true
        }))}];
    } else throw Error("请选择 sections.json 或含 items 的实操练习文件。");
  } else {
    const clean = text.replace(/\r/g, "").replace(/^\d+\n(?=\d\d:\d\d:.*-->)/gm,"")
      .replace(/^(\d\d:(?:\d\d:)?\d\d)[.,]\d+ --> .*\n/gm,"[$1] ");
    docs = [{title: label, body: clean, exercises: []}];
  }
  if (!docs.length || docs.length > 300) throw Error("每次可整理 1 至 300 个章节。");
  let total = 0;
  return docs.map((d,i) => {
    total += d.exercises.length;
    if (total > 800 || d.exercises.some(e => !e.prompt.trim()) || (!d.body.trim() && !d.exercises.length))
      throw Error("请检查章节内容和题干，每次最多整理 800 道题。");
    if (!d.title) d.title = "章节 " + (i+1);
    if (!d.exercises.length) {
      d.exercises = notes(d.body).slice(0,8).map(p => ({
        prompt: "用自己的话概括「" + p.title + "」，再举一个应用例子。", solution:p.body, recall:true
      }));
    }
    return {...d, imported:true};
  });
}

export function summarize(body) {
  return notes(body).slice(0,80).map(p => {
    const prose = p.body.replace(/```[^]*?```/g, "").trim();
    const sample = p.body.match(/^```([^\n]*)\n([^]*?)```/);
    const first = !prose && sample ? (sample[1] || "代码") + " 示例 · " +
      sample[2].trim().split("\n").length + " 行" : (prose || p.body).split("\n")[0];
    return {...p, summary: first.length > 170 ? first.slice(0,170) + "…" : first};
  });
}

export function compare(value, expected, match) {
  const normalized = v => JSON.stringify(match === "sorted" && Array.isArray(v) ? [...v].sort() : v);
  return normalized(value) === normalized(expected);
}

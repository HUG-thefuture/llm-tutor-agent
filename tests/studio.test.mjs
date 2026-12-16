import test from "node:test";
import assert from "node:assert/strict";
import {organize, summarize, compare} from "../frontend/studio/organize.js";

test("CourseAgent sections preserve context but not executable tests",()=>{
  const [d] = organize(JSON.stringify([{title:"递归",knowledge_points:[{title:"终止条件",time:"00:14",concept:"边界"}],
    exercises:[{question:"补全",starter_code:"pass",tests:["untrusted"],answer:"done"}]}]));
  assert.match(d.body,/00:14/);
  assert.equal(d.exercises[0].starter,"pass");
  assert.ok(!JSON.stringify(d).includes("untrusted"));
});
test("learn-agent exercises preserve output and ignore local paths",()=>{
  const [d] = organize('{"lang":"python","topic":"排序","path":"private","items":[{"title":"a","task":"b","starter":"pass","expects":["1","2"]}]}');
  assert.equal(d.exercises[0].solution,"1\n2");
  assert.ok(!JSON.stringify(d).includes("private"));
});
test("subtitle times and markdown headings survive",()=>{
  const [d] = organize("1\n00:00:02,010 --> 00:00:04,009\n循环示例","x.srt");
  assert.equal(d.body,"[00:00:02] 循环示例");
  assert.equal(summarize("# A\nfirst\n## B\nsecond").length,2);
});
test("input limits and malformed exports",()=>{
  for(const x of ["", "[]","{}",'[null]', '{"items":[{}]}',"a".repeat(4194305)])
    assert.throws(()=>organize(x));
});
test("only unordered pairs use sorted comparison",()=>{
  assert.ok(compare([1,0],[0,1],"sorted"));
  assert.ok(!compare([1,0],[0,1],"exact"));
  assert.ok(!compare("true",true,"exact"));
});

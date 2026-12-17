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

import {indent,reviewItems,practiceItems} from "../frontend/studio/practice.js";

test("indentation preserves partial lines and does not indent the following row",()=>{
  assert.deepEqual(indent("abc",1,1,false),{text:"a    bc",start:5,end:5});
  assert.deepEqual(indent("  abc",4,4,true),{text:"abc",start:2,end:2});
  const block=indent("a\nb\nc",0,4,false);
  assert.equal(block.text,"    a\n    b\nc");
  assert.deepEqual(indent(block.text,block.start,block.end,true),{text:"a\nb\nc",start:0,end:4});
});

test("weak cases are independent, disappear on success and become due after 3 days",()=>{
  const items=practiceItems({languages:[{id:"go",units:[{id:"go"}]}],problems:[{id:"x",tests:[{},{}]}]});
  const now=9*86400000;
  const results={
    "lang/go":{time:0,right:true},
    "case/x/1":{time:now,right:false}
  };
  assert.deepEqual(reviewItems(items,results,now).map(i=>i.key),["case/x/1","lang/go"]);
  results["case/x/1"].right=true;
  assert.deepEqual(reviewItems(items,results,now).map(i=>i.key),["lang/go"]);
  assert.equal(reviewItems(items,results,now+3*86400000).length,2);
});

test("course reviews preserve legacy scores and reopen the right lesson",()=>{
  const units=[{id:"values"},{id:"go"},{id:"report"}];
  const items=practiceItems({languages:[{id:"go",units}],problems:[]});
  assert.deepEqual(items.map(x=>x.key),["lang/go/values","lang/go","lang/go/report"]);
  const queue=reviewItems(items,{"lang/go":{right:false,time:1},"lang/go/report":{right:false,time:2}});
  assert.deepEqual(queue.map(x=>x.index),[1,2]);
});

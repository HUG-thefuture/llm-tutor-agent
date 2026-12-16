# 研习室 v1.3.0

## 语言实验室

打开[语言页](https://hug-thefuture.github.io/llm-tutor-agent/#lang/python)，左侧选择主语言，右侧选择想对照的语言。桌面并排显示，手机上下排列。进入「动手练习」可先预测输出，再按提示修改示例。页面只校验预测值，改写代码请复制到本机运行。阶段计划与「路线」共享勾选状态。

语言内容位于 `data/languages.json`，涵盖 Python、JavaScript、TypeScript、Java、C、C++、C#、Go、Rust、Kotlin、Swift、PHP、Ruby、SQL、Bash、R。原有 15 条路线保留，新增 9 条路线。修改示例后执行 `python -m tools.build_studio`。Linux CI 通过 `tools/check_examples.py` 验证已安装工具链的示例输出，日志列出跳过项。

## 从资料到练习

1. 打开[在线版](https://hug-thefuture.github.io/llm-tutor-agent/)，选择「整理资料」。可粘贴原文或选择 UTF-8 文件。一次最多 4 MiB、300 章、800 道导入题。新导入会替换上一批资料。
2. [CourseAgent](https://github.com/HUG-thefuture/course-agent) 使用 `sections.json` 数组。保留知识点、示例、时间、易错点、拓展与习题，忽略可执行断言。请在原项目先把录音或视频转换为章节。[learn-agent](https://github.com/HUG-thefuture/learn-agent) 使用 `data/practice/*.json`，读取 topic、lang、items 的题干、起始代码和预期输出，忽略本机路径。
3. Markdown、TXT、SRT、VTT 按标题、段落或时间分组。提纲摘录前 80 段，完整原文在讲义页。缺少习题时从前 8 段生成复述题。相关内容按内置标签匹配。
4. 在练习页写下思路，展开提示，核对参考答案或预期输出。算法题可逐例提交 JSON 预测值。完成标记是自评，独立于后端判题成绩。导出按钮保存当前章和作答为纯文本。浏览器刷新会丢弃导入资料和草稿。
5. 本地版从首页「学习工作台」进入。可跳转到原导师课堂或本机判题。点「三位导师协作出题」并确认后，当前讲义前 12000 字经本机服务传给已配置的模型，可能包含云端供应商。请勿提交敏感材料。导入的代码不会自动转交判题。

## 审查与验证

| 发现 | 处理与验证 |
| --- | --- |
| 原控制台跨域放行，开发任务会写入工作区并启动测试 | 公网站点只含静态文件。本地收紧 Host 与 Origin，修正开发项目路径边界。令牌不能替代进程隔离 |
| Python 第二讲题干内嵌代码围栏，且 YAML 参数类型的冒号未转义 | 按顶格围栏解析，改用折叠文本，回归断言 py-1、py-2 同时存在 |
| 单独锁住写文件仍会丢失并发更新 | 同一进程内对读改写整体加锁。保持单 worker，多个进程仍需事务数据库 |
| 模型可能编造引文或答非所问 | 整理导师提取原文，程序校验逐字匹配，编程教练出题，审校员单独检查。角色共享模型路由，无工具调用。75 秒总超时，失败保留原笔记。审校无法保证内容完全正确 |
| 学员档案由用户选择 | 只适用于可信单机，不能用于多租户身份隔离 |

## 维护

- `python -m tools.build_studio` 从内置课程和题库重建目录。路线来自 learn-agent 在 ed03ed2 的 CURRICULUM（MIT，Copyright 2026 HUG-thefuture，见根目录 LICENSE）。刷新路线时指定 `--learn-repo ../learn-agent`，工具只读取固定提交的字面量。CourseAgent 按 c3296ef 的输出格式兼容，无运行时依赖。
- 运行 `python -m pytest -q`、`node --test tests/studio.test.mjs`（Node 22+），检查 `git diff --exit-code frontend/studio/catalog.json`。本地模型测试使用脚本化响应，实际生成质量取决于模型。
- GitHub Pages 从 gh-pages 根目录发布。只发布 frontend/studio 的 index.html、studio.css、studio.js、organize.js、catalog.json 和 .nojekyll。不要发布仓库根、配置、上传目录或工作区。回滚时从上个已验证版本重新生成静态分支提交并验证站点。

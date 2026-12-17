# 研习室 v1.6.0

## 编程助手

- [算法练习](https://hug-thefuture.github.io/llm-tutor-agent/#problem/move-zeroes)保留原有 12 题，并从 learn-agent 的 20 道题中去重接入 10 题。合并时按函数与题意匹配。链表题使用节点适配，移动零检查原数组，LRU 采用 run_lru(capacity, ops) 函数接口。
- 每道题提供思路、推演和复杂度。「边学边练」同时展示讲义与作答区。Tab 和 Shift+Tab 支持多行缩进，先按 Esc 再按 Tab 可离开编辑器。
- 92 个算法预测用例和 128 个语言预测练习独立计分。错题立即进入复习列表，答对后移出，3 天后重新出现。手动完成标记、输出预测和本机判题成绩分别记录。
- 内置练习草稿和继续位置按本机学员或在线访客存入当前浏览器，不能跨设备同步。共享设备用完请清除本机进度。不要在草稿中填写密钥。
- 仅本机研习室提供运行 Python 判题和追问。判题使用现有本机进程，追问经确认会把题目、代码前 6000 字和问题交给配置的模型服务。模型可能是云端供应商，对话进入本机学员历史。公网静态站点无代码执行、模型请求或判题接口。

## 语言实验室

[路线课程](https://hug-thefuture.github.io/llm-tutor-agent/?v=1.6#lang/python/topic/1) 按 16 种语言原有的 269 个主题编排。点击「路线」中的标题打开对应讲解，点击同行的「练习」作答。阶段下拉框可直接切换阶段，「下一课」会衔接下一阶段。「语言」和「路线」切换时保留所选语言。勾选和完成使用同一条记录。主题练习对照参考解答自评，示例包含代码片段、推演和设计情境，不能全部作为独立程序运行。其余 8 条框架与工具路线保留为清单。

路线课内容在 `data/roadmaps/`，重建目录时逐一校验语言、主题顺序、讲解、示例、练习、参考答案和配套练习编号。链接格式为 `#lang/python/topic/1`。入门练习仍使用 `#lang/python/1`，课号、草稿和原有预测成绩独立保存。导出语言笔记包含路线主题及草稿。

### 入门练习

打开[语言入门课](https://hug-thefuture.github.io/llm-tutor-agent/#lang/python/1)，左侧切换语言，目录中可直接选择章节。普通课程从变量、条件、序列、循环、函数进入筛选、特色语法和结课项目。[SQL](https://hug-thefuture.github.io/llm-tutor-agent/#lang/sql/1) 单独讲解 SELECT、CASE、排序、行过滤、分组、聚合和空值。第八课要求修正成绩统计并用两组边界数据验收。课程为入门范围，学完后可进入阶段计划继续实战。

每课先看讲解、示例与易错点，再进入「动手练习」。概念题提供即时反馈，输出预测参与错题复习，代码改写可展开完整参考解法并在本机核对。讲解和练习上方的课时导航会随页面滚动保持可见。点击「下一课」直接进入下一课讲解，浏览不会自动勾选完成。在练习底部点击「完成本课并进入下一课」可以同时记录完成进度。最后一课显示「阶段计划」。第七课沿用旧版语法题草稿和成绩。导出笔记包含当前语言的八课和本机草稿。「语法对照」保留跨语言对照功能。

语言素材位于 \`data/languages.json\`、\`data/language_syntax.json\` 和 \`tools/language_courses.py\`，涵盖 Python、JavaScript、TypeScript、Java、C、C++、C#、Go、Rust、Kotlin、Swift、PHP、Ruby、SQL、Bash、R。修改后执行 \`python -m tools.build_studio\`。Linux CI 用 \`tools/check_examples.py --required\` 对比 128 课的 384 段内置程序和预期输出，缺少工具链时失败。仅在隔离环境运行经过审查的仓库示例。

## 从资料到练习

1. 打开[在线版](https://hug-thefuture.github.io/llm-tutor-agent/)，选择「整理资料」。可粘贴原文或选择 UTF-8 文件。一次最多 4 MiB、300 章、800 道导入题。新导入会替换上一批资料。
2. [CourseAgent](https://github.com/HUG-thefuture/course-agent) 使用 `sections.json` 数组。保留知识点、示例、时间、易错点、拓展与习题，忽略可执行断言。请在原项目先把录音或视频转换为章节。[learn-agent](https://github.com/HUG-thefuture/learn-agent) 使用 `data/practice/*.json`，读取 topic、lang、items 的题干、起始代码和预期输出，忽略本机路径。
3. Markdown、TXT、SRT、VTT 按标题、段落或时间分组。提纲摘录前 80 段，完整原文在讲义页。缺少习题时从前 8 段生成复述题。相关内容按内置标签匹配。
4. 在练习页写下思路，展开提示，核对参考答案或预期输出。算法题可逐例提交 JSON 预测值。完成标记是自评，独立于后端判题成绩。导出按钮保存当前章和作答为纯文本。刷新会丢弃导入资料及其草稿。
5. 本地版从首页「学习工作台」进入。可跳转到原导师课堂，或在算法练习编辑框下方直接判题。点「三位导师协作出题」并确认后，当前讲义前 12000 字经本机服务传给已配置的模型，可能包含云端供应商。请勿提交敏感材料。导入的代码不会自动转交判题。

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
- 运行 `python -m pytest -q`、`node --test tests/studio.test.mjs`（Node 22+），检查 `git diff --exit-code frontend/studio/catalog.json`。安装 Chrome 和 Python Playwright 后，运行 `python tests/check_studio_browser.py` 检查本机界面，附加 `--public` 检查公网。追问测试使用脚本化响应，实际生成质量取决于模型。
- GitHub Pages 从 gh-pages 根目录发布。只发布 frontend/studio 的 index.html、studio.css、studio.js、organize.js、practice.js、catalog.json 和 .nojekyll。不要发布仓库根、配置、上传目录或工作区。回滚时从上个已验证版本重新生成静态分支提交并验证站点。

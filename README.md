# llm-tutor-agent — LLM 学习助手 Agent

[![CI](https://github.com/HUG-thefuture/llm-tutor-agent/actions/workflows/ci.yml/badge.svg)](https://github.com/HUG-thefuture/llm-tutor-agent/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-3.11%2B-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110%2B-green)
![License](https://img.shields.io/badge/License-MIT-green)

[打开在线研习室](https://hug-thefuture.github.io/llm-tutor-agent/) · [下载本地版](https://github.com/HUG-thefuture/llm-tutor-agent/releases/latest) · [整合说明与审查记录](docs/STUDIO.md)

**v1.6.0** [按编程路线学习](https://hug-thefuture.github.io/llm-tutor-agent/?v=1.6#lang/python/topic/1)。16 种语言按原有阶段和顺序提供 269 节主题短课。点击主题进入讲解，点击「练习」直接作答。完成状态与路线同步，原有 128 节入门课保留在「入门练习」。

**v1.5.0** [开始语言入门课](https://hug-thefuture.github.io/llm-tutor-agent/#lang/python/1)。16 种语言各 8 课，每课有知识讲解、示例推演、易错点、概念自测、输出预测和代码改写。第 8 课用成绩统计项目练习边界检查。网页在当前浏览器保存各课进度和草稿，改写代码请在本机运行。

**v1.4.0** [打开编程练习](https://hug-thefuture.github.io/llm-tutor-agent/#problem/two-sum)，选择「边学边练」同时查看题解和编辑器。预测错误的用例会进入「待复习」，答对后 3 天再提醒。内置草稿保存在当前浏览器，导入资料仅保留在内存。本机版可在原编辑框判题并向导师追问。

**v1.3.0** 新增[语言实验室](https://hug-thefuture.github.io/llm-tutor-agent/#lang/python)。可切换 16 种语言对比同题写法，预测运行结果，再改写代码并核对参考答案。

点击「整理资料」导入 CourseAgent 章节、learn-agent 练习或字幕，复习提纲后进入实操。也可以从 24 条编程路线选一个方向，或用 22 道算法题练习预测输出。本地启动后打开 [/studio/](http://127.0.0.1:8787/studio/)，可选用三位模型导师协作出题。

一个**可运行的 LLM 应用开发学习平台**：21 讲中文课程（环境→Python→LLM API→Prompt→LangChain/LangGraph→RAG→Agent→FastAPI 全栈→部署→测试质量）+
力扣题库练习 + 自主开发任务，由多 provider 大模型驱动，检索与判题全部本地化。

> 设计取向：**教学与工程同构**——`backend/core/rag.py` 既是在用的知识库，也是一份"可运行的 RAG 教材"
> （手写 BM25 + 向量混合检索，与课程里的 LangChain/FAISS 版本两相对照）。

## 核心特性

- **混合检索 RAG**：手写 BM25（中文 bigram 分词）+ Ollama 本地 embedding（nomic-embed-text 等），
  归一化融合重排；无 embedding 模型时静默退化为纯 BM25，开箱可跑
- **检索质量可量化**：内置 21 条中文问法评估集，`hit@k / MRR` 离线评估 + CI 回归门（见下方实测）
- **SSE 流式对话**：`/api/chat/stream` 增量输出（Ollama NDJSON / OpenAI SSE 双协议自适应），
  前端打字机实时渲染；某 provider 流中断就地收尾不重放
- **MCP Server**：`backend/mcp_server.py` 零依赖实现 Model Context Protocol（stdio/JSON-RPC 2.0），
  把 RAG 检索 / 课程 / 题库判题 / 进度暴露为标准工具，可接入 Claude Desktop、ZCode 等 MCP 客户端
- **多 provider 降级**：DeepSeek / 智谱 / 百炼 OpenAI 兼容接口按配置自动降级；只有本地 Ollama 也能完整运行；
  `DEMO_MODE=1` 时注入演示 provider（知识库摘录式回答），**零模型零 Key 也能完整体验**
- **AST 沙箱判题**：力扣题解子进程运行 + 内置用例判定，无需在线判题服务
- **完整 API 面**：23 个端点覆盖 对话（流式/非流式）/ 课程学习 / 力扣（运行/提示/复盘/讲解）/ 开发任务 / 知识库重建上传 / 配置自检
- **可选访问令牌**：`app.access_token` 或环境变量 `LLM_TUTOR_TOKEN` 非空即对 `/api/*` 开启鉴权
- **多学员档案**：前端可切换 learner_id，课程进度 / 力扣战绩 / 错题本按学员隔离
- **前后端一体**：FastAPI + 原生 JS 前端单页，`start.bat` 双击即用

## 检索质量实测（evals/eval_retrieval.py，246 chunks / 21 条评估集）

| 指标 | 纯 BM25 | 混合检索（BM25 + nomic-embed-text） | 增益 |
|---|---|---|---|
| hit@1 | 71.4% | **76.2%** | +4.8pp |
| hit@3 | 81.0% | **95.2%** | +14.2pp |
| hit@5 | 90.5% | **100%** | +9.5pp |
| MRR | 0.789 | **0.845** | +0.056 |

复现：`python evals/eval_retrieval.py --save`（纯 BM25 零依赖；装有 Ollama embedding 模型时自动加测对照）。
阈值已固化进 CI（`tests/test_retrieval_eval.py`）：检索实现退化到基线以下会拦截合并。

## 快速开始

```bash
pip install -r requirements.txt
# 可选：复制 .env.example 为 .env 填外部模型 Key；不填则用本地 Ollama
# 可选：ollama pull nomic-embed-text   # 启用混合检索

:: Windows 一键启动（浏览器自动打开 http://127.0.0.1:8787）
start.bat
:: 或手动
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8787
```

> 5 分钟上手指南（含 MCP 接入、公网部署）见 [docs/QUICKSTART.md](docs/QUICKSTART.md)；
> 项目全景导读见 [docs/PROJECT_GUIDE.md](docs/PROJECT_GUIDE.md)。

### MCP 接入（Claude Desktop / ZCode 等客户端）

```json
{
  "mcpServers": {
    "llm-tutor": {
      "command": "py",
      "args": ["-3", "-m", "backend.mcp_server"],
      "cwd": "<项目根目录>"
    }
  }
}
```

提供 7 个工具：`search_knowledge`（混合检索）/ `list_courses` / `get_course` /
`list_problems` / `judge_code`（本地沙箱判题）/ `get_progress` / `chat`（RAG 对话）。

### 在线与本地边界

在线版只发布 [研习室](https://hug-thefuture.github.io/llm-tutor-agent/) 静态资源。课程整理在浏览器完成，作答和导入资料在刷新后清除，完成状态保存在当前浏览器。共享设备用完后请清除本机进度。

本地版请绑定 `127.0.0.1`。开发工作流能写文件并运行测试，判题器会启动子进程。访问令牌和演示模式无法隔离不可信代码，请勿把这些 API 暴露到公网。可设置 `LLM_TUTOR_TOKEN` 并使用请求头 `X-Access-Token`。

## 架构

```mermaid
flowchart LR
    subgraph 前端
        FE[index.html + app.js]
    end
    subgraph FastAPI :8787
        API[api/routes.py · 22 端点]
        subgraph core
            LLM[llm.py 多 provider 降级 + 流式]
            RAG[rag.py BM25+向量混合检索]
            JUDGE[judge.py AST 沙箱判题]
            MEM[memory.py 会话记忆]
            WS[websearch.py]
        end
        subgraph tutors
            CUR[curriculum.py 课程]
            COD[coding.py 题库]
        end
        MCP[mcp_server.py · stdio MCP]
    end
    DB[(data/ 课程+题库+知识索引+进度)]
    OLL[Ollama :11434]
    FE --> API
    API --> LLM & RAG & JUDGE & MEM
    CUR & COD --> API
    RAG --> DB & OLL
    LLM --> OLL
    MCP --> RAG & JUDGE & MEM
```

## 测试与评估

```bash
python -m pytest -q                       # 回归测试：单元/回归门/MCP 子进程/鉴权/流式
python evals/eval_retrieval.py --save     # 检索质量评估 + 报告落盘
```

## 目录结构

```
├── backend/
│   ├── main.py            # FastAPI 装配 + lifespan 热身 + 可选访问令牌门禁
│   ├── api/routes.py      # 23 个 REST 端点（含 /api/chat/stream SSE）
│   ├── mcp_server.py      # MCP 服务器：stdio JSON-RPC 2.0，零依赖
│   ├── core/              # rag / llm(流式+demo) / judge / memory / websearch / staticcheck / config
│   └── tutors/            # curriculum 课程装配 / coding 题库 / chat 对话（流式共用 prepare）
├── frontend/              # 原生 JS 单页（无构建步骤，SSE 打字机 + 学员切换）
├── data/curriculum/       # 21 门中文课程（Markdown，frontmatter 元数据）
├── data/leetcode/         # 力扣题库（内置可判题用例）
├── docs/                  # QUICKSTART 快速上手 / PROJECT_GUIDE 全景导读
├── evals/                 # 检索质量评估脚本 + 报告
├── tests/                 # pytest 单测（含检索质量回归门 / MCP / 鉴权 / 流式）
├── prompts/ skills/       # 系统提示词 / 开发 Agent 技能矩阵
├── config.yaml            # provider / RAG / Agent 参数（模型 Key 走 .env，不入库）
└── start.bat              # Windows 双击启动
```

## 安全说明

外部模型 Key 一律走 `.env` 或系统环境变量（模板见 `.env.example`），`.env` 已被 `.gitignore`
忽略；`config.yaml` 仅含非敏感参数。克隆后无需任何凭据即可运行（本地 Ollama 模式）。

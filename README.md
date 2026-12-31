# 课笺 Class Inbox

一款离线的班级通知整理工具。粘贴带有时间和发布者的群消息，就能得到可追溯的四级学习待办。模型在本地运行，不读取聊天账号或发送消息。

## 立即体验

下载本仓库 ZIP，解压后双击 **index.html**。不需要安装运行环境或输入密钥。

页面默认载入 5 条虚构通知。展开“提交实验报告”的来源，核对第 1、2 行如何合并。假设刚获知视频提交时间，将截止补为 2026-12-31 14:00，按“按新时间重排”。该项会从 P3 升至 P0。核对勾选项，选择“导出清单”或“导出 JSON”。

输入格式为每行一条，使用北京时间。仅粘贴获准处理的脱敏内容。

```text
[2026-12-31 09:00 班长] 明早9点前提交分组名单。
```

## 从命令行验证

安装 Node.js 18 或以上版本，在项目根目录运行以下命令，无需下载第三方依赖。

```sh
node test.js
node agent.js
node skills/notice-planner/scripts/plan.js examples/demo.txt "2026-12-31 10:00"
```

第一条通过标准输入输出子进程运行测试，第二条打印完整 Agent 日志，第三条生成 Markdown 清单预览。使用 `node test.js --memory` 可以进程内方式测试协议。加上 `--record` 将重新生成 records 内的同名演示记录。

## 文档和证据

- [产品与技术文档](docs/design.md)介绍本地模型、时间规则、验证结果和局限。
- [接入 MCP 服务](docs/mcp.md)提供通信流程、配置和请求样例。
- [独立技能包](skills/notice-planner/SKILL.md)说明如何生成 Markdown 清单。
- [演示手册与 Agent 设计](docs/demo.md)提供操作步骤、运行规则和常见问题。
- [功能测试](records/tests.txt)、[分类评估](records/evaluation.json)、[工具调用](records/mcp.json)、[Agent 日志](records/agent.json)、[示例清单](records/plan.md)均可复现。

使用虚构的教学数据即可复现所有演示。日志可能包含原文，请勿提交真实聊天、个人清单或密钥。使用 [MIT License](LICENSE)。

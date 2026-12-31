# MCP Server 接入与验证

项目实现 MCP 2025-06-18 的标准输入输出工具子集。服务由客户端拉起，每行读写一条 JSON-RPC 消息。直接运行 node server.js 后等待标准输入属正常现象。

## 配置与调用

1. 运行 `node --version`，确认 Node.js 18 以上。在项目根目录运行 `node test.js`。
2. 对接受 mcpServers 的宿主，将 [mcp.example.json](../mcp.example.json) 中的 class-inbox 条目合并进已有配置。将 D:/class-inbox/server.js 替换为真实绝对路径。找不到 node 时，command 使用其完整路径。
3. 重新加载并发现 extract_notices 与 audit_tasks。在宿主中让前者接收 examples/demo.txt 的文本和基准时间，让后者接收提取出的 tasks 和同一 now。预期得到 3 项和 1 条缺失时间提醒。
4. 随附客户端通过 `node agent.js` 启动子进程。仓库中的 [完整报文](../records/mcp.json) 使用同一处理器的进程内 JSON-RPC 模式，便于逐行对照。未验证第三方桌面宿主兼容性。

## 最短请求序列

初始化应答后再发送 initialized，通知无需响应。

```jsonl
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"demo","version":"1.0"}}}
{"jsonrpc":"2.0","method":"notifications/initialized"}
{"jsonrpc":"2.0","id":2,"method":"tools/list"}
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"extract_notices","arguments":{"text":"[2026-12-31 09:00 班长] 明早9点前提交分组名单。","now":"2026-12-31 10:00"}}}
```

最后一条请求返回包含 JSON 文本的 content 数组。未知工具返回 −32602，未知方法返回 −32601，无效日期作为工具执行错误返回 isError 为 true。工具只处理内存参数，没有发消息、执行命令或读取任意路径的接口。

## 接口依据

- [MCP 初始化协商](https://modelcontextprotocol.io/specification/2025-06-18/basic/lifecycle)
- [MCP 传输规范](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports)
- [工具发现与调用](https://modelcontextprotocol.io/specification/2025-06-18/server/tools)
- [Agent Skills 格式](https://agentskills.io/specification)

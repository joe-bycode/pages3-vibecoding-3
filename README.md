# Vibe Coding Playground (ArkCoder)

用一句话的想法生成一个可直接运行的“单文件 Web App”（`HTML + CSS + JavaScript`），并在页面内实时预览。

该模板由两部分组成：
- **前端**：Next.js 14 静态导出（`output: "export"`），负责输入提示词、展示/预览生成结果
- **后端**：Pages Functions（`functions/` 目录），调用 [火山引擎方舟（Ark）](https://www.volcengine.com/docs/82379/1494384?lang=zh) Chat Completions API生成代码

生成结果会被当作 **完整的 HTML 文档**，通过 `<iframe srcdoc="...">` 进行沙箱预览。

## 运行环境

- Node.js `>= 18.17`
- npm

## 快速开始（本地开发）

1. 安装依赖

```bash
cd template/vibe-coding
npm install
```

2. 启动前端（UI）

```bash
npm run dev
```

默认打开 `http://localhost:3000`。

3. 配置“生成代码”的 API 地址
- 部署在 Pages 后：`/functions/api/generateCode`
- 本地跑了函数代理/网关后：`http://localhost:<port>/functions/api/generateCode`

## 部署到 Pages

该模板采用“静态站点 + Functions”组合部署：
- `npm run build` 后，静态资源输出到 `out/`
- `functions/` 目录作为 Pages Functions 部署（提供 `/functions/api/generateCode`）

```bash
npm run build
```

> **注意**：在Pages 平台上您可以选择自动创建 Ark 资源，Pages会为您自动创建 Ark 模型接入点，接入点的相关信息会以环境变量的形式注入到函数中。

如果您已经事先创建好了 Ark 模型接入点，也可以在创建项目时手动配置好相应环境变量，从而让您的项目可以直接使用该资源。


## Ark 环境变量（Functions 侧）

Functions 会从 **服务端环境变量**读取：
- `ARK_MODEL_ID`：模型/Endpoint ID
- `ARK_API_KEY`：Ark API Key

## 使用方式

- 在首页输入一句需求（例如 “Build a calculator app”）
- 点击生成，右侧 iframe 会随着流式返回完成渲染预览
- 左侧可展示完整生成的 `index.html` 代码

## 目录结构

- [app/(main)/page.tsx](app/(main)/page.tsx)：主页面（输入、请求、流式读取、展示）
- [components/code-viewer.tsx](components/code-viewer.tsx)：代码展示 + iframe `srcdoc` 预览
- [functions/api/generateCode.js](functions/api/generateCode.js)：调用 Ark（`stream: true`）并把 SSE `data: ...` 解析为纯文本输出

## 实现细节

- 前端通过 `ReadableStream` 读取流式响应，持续拼接文本并更新 `generatedCode`
- Functions 使用 `TransformStream` 逐行解析 Ark SSE 数据，提取 `choices[0].delta.content` 并直接输出
- 生成代码被要求“只返回 HTML，不要 Markdown 包裹”，并以 `<!DOCTYPE html>` 开头

## 安全与注意事项

- 不要把 `ARK_API_KEY` 暴露到浏览器端；它必须只存在于 Functions 的服务端环境变量中
- 生成的 HTML 会在 iframe 中执行脚本
- 当前 Ark 请求地址固定为 `https://ark.cn-beijing.volces.com/api/v3/chat/completions`（见 [generateCode.js](functions/api/generateCode.js)）；如需适配其他 Region/域名，请在函数中调整

## Credits

- Inspired by [llamacoder](https://github.com/Nutlope/llamacoder)
- Derived from [deepseekCoder](https://github.com/sing1ee/deepseekCoder)

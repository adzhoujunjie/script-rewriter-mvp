# N特多品类脚本修改（MVP）

一个面向新手的最小可用版本：输入一条达人口播脚本，选择脚本方向、修改目标、达人类型与原稿保留度后，调用 OpenAI API 返回固定格式结果。

## 功能范围（第一版）
- 仅支持**单条脚本**修改。
- 支持可选访问密码保护（APP_PASSWORD）。
- 无登录、无数据库、无批量导入。
- 后端每次生成都**重新读取本地规则 markdown 文件**（不缓存）。

## 技术栈
- Node.js + Express
- 原生 HTML/CSS/JS
- OpenAI Node SDK

## 目录结构

```text
.
├─ public/
│  ├─ app.js
│  ├─ index.html
│  └─ style.css
├─ rules/
│  ├─ bad_examples.md
│  ├─ good_examples.md
│  └─ script_skill_rules.md
├─ src/
│  ├─ idGenerator.js
│  ├─ promptBuilder.js
│  ├─ ruleLoader.js
│  ├─ server.js
│  └─ validator.js
├─ .env.example
├─ .gitignore
├─ package.json
└─ README.md
```

## 安装依赖

```bash
npm install
```

## 创建 .env

1. 复制模板：

```bash
cp .env.example .env
```

2. 编辑 `.env`，填写：

```env
OPENAI_API_KEY=你的真实Key
OPENAI_MODEL=你要使用的模型名
OPENAI_BASE_URL=
PORT=3000
OPENAI_PROXY_URL=http://127.0.0.1:7890
APP_PASSWORD=
```

> 注意：`OPENAI_API_KEY` 只在后端读取，前端不会暴露该值。

> 中国网络环境建议在 `.env` 中配置 `OPENAI_PROXY_URL=http://127.0.0.1:7890`，让后端通过本地 Clash 代理访问 OpenAI。

### 使用云飞 API（OpenAI 兼容接口）

如果你希望改用云飞 API，请将 `.env` 配置为：

```env
OPENAI_API_KEY=云飞API Key
OPENAI_MODEL=云飞支持的模型名
OPENAI_BASE_URL=https://apiyunfei.com/v1
PORT=3000
```

## 启动本地服务

```bash
npm run dev
```

启动成功后访问：

- http://localhost:3000


## 配置健康检查（推荐先做）

启动服务后，先访问：

- http://localhost:3000/api/health

期望返回类似：

```json
{
  "ok": true,
  "hasApiKey": true,
  "model": "gpt-4.1-mini"
}
```

说明：
- `hasApiKey` 只显示是否读取到 Key（`true/false`），不会返回 Key 内容。
- `model` 用于确认当前生效的 `OPENAI_MODEL`。


## 如何测试第一条脚本

1. 在页面输入原始脚本。
2. 选择脚本方向、修改目标、达人类型。
3. 点击“生成修改稿”。
4. 期望看到固定 4 项输出：
   - 脚本编号
   - 问题诊断
   - 修改后脚本（默认最多 200 字）
   - 修改说明

## 常见报错与排查

### 1) 页面提示“生成失败，请检查 API Key、模型名称或网络。”
- 检查 `.env` 是否存在且有 `OPENAI_API_KEY`。
- 检查 `OPENAI_MODEL` 名称是否可用。
- 检查网络是否能访问 OpenAI 接口。
- 查看服务端控制台报错详情。

### 2) 服务端返回“服务器缺少 OPENAI_API_KEY”
- 说明 `.env` 未配置或变量名写错。

### 3) 模型输出不是 JSON
- 后端已做兜底，不会让页面直接崩溃。
- 可优化 `src/promptBuilder.js` 里的提示词，增强 JSON 稳定性。

### 4) 修改规则后不生效
- 本项目每次点击生成都会重新读取 `rules/*.md`。
- 若仍未生效，确认你修改的是当前项目目录下的规则文件。


## 访问密码（可选）

- 当 `.env` 配置 `APP_PASSWORD` 为非空时，页面会先显示密码输入界面。
- 密码校验在后端进行，且 `/api/rewrite` 每次请求都会校验访问密码。
- 当 `APP_PASSWORD` 为空时，不启用访问保护，便于本地开发。

## 原稿保留度说明

页面新增“原稿保留度”选项，并通过 `preservationLevel` 传给后端：

- `轻改`：尽量保留原稿结构，只优化表达和逻辑
- `中改`（默认）：保留核心信息，重组表达，让脚本更自然
- `重写`：只保留核心卖点，允许大幅重写

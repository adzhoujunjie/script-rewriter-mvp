const path = require("path");
const express = require("express");
const dotenv = require("dotenv");
const OpenAI = require("openai");
const { ProxyAgent, fetch: undiciFetch } = require("undici");

const { loadRules } = require("./ruleLoader");
const { buildPrompt } = require("./promptBuilder");
const { validateInput } = require("./validator");
const { generateScriptId } = require("./idGenerator");

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

const app = express();
const port = Number(process.env.PORT || 3000);
const model = (process.env.OPENAI_MODEL || "").trim();
const apiKey = process.env.OPENAI_API_KEY;
const baseUrl = (process.env.OPENAI_BASE_URL || "").trim();
const proxyUrl = (process.env.OPENAI_PROXY_URL || "").trim();
const appPassword = String(process.env.APP_PASSWORD || "").trim();
const proxyAgent = proxyUrl ? new ProxyAgent(proxyUrl) : undefined;
const openaiFetch = proxyAgent
  ? (url, options = {}) => undiciFetch(url, { ...options, dispatcher: proxyAgent })
  : undefined;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.resolve(__dirname, "..", "public")));

function isPasswordValid(inputPassword = "") {
  if (!appPassword) return true;
  return String(inputPassword || "") === appPassword;
}

function getPasswordFromRequest(req) {
  return String(req.get("x-app-password") || req.body?.password || "");
}

app.get("/api/access-check", (_req, res) => {
  res.json({
    ok: true,
    requiresPassword: Boolean(appPassword),
  });
});

app.post("/api/auth", (req, res) => {
  if (isPasswordValid(getPasswordFromRequest(req))) {
    return res.json({ ok: true });
  }

  return res.status(401).json({
    ok: false,
    message: "访问密码错误。",
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    hasApiKey: Boolean(apiKey),
    model: model || null,
  });
});

app.post("/api/rewrite", async (req, res) => {
  if (!isPasswordValid(getPasswordFromRequest(req))) {
    return res.status(401).json({
      ok: false,
      message: "访问密码错误。",
    });
  }

  const validation = validateInput(req.body);
  if (!validation.isValid) {
    return res.status(400).json({
      ok: false,
      message: validation.errors.join("；"),
    });
  }

  if (!apiKey) {
    return res.status(500).json({
      ok: false,
      message: "生成失败：未读取到 OPENAI_API_KEY，请检查 .env 配置并重启服务。",
    });
  }

  if (!model) {
    return res.status(500).json({
      ok: false,
      message: "生成失败：OPENAI_MODEL 为空，请在 .env 中配置模型名并重启服务。",
    });
  }

  const client = new OpenAI({
    apiKey,
    ...(baseUrl ? { baseURL: baseUrl } : {}),
    fetch: openaiFetch,
  });

  try {
    // MVP 阶段：每次请求都重新读取规则文件，不做缓存
    const rules = await loadRules();
    const prompt = buildPrompt({ input: validation.value, rules });

    const response = await client.responses.create({
      model,
      input: prompt,
      temperature: 0.7,
    });

    const content = (response.output_text || "").trim();
    let parsed;

    try {
      parsed = JSON.parse(content);
    } catch (parseError) {
      return res.status(502).json({
        ok: false,
        message: "生成失败：模型返回内容不是合法 JSON，请重试或调整提示词。",
      });
    }

    return res.json({
      ok: true,
      data: {
        脚本编号: generateScriptId(),
        问题诊断: String(parsed["问题诊断"] || ""),
        修改后脚本: String(parsed["修改后脚本"] || "").slice(0, 200),
        修改说明: String(parsed["修改说明"] || ""),
      },
    });
  } catch (error) {
    console.error("[POST /api/rewrite] OpenAI API 调用失败：", error);

    const status = Number(error?.status) || 500;
    const code = String(error?.code || "").toLowerCase();
    const type = String(error?.type || "").toLowerCase();
    const message = String(error?.message || "");
    const lower = message.toLowerCase();

    let userMessage = "生成失败：调用 OpenAI 接口时发生未知错误，请查看服务端日志。";

    if (status === 401 || status === 403 || code.includes("invalid_api_key") || lower.includes("incorrect api key") || lower.includes("api key") || lower.includes("permission")) {
      userMessage = "生成失败：API Key 无效或权限不足，请检查 OPENAI_API_KEY。";
    } else if (status === 404 || code === "model_not_found" || lower.includes("model") && (lower.includes("not found") || lower.includes("does not exist") || lower.includes("not have access"))) {
      userMessage = "生成失败：模型名称不存在或无权限，请检查 OPENAI_MODEL。";
    } else if (code.includes("enotfound") || code.includes("econnrefused") || code.includes("etimedout") || type.includes("api_connection") || lower.includes("network") || lower.includes("fetch failed") || lower.includes("connection")) {
      userMessage = "生成失败：网络无法访问 OpenAI，请检查本机网络或代理设置。";
    }

    return res.status(status).json({
      ok: false,
      message: userMessage,
    });
  }
});

app.listen(port, () => {
  console.log("[config] OPENAI_API_KEY loaded:", Boolean(apiKey));
  console.log("[config] OPENAI_MODEL:", model || "");
  console.log("[config] OPENAI_BASE_URL loaded:", Boolean(baseUrl));
  console.log("[config] PORT:", port);
  console.log("[config] OPENAI_PROXY_URL loaded:", Boolean(proxyUrl));
  console.log("[config] APP_PASSWORD loaded:", Boolean(appPassword));
  console.log(`Server running at http://localhost:${port}`);
});

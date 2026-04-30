const path = require("path");
const express = require("express");
const dotenv = require("dotenv");
const OpenAI = require("openai");

const { loadRules } = require("./ruleLoader");
const { buildPrompt } = require("./promptBuilder");
const { validateInput } = require("./validator");
const { generateScriptId } = require("./idGenerator");

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

const app = express();
const port = Number(process.env.PORT || 3000);
const model = String(process.env.OPENAI_MODEL || "").trim();
const apiKey = String(process.env.OPENAI_API_KEY || "").trim();

function classifyOpenAIError(error) {
  const status = Number(error?.status) || 500;
  const code = String(error?.code || "");
  const msg = String(error?.message || "").toLowerCase();

  if (status === 401 || msg.includes("invalid api key") || code === "invalid_api_key") {
    return { status: 401, message: "API Key 无效或权限不足，请检查 OPENAI_API_KEY。" };
  }

  if (
    status === 403 ||
    code === "model_not_found" ||
    msg.includes("model") && (msg.includes("not found") || msg.includes("access"))
  ) {
    return { status: 403, message: "模型名称不存在或无权限，请检查 OPENAI_MODEL。" };
  }

  if (
    code === "enotfound" ||
    code === "econnrefused" ||
    code === "etimedout" ||
    msg.includes("network") ||
    msg.includes("fetch failed")
  ) {
    return { status: 502, message: "网络无法访问 OpenAI，请检查网络或代理设置。" };
  }

  return { status, message: `OpenAI 调用失败：${error?.message || "未知错误"}` };
}

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.resolve(__dirname, "..", "public")));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    hasApiKey: Boolean(apiKey),
    model,
  });
});

app.post("/api/rewrite", async (req, res) => {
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
      message: "未读取到 OPENAI_API_KEY，请检查 .env 配置。",
    });
  }

  if (!model) {
    return res.status(500).json({
      ok: false,
      message: "OPENAI_MODEL 为空，请在 .env 中设置模型名称。",
    });
  }

  const client = new OpenAI({ apiKey });

  try {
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
    } catch (_e) {
      console.error("[JSON_PARSE_ERROR] 模型返回内容不是合法 JSON", {
        contentPreview: content.slice(0, 300),
      });

      parsed = {
        问题诊断: "模型返回内容不是合法 JSON，已自动兜底处理。",
        修改后脚本: content.slice(0, 200) || "暂未生成可用脚本，请重试。",
        修改说明: "请稍后重试，或优化规则与提示词后再生成。",
      };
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
    console.error("[OPENAI_API_ERROR]", {
      name: error?.name,
      status: error?.status,
      code: error?.code,
      type: error?.type,
      message: error?.message,
      stack: error?.stack,
    });

    const classified = classifyOpenAIError(error);

    return res.status(classified.status).json({
      ok: false,
      message: classified.message,
    });
  }
});

app.listen(port, () => {
  console.log("Server started with config:");
  console.log(`- hasApiKey: ${Boolean(apiKey)}`);
  console.log(`- OPENAI_MODEL: ${model || "(empty)"}`);
  console.log(`- PORT: ${port}`);
  console.log(`- URL: http://localhost:${port}`);
});

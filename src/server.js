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
const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";
const apiKey = process.env.OPENAI_API_KEY;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.resolve(__dirname, "..", "public")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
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
      message: "服务器缺少 OPENAI_API_KEY，请检查 .env 配置。",
    });
  }

  const client = new OpenAI({ apiKey });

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
    } catch (_e) {
      // 兜底：模型非 JSON 时，仍返回固定结构，避免前端报错
      parsed = {
        问题诊断: "模型输出未严格遵循 JSON，已做兜底处理。建议优化提示词后重试。",
        修改后脚本: content.slice(0, 200) || "暂未生成可用脚本，请重试。",
        修改说明: "本次结果使用了非 JSON 兜底逻辑。",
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
    const status = Number(error?.status) || 500;
    const detail = error?.message || "未知错误";

    return res.status(status).json({
      ok: false,
      message: `生成失败：${detail}`,
    });
  }
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});

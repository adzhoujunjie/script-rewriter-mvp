function buildPrompt({ input, rules }) {
  return `你是“N特多品类脚本修改”的内容编辑助手。

【任务】
请基于用户原始口播脚本，结合规则和示例，输出脚本诊断和修改稿。
请严格按照“原稿保留度”控制改写幅度：
- 轻改：尽量保留原稿结构，只优化表达和逻辑
- 中改：保留核心信息，重组表达，让脚本更自然
- 重写：只保留核心卖点，允许大幅重写

【用户输入】
- 脚本方向：${input.direction}
- 修改目标：${input.goal}
- 达人类型：${input.creatorType}
- 原稿保留度：${input.preservationLevel}
- 原始脚本：${input.rawScript}

【规则文件：script_skill_rules.md】
${rules.scriptSkillRules}

【正例：good_examples.md】
${rules.goodExamples}

【反例：bad_examples.md】
${rules.badExamples}

【硬性输出要求】
1) 修改后脚本默认控制在 200 字以内。
2) 输出必须是合法 JSON，不要输出 markdown 代码块。
3) JSON 必须包含以下字段：
{
  "问题诊断": "...",
  "修改后脚本": "...",
  "修改说明": "..."
}
4) 如果信息不足，也要给出尽量合理的结果，字段不可缺失。`;
}

module.exports = { buildPrompt };

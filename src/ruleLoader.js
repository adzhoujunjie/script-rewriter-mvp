const fs = require("fs/promises");
const path = require("path");

async function loadRules() {
  const base = path.resolve(__dirname, "..", "rules");

  const [scriptSkillRules, goodExamples, badExamples] = await Promise.all([
    fs.readFile(path.join(base, "script_skill_rules.md"), "utf8"),
    fs.readFile(path.join(base, "good_examples.md"), "utf8"),
    fs.readFile(path.join(base, "bad_examples.md"), "utf8"),
  ]);

  return { scriptSkillRules, goodExamples, badExamples };
}

module.exports = { loadRules };

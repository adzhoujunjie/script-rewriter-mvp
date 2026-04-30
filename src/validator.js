const DIRECTIONS = ["性价比", "靠谱保障", "购买攻略", "供应商视角", "真实购买"];
const GOALS = ["只优化原方向", "更人话精简", "新切口版本"];
const CREATOR_TYPES = ["干货教学型", "吐槽型", "测评型", "老骑手经验型", "朋友故事型"];
const PRESERVATION_LEVELS = ["轻改", "中改", "重写"];

function validateInput(payload) {
  const errors = [];

  const rawScript = String(payload?.rawScript || "").trim();
  const direction = String(payload?.direction || "").trim();
  const goal = String(payload?.goal || "").trim();
  const creatorType = String(payload?.creatorType || "").trim();
  const preservationLevel = String(payload?.preservationLevel || "").trim();

  if (!rawScript) errors.push("原始脚本不能为空");
  if (!DIRECTIONS.includes(direction)) errors.push("脚本方向不合法");
  if (!GOALS.includes(goal)) errors.push("修改目标不合法");
  if (!CREATOR_TYPES.includes(creatorType)) errors.push("达人类型不合法");
  if (!PRESERVATION_LEVELS.includes(preservationLevel)) errors.push("原稿保留度不合法");

  return {
    isValid: errors.length === 0,
    errors,
    value: { rawScript, direction, goal, creatorType, preservationLevel },
  };
}

module.exports = { validateInput, DIRECTIONS, GOALS, CREATOR_TYPES, PRESERVATION_LEVELS };

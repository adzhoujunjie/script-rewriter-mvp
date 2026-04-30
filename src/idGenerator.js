function generateScriptId() {
  const now = new Date();
  const date = now.toISOString().slice(0, 10).replace(/-/g, "");
  const time = now.toTimeString().slice(0, 8).replace(/:/g, "");
  return `SR-${date}-${time}`;
}

module.exports = { generateScriptId };

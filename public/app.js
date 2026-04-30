const submitBtn = document.getElementById("submitBtn");
const statusEl = document.getElementById("status");
const resultEl = document.getElementById("result");

submitBtn.addEventListener("click", async () => {
  const payload = {
    rawScript: document.getElementById("rawScript").value,
    direction: document.getElementById("direction").value,
    goal: document.getElementById("goal").value,
    creatorType: document.getElementById("creatorType").value,
  };

  statusEl.textContent = "生成中，请稍候...";
  resultEl.textContent = "";

  try {
    const res = await fetch("/api/rewrite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok || !data.ok) {
      throw new Error(data?.message || "请求失败");
    }

    const output = data.data;
    resultEl.textContent = [
      `脚本编号：${output["脚本编号"]}`,
      `问题诊断：${output["问题诊断"]}`,
      `修改后脚本：${output["修改后脚本"]}`,
      `修改说明：${output["修改说明"]}`,
    ].join("\n\n");

    statusEl.textContent = "生成成功。";
  } catch (error) {
    console.error(error);
    statusEl.textContent = "生成失败，请检查 API Key、模型名称或网络。";
    resultEl.textContent = "";
  }
});

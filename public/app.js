const submitBtn = document.getElementById("submitBtn");
const statusEl = document.getElementById("status");
const resultEl = document.getElementById("result");

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderResultCards(output) {
  resultEl.innerHTML = `
    <article class="result-card">
      <h3>脚本编号</h3>
      <p>${escapeHtml(output["脚本编号"] || "-")}</p>
    </article>
    <article class="result-card">
      <h3>问题诊断</h3>
      <p>${escapeHtml(output["问题诊断"] || "-")}</p>
    </article>
    <article class="result-card highlight">
      <h3>修改后脚本</h3>
      <p>${escapeHtml(output["修改后脚本"] || "-")}</p>
    </article>
    <article class="result-card">
      <h3>修改说明</h3>
      <p>${escapeHtml(output["修改说明"] || "-")}</p>
    </article>
  `;
}

function showStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.add("show");
  statusEl.classList.toggle("error", isError);
}

submitBtn.addEventListener("click", async () => {
  const payload = {
    rawScript: document.getElementById("rawScript").value,
    direction: document.getElementById("direction").value,
    goal: document.getElementById("goal").value,
    creatorType: document.getElementById("creatorType").value,
  };

  showStatus("正在基于脚本 Skill 生成...");
  resultEl.innerHTML = '<div class="result-empty">正在生成，请稍候...</div>';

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

    renderResultCards(data.data || {});
    showStatus("生成成功。");
  } catch (error) {
    console.error(error);
    showStatus("生成失败，请检查 API Key、模型名称或网络。", true);
    resultEl.innerHTML = '<div class="result-empty">暂无结果，请修改参数后重试。</div>';
  }
});

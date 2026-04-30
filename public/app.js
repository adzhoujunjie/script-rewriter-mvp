const submitBtn = document.getElementById("submitBtn");
const statusEl = document.getElementById("status");
const resultEl = document.getElementById("result");

const APP_PASSWORD_KEY = "appPassword";
let appPassword = "";

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderResultCards(output) {
  const rewrittenScript = output["修改后脚本"] || "";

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
      <div class="result-card-head">
        <h3>修改后脚本</h3>
        <button id="copyBtn" class="copy-btn" ${rewrittenScript ? "" : "disabled"}>复制脚本</button>
      </div>
      <p>${escapeHtml(rewrittenScript || "-")}</p>
    </article>
    <article class="result-card">
      <h3>修改说明</h3>
      <p>${escapeHtml(output["修改说明"] || "-")}</p>
    </article>
  `;

  const copyBtn = document.getElementById("copyBtn");
  if (copyBtn && rewrittenScript) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(rewrittenScript);
        copyBtn.textContent = "已复制";
        copyBtn.disabled = true;
        setTimeout(() => {
          copyBtn.textContent = "复制脚本";
          copyBtn.disabled = false;
        }, 1200);
      } catch (error) {
        console.error(error);
      }
    });
  }
}

function showStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.add("show");
  statusEl.classList.toggle("error", isError);
}

async function ensureAccess() {
  const checkRes = await fetch("/api/access-check");
  const checkData = await checkRes.json();

  if (!checkData.requiresPassword) {
    return;
  }

  const existing = sessionStorage.getItem(APP_PASSWORD_KEY) || "";
  if (existing) {
    appPassword = existing;
    return;
  }

  document.body.innerHTML = `
    <main class="auth-page">
      <section class="auth-card">
        <h1>N特多品类脚本修改</h1>
        <p>请输入访问密码后继续使用工具。</p>
        <input id="passwordInput" type="password" placeholder="请输入访问密码" />
        <button id="unlockBtn">进入工具</button>
        <p id="authStatus" class="status show">等待输入密码。</p>
      </section>
    </main>
  `;

  const unlockBtn = document.getElementById("unlockBtn");
  const passwordInput = document.getElementById("passwordInput");
  const authStatus = document.getElementById("authStatus");

  unlockBtn.addEventListener("click", async () => {
    const password = passwordInput.value;
    authStatus.textContent = "校验中...";
    authStatus.classList.remove("error");

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        throw new Error(data?.message || "密码错误");
      }

      sessionStorage.setItem(APP_PASSWORD_KEY, password);
      window.location.reload();
    } catch (error) {
      authStatus.textContent = error.message || "密码校验失败";
      authStatus.classList.add("error");
    }
  });
}

submitBtn.addEventListener("click", async () => {
  const payload = {
    rawScript: document.getElementById("rawScript").value,
    direction: document.getElementById("direction").value,
    goal: document.getElementById("goal").value,
    creatorType: document.getElementById("creatorType").value,
    preservationLevel: document.getElementById("preservationLevel").value,
  };

  showStatus("正在基于脚本 Skill 生成...");
  resultEl.innerHTML = '<div class="result-empty">正在生成，请稍候...</div>';

  try {
    const res = await fetch("/api/rewrite", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-app-password": appPassword || sessionStorage.getItem(APP_PASSWORD_KEY) || "",
      },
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
    showStatus("生成失败，请检查配置或访问密码。", true);
    resultEl.innerHTML = '<div class="result-empty">暂无结果，请修改参数后重试。</div>';
  }
});

ensureAccess().catch((error) => {
  console.error(error);
  showStatus("访问校验失败，请刷新页面重试。", true);
});

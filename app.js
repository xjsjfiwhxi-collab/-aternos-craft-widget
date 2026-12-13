const SERVER = "1234-5iAQ.aternos.me";
const API = "https://api.mcsrvstat.us/3/" + encodeURIComponent(SERVER);
const ATERNOS_URL = "https://aternos.org/";
const $ = id => document.getElementById(id);
let previousOnline = null;
let startedAt = null;
let lastCheck = null;

function setStatus(state, label) {
  const pill = $("statusPill");
  pill.className = "status-pill " + state;
  pill.querySelector("span").textContent = label;
}
function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(total / 86400), h = Math.floor(total % 86400 / 3600);
  const m = Math.floor(total % 3600 / 60);
  return `${d}д ${h}ч ${m}м`;
}
function updateUptime(isOnline) {
  const now = Date.now();
  if (!isOnline) {
    startedAt = null;
    $("uptime").textContent = "Не работает";
    $("uptimeNote").textContent = "Отсчёт сбросится после остановки сервера";
    return;
  }
  if (!startedAt) {
    startedAt = now;
    localStorage.setItem("acw_started_at", String(startedAt));
  }
  $("uptime").textContent = formatDuration(now - startedAt);
  $("uptimeNote").textContent = "Отсчёт с момента первого обнаружения онлайн";
}

async function refreshStatus() {
  $("refresh").textContent = "…";
  $("error").textContent = "";

  try {
    const response = await fetch(API, {cache:"no-store"});

    if (!response.ok) {
      throw new Error("Сервис статуса ответил: " + response.status);
    }

    const data = await response.json();
    lastCheck = new Date();

    const motdText = (data.motd?.clean || []).join(" ");
    const reportedVersion = String(data.version || "");

    const isActuallyOnline = Boolean(
      data.online &&
      data.protocol?.version !== -1 &&
      !reportedVersion.toLowerCase().includes("offline") &&
      !motdText.toLowerCase().includes("this server is offline")
    );

    if (isActuallyOnline) {
      setStatus("online", "СЕРВЕР ОНЛАЙН");

      const online = data.players?.online ?? 0;
      const max = data.players?.max ?? "?";

      $("players").textContent = `${online} / ${max}`;
      $("version").textContent =
        data.version || data.protocol?.name || "Неизвестно";

      if (previousOnline === false) startedAt = null;
      if (!startedAt) startedAt = Date.now();

      updateUptime(true);
      previousOnline = true;

    } else {
      setStatus("pending", "СТАТУС НЕ ПОДТВЕРЖДЁН");

      $("error").textContent =
        "Мониторинг не получил ответ от сервера. Это не обязательно означает, что сервер выключен.";

      // Не сбрасываем игроков, версию и время работы:
      // сервер может быть доступен, даже если мониторинг его не видит.
    }

    $("updated").textContent =
      "Проверено: " +
      lastCheck.toLocaleTimeString("ru-RU", {
        hour:"2-digit",
        minute:"2-digit"
      });

  } catch (error) {
    setStatus("pending", "НЕТ ДАННЫХ");
    $("error").textContent =
      "Не удалось получить статус. Попробуй обновить позже.";
    $("updated").textContent = "Ошибка проверки";

  } finally {
    $("refresh").textContent = "↻";
  }
}

$("refresh").addEventListener("click", refreshStatus);
$("launch").addEventListener("click", () => window.open(ATERNOS_URL, "_blank", "noopener"));
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(()=>{}));
}
refreshStatus();
setInterval(refreshStatus, 60000);
setInterval(() => {
  if (previousOnline && startedAt) $("uptime").textContent = formatDuration(Date.now()-startedAt);
}, 10000);

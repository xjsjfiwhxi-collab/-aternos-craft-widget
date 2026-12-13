
const SERVER = "1234-5iAQ.aternos.me";
const SERVER_ADDRESS = "1234-5iAQ.aternos.me:16057";
const API = "https://api.mcsrvstat.us/3/" + encodeURIComponent(SERVER);
const ATERNOS_URL = "https://aternos.org/";

const $ = id => document.getElementById(id);

let startedAt = null;
let uptimeTimer = null;
let checking = false;

function setStatus(state, label) {
  const pill = $("statusPill");
  pill.className = "status-badge " + state;
  pill.innerHTML = '<span class="status-dot"></span>' + label;
}

function updateUptime() {
  if (!startedAt) {
    $("uptime").textContent = "—";
    return;
  }

  const seconds = Math.floor((Date.now() - startedAt) / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  $("uptime").textContent = hours > 0
    ? `${hours} ч ${minutes} мин`
    : `${minutes} мин`;
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}

async function refreshStatus() {
  if (checking) return;
  checking = true;

  $("refresh").textContent = "…";
  $("error").textContent = "";

  setStatus("pending", "ПРОВЕРКА...");

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    let response;

    try {
      response = await fetch(API, {
        cache: "no-store",
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      throw new Error("Ошибка сервиса: " + response.status);
    }

    const data = await response.json();

    $("updated").textContent =
      "Проверено: " +
      new Date().toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit"
      });

    if (data.online === true) {
      setStatus("online", "СЕРВЕР ОНЛАЙН");

      const online = data.players?.online;
      const max = data.players?.max;

      $("players").textContent =
        online != null && max != null ? `${online} / ${max}` : "Нет данных";

      $("version").textContent =
        data.version || data.protocol?.name || "Неизвестно";

      if (!startedAt) {
        startedAt = Date.now();
        clearInterval(uptimeTimer);
        uptimeTimer = setInterval(updateUptime, 60000);
      }

      updateUptime();

    } else {
      setStatus("pending", "НЕТ ОТВЕТА");

      $("error").textContent =
        "Мониторинг не смог связаться с сервером. Сервер может продолжать работать.";

      // Не объявляем сервер выключенным без надёжного подтверждения.
      // Последние известные данные не стираем.
    }

  } catch (error) {
    setStatus("pending", "НЕТ ДАННЫХ");

    $("error").textContent = error.name === "AbortError"
      ? "Проверка заняла слишком много времени."
      : "Не удалось получить данные мониторинга.";

    $("updated").textContent = "Ошибка проверки";

  } finally {
    $("refresh").textContent = "↻";
    checking = false;
  }
}

$("refresh").addEventListener("click", refreshStatus);

$("launch").addEventListener("click", () => {
  window.open(ATERNOS_URL, "_blank", "noopener");
});

$("copyAddress").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(SERVER_ADDRESS);
    showToast("Адрес сервера скопирован!");
  } catch {
    showToast("Не удалось скопировать адрес");
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

refreshStatus();
setInterval(refreshStatus, 60000);

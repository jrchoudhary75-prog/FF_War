const uid = localStorage.getItem("FF_WAR_UID");

if (!uid) {
  window.location.href = "index.html";
}

document.addEventListener("DOMContentLoaded", () => {
  const cachedName = localStorage.getItem("FF_WAR_NAME");
  const cachedStats = localStorage.getItem("FF_WAR_STATS");
  if (cachedName) document.getElementById("pName").innerText = cachedName;
  if (cachedStats) document.getElementById("pStats").innerText = cachedStats;
});

window.onload = async function() {
  try {
    const res = await fetch(`${FIREBASE_URL}/Users/${uid}.json`);
    const user = await res.json();

    if (!user) {
      localStorage.clear();
      window.location.href = "index.html";
      return;
    }

    const totalBal = Number(user.Deposited !== undefined ? user.Deposited : (user.Wallet || 0)) + Number(user.Winning || 0);
    const freshName = user.Name || "PLAYER";
    const freshStats = `LVL ${user.Level || 1} • ₹${totalBal}`;

    document.getElementById("pName").innerText = freshName;
    document.getElementById("pStats").innerText = freshStats;

    localStorage.setItem("FF_WAR_NAME", freshName);
    localStorage.setItem("FF_WAR_STATS", freshStats);

    if (user.Inbox) {
      const messages = Object.values(user.Inbox);
      const hasUnread = messages.some(msg => msg.read === false);
      if (hasUnread) {
        document.getElementById("mailDot").style.display = "block";
      }
    }
  } catch (err) {}
};

function openPage(pageUrl, loaderText = "LOADING...") {
  navigateTo(pageUrl, loaderText);
}

async function openFreeMatchesWithAd() {
  await watchMultipleAds(1, "UNLOCK FREE MATCHES");
  navigateTo("matches.html?type=free", "LOADING FREE MATCHES...");
}

function openLiveStream() {
  navigateTo("live.html", "LOADING STREAM...");
}

function openSettingsModal() {
  document.getElementById("settingsModal").style.display = "flex";
}

function closeSettingsModal() {
  document.getElementById("settingsModal").style.display = "none";
}

async function openCustomerSupport() {
  closeSettingsModal();
  if (typeof SUPPORT_URL !== "undefined" && SUPPORT_URL.startsWith("http")) {
    navigateTo(SUPPORT_URL, "OPENING SUPPORT...");
  } else {
    await showAppAlert("Support link config.js mein set karein!", "CUSTOMER SUPPORT");
  }
}

async function toggleFullScreen() {
  closeSettingsModal();
  if (!document.fullscreenElement) {
    try {
      await document.documentElement.requestFullscreen();
    } catch (e) {
      await showAppAlert("Full Screen mode is device/browser par supported nahi hai.", "FULL SCREEN");
    }
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }
}

async function logoutUser() {
  closeSettingsModal();
  const ok = await showAppConfirm("Kya aap apna account logout karna chahte hain?", "LOGOUT");
  if (ok) {
    showLoader("LOGGING OUT...");
    localStorage.clear();
    setTimeout(() => {
      window.location.href = "index.html";
    }, 300);
  }
}

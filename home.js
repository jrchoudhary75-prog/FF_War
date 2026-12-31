const uid = localStorage.getItem("FF_WAR_UID");

if (!uid) {
  window.location.href = "index.html";
}

// 1. Page khulte hi turant Cache se Name aur Balance dikhayein
document.addEventListener("DOMContentLoaded", () => {
  const cachedName = localStorage.getItem("FF_WAR_NAME");
  const cachedStats = localStorage.getItem("FF_WAR_STATS");
  if (cachedName) document.getElementById("pName").innerText = cachedName;
  if (cachedStats) document.getElementById("pStats").innerText = cachedStats;
});

// 2. Background mein Firebase aur FF Nickname sync karein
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
    let freshName = user.Name || "PLAYER";
    const freshStats = `LVL ${user.Level || 1} • ₹${totalBal}`;

    document.getElementById("pName").innerText = freshName;
    document.getElementById("pStats").innerText = freshStats;

    localStorage.setItem("FF_WAR_NAME", freshName);
    localStorage.setItem("FF_WAR_STATS", freshStats);

    // Agar login ke waqt API slow thi aur user ne manually profile edit nahi ki hai, toh background mein sync karein
    if (user.AutoNameSynced === false && user.ManualName !== true) {
      backgroundSyncFFNickname(uid);
    }

    if (user.Inbox) {
      const messages = Object.values(user.Inbox);
      const hasUnread = messages.some(msg => msg.read === false);
      if (hasUnread) {
        document.getElementById("mailDot").style.display = "block";
      }
    }
  } catch (err) {}
};

async function backgroundSyncFFNickname(playerUid) {
  try {
    if (typeof FF_INFO_API === "undefined" || FF_INFO_API.includes("YOUR_RENDER_APP_NAME")) return;

    const apiRes = await fetch(FF_INFO_API + playerUid);
    const data = await apiRes.json();
    const nick = data?.basicInfo?.nickname || data?.nickname || data?.accountInfo?.nickname || data?.data?.nickname;

    if (nick) {
      document.getElementById("pName").innerText = nick;
      localStorage.setItem("FF_WAR_NAME", nick);

      await fetch(`${FIREBASE_URL}/Users/${playerUid}.json`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          Name: nick,
          AutoNameSynced: true
        })
      });
    }
  } catch (e) {}
}

function openPage(pageUrl, loaderText = "LOADING...") {
  navigateTo(pageUrl, loaderText);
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

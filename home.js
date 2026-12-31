const uid = localStorage.getItem("FF_WAR_UID");

if (!uid) {
  window.location.href = "index.html";
}

window.onload = async function() {
  try {
    const res = await fetch(`${FIREBASE_URL}/Users/${uid}.json`);
    const user = await res.json();

    if (!user) {
      localStorage.removeItem("FF_WAR_UID");
      window.location.href = "index.html";
      return;
    }

    const totalBal = Number(user.Deposited || user.Wallet || 0) + Number(user.Winning || 0);
    document.getElementById("pName").innerText = user.Name || "PLAYER";
    document.getElementById("pStats").innerText = `LVL ${user.Level || 1} • ₹${totalBal}`;

    if (user.Inbox) {
      const messages = Object.values(user.Inbox);
      const hasUnread = messages.some(msg => msg.read === false);
      if (hasUnread) {
        document.getElementById("mailDot").style.display = "block";
      }
    }
  } catch (err) {
    document.getElementById("pName").innerText = "OFFLINE";
  }
};

function openPage(pageUrl) {
  window.location.href = pageUrl;
}

function openLiveStream() {
  if (typeof LIVE_STREAM_URL !== "undefined" && LIVE_STREAM_URL.startsWith("http")) {
    window.open(LIVE_STREAM_URL, "_blank");
  } else {
    alert("Live Stream match start hone par shuru hogi!");
  }
}

function openSettingsModal() {
  document.getElementById("settingsModal").style.display = "flex";
}

function closeSettingsModal() {
  document.getElementById("settingsModal").style.display = "none";
}

function toggleFullScreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {
      alert("Full Screen mode available nahi hai.");
    });
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }
  closeSettingsModal();
}

function logoutUser() {
  if (confirm("Kya aap account logout karna chahte hain?")) {
    localStorage.removeItem("FF_WAR_UID");
    window.location.href = "index.html";
  }
}

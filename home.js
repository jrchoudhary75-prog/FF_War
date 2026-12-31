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

    document.getElementById("pName").innerText = user.Name || "PLAYER";
    document.getElementById("pStats").innerText = `LVL ${user.Level || 1} • ₹${user.Wallet || 0}`;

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

function openPage(pageUrl, btnElement) {
  if (btnElement) {
    btnElement.classList.add("clicked");
  }
  setTimeout(() => {
    window.location.href = pageUrl;
  }, 180);
}

function openLiveStream(btnElement) {
  if (btnElement) btnElement.classList.add("clicked");
  setTimeout(() => {
    if (btnElement) btnElement.classList.remove("clicked");
    alert("Live Stream match start hone par shuru hogi!");
  }, 180);
}

function logoutUser(btnElement) {
  if (btnElement) btnElement.classList.add("clicked");
  setTimeout(() => {
    if (btnElement) btnElement.classList.remove("clicked");
    if (confirm("Kya aap account logout karna chahte hain?")) {
      localStorage.removeItem("FF_WAR_UID");
      window.location.href = "index.html";
    }
  }, 180);
}

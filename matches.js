const uid = localStorage.getItem("FF_WAR_UID");
if (!uid) window.location.href = "index.html";

let currentTab = "free";
let userData = {};
let allMatches = {};
let pendingFreeMatchId = null;

window.onload = async function() {
  const params = new URLSearchParams(window.location.search);
  const typeParam = params.get("type");
  if (typeParam === "paid") {
    currentTab = "paid";
  }

  updateTabUI();
  await loadUserAndMatches();
};

function switchTab(tab) {
  currentTab = tab;
  updateTabUI();
  renderMatches();
}

function updateTabUI() {
  const tFree = document.getElementById("tabFree");
  const tPaid = document.getElementById("tabPaid");
  tFree.className = currentTab === "free" ? "tab-btn active-free" : "tab-btn";
  tPaid.className = currentTab === "paid" ? "tab-btn active-paid" : "tab-btn";
}

async function loadUserAndMatches() {
  try {
    const uRes = await fetch(`${FIREBASE_URL}/Users/${uid}.json`);
    userData = await uRes.json();
    document.getElementById("topWallet").innerText = `₹${userData.Wallet || 0}`;

    // Firebase se live Matches load karein
    const mRes = await fetch(`${FIREBASE_URL}/Matches.json`);
    allMatches = await mRes.json();

    // Agar Firebase mein abhi koi match nahi hai toh empty structure bana dein
    if (!allMatches) {
      allMatches = {
        match_free_1: {
          title: "BERMUDA SOLO FREE #1",
          type: "free",
          status: "upcoming",
          entry: 0,
          prize: "₹50 / Redeem Code",
          map: "Bermuda • Solo",
          time: "Today, 8:00 PM",
          maxPlayers: 48,
          roomId: "",
          roomPass: "",
          players: {}
        },
        match_paid_1: {
          title: "CLASH SQUAD PRO #1",
          type: "paid",
          status: "upcoming",
          entry: 20,
          prize: "₹150 Winner",
          map: "Bermuda • Squad",
          time: "Today, 9:00 PM",
          maxPlayers: 48,
          roomId: "",
          roomPass: "",
          players: {}
        }
      };
      await fetch(`${FIREBASE_URL}/Matches.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(allMatches)
      });
    }

    renderMatches();
  } catch (err) {
    document.getElementById("matchList").innerHTML = `<div class="loader">Error loading matches!</div>`;
  }
}

function renderMatches() {
  const container = document.getElementById("matchList");
  container.innerHTML = "";

  const keys = Object.keys(allMatches || {});
  const filtered = keys.filter(k => allMatches[k].type === currentTab);

  if (filtered.length === 0) {
    container.innerHTML = `<div class="loader">Abhi koi ${currentTab.toUpperCase()} match available nahi hai.</div>`;
    return;
  }

  filtered.forEach(matchId => {
    const m = allMatches[matchId];
    const playersObj = m.players || {};
    const joinedCount = Object.keys(playersObj).length;
    const isJoined = playersObj[uid] ? true : false;

    let btnHtml = "";
    if (isJoined) {
      btnHtml = `<button class="btn-join joined" onclick="showRoomDetails('${matchId}')">ROOM ID / PASS</button>`;
    } else if (m.type === "free") {
      btnHtml = `<button class="btn-join free" onclick="startFreeAd('${matchId}')">▶ WATCH AD & JOIN</button>`;
    } else {
      btnHtml = `<button class="btn-join paid" onclick="joinPaidMatch('${matchId}')">JOIN ₹${m.entry}</button>`;
    }

    const card = `
      <div class="match-card">
        <div class="card-header">
          <div class="match-title">${m.title}</div>
          <div class="match-time">${m.time}</div>
        </div>
        <div class="stats-grid">
          <div>
            <div class="stat-label">PRIZE POOL</div>
            <div class="stat-val prize">${m.prize}</div>
          </div>
          <div>
            <div class="stat-label">ENTRY FEE</div>
            <div class="stat-val">${m.entry === 0 ? "FREE (AD)" : "₹" + m.entry}</div>
          </div>
          <div>
            <div class="stat-label">MODE</div>
            <div class="stat-val">${m.map}</div>
          </div>
        </div>
        <div class="card-footer">
          <div class="slots-info">Players: ${joinedCount} / ${m.maxPlayers}</div>
          ${btnHtml}
        </div>
      </div>
    `;
    container.innerHTML += card;
  });
}

function startFreeAd(matchId) {
  pendingFreeMatchId = matchId;
  const modal = document.getElementById("adModal");
  const timerEl = document.getElementById("adTimer");
  const btn = document.getElementById("claimAdBtn");

  modal.style.display = "flex";
  btn.disabled = true;
  btn.innerText = "PLEASE WAIT...";

  let sec = 5;
  timerEl.innerText = sec + "s";

  const interval = setInterval(() => {
    sec--;
    timerEl.innerText = sec + "s";
    if (sec <= 0) {
      clearInterval(interval);
      timerEl.innerText = "AD COMPLETE!";
      btn.disabled = false;
      btn.innerText = "CONFIRM FREE ENTRY";
    }
  }, 1000);
}

async function completeFreeJoin() {
  if (!pendingFreeMatchId) return;
  const btn = document.getElementById("claimAdBtn");
  btn.disabled = true;
  btn.innerText = "JOINING...";

  await registerPlayerInMatch(pendingFreeMatchId);
  document.getElementById("adModal").style.display = "none";
  pendingFreeMatchId = null;
}

async function joinPaidMatch(matchId) {
  const m = allMatches[matchId];
  const currentBalance = Number(userData.Wallet || 0);
  const fee = Number(m.entry || 0);

  if (currentBalance < fee) {
    if (confirm(`Aapke wallet mein ₹${currentBalance} hain, aur entry fee ₹${fee} hai. Kya aap UPI se paise add karna chahte hain?`)) {
      window.location.href = "wallet_mail.html?tab=wallet";
    }
    return;
  }

  if (!confirm(`Kya aap ₹${fee} dekar "${m.title}" join karna chahte hain?`)) return;

  const newBalance = currentBalance - fee;
  await fetch(`${FIREBASE_URL}/Users/${uid}/Wallet.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(newBalance)
  });

  await registerPlayerInMatch(matchId);
}

async function registerPlayerInMatch(matchId) {
  const playerInfo = {
    name: userData.Name,
    uid: uid,
    joinedAt: new Date().toLocaleTimeString()
  };

  await fetch(`${FIREBASE_URL}/Matches/${matchId}/players/${uid}.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(playerInfo)
  });

  await loadUserAndMatches();
}

function showRoomDetails(matchId) {
  const m = allMatches[matchId];
  const rId = (m.roomId && m.roomId.trim() !== "") ? m.roomId : "15 min pehle milega";
  const rPass = (m.roomPass && m.roomPass.trim() !== "") ? m.roomPass : "15 min pehle milega";

  document.getElementById("dispRoomId").innerText = rId;
  document.getElementById("dispRoomPass").innerText = rPass;
  document.getElementById("roomModal").style.display = "flex";
}

function closeRoomModal() {
  document.getElementById("roomModal").style.display = "none";
}

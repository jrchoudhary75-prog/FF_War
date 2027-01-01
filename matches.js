const uid = localStorage.getItem("FF_WAR_UID");
if (!uid) window.location.href = "index.html";

let currentTab = "free";
let currentFilter = null;
let userData = {};
let allMatches = {};

function getTodayDateStr() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTomorrowDateStr() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

window.onload = async function() {
  showLoader("LOADING MATCHES...");
  const params = new URLSearchParams(window.location.search);
  const typeParam = params.get("type");
  const filterParam = params.get("filter");

  if (filterParam) {
    currentFilter = filterParam;
    document.querySelector(".page-title").innerText = `MY ${filterParam.toUpperCase()} MATCHES`;
    document.querySelector(".tab-bar").style.display = "none";
  } else {
    if (typeParam === "paid") currentTab = "paid";
    if (typeParam === "all") currentTab = "all";
    updateTabUI();
  }

  await loadUserAndMatches();
  hideLoader();
};

function switchTab(tab) {
  currentTab = tab;
  updateTabUI();
  renderMatches();
}

function updateTabUI() {
  const tFree = document.getElementById("tabFree");
  const tPaid = document.getElementById("tabPaid");
  if (currentTab === "all") {
    tFree.className = "tab-btn active-free";
    tPaid.className = "tab-btn active-paid";
  } else {
    tFree.className = currentTab === "free" ? "tab-btn active-free" : "tab-btn";
    tPaid.className = currentTab === "paid" ? "tab-btn active-paid" : "tab-btn";
  }
}

async function loadUserAndMatches() {
  try {
    const uRes = await fetch(`${FIREBASE_URL}/Users/${uid}.json`);
    userData = await uRes.json();
    const totalBal = Number(userData.Deposited !== undefined ? userData.Deposited : (userData.Wallet || 0)) + Number(userData.Winning || 0);
    document.getElementById("topWallet").innerText = `₹${totalBal}`;

    const mRes = await fetch(`${FIREBASE_URL}/Matches.json`);
    allMatches = await mRes.json();

    if (!allMatches) {
      allMatches = {
        match_free_1: {
          title: "BERMUDA SOLO FREE #1",
          type: "free",
          status: "active",
          date: getTodayDateStr(),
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
          status: "active",
          date: getTomorrowDateStr(),
          entry: 20,
          prize: "₹150 Winner",
          map: "Bermuda • Squad",
          time: "Tomorrow, 9:00 PM",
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

  const todayStr = getTodayDateStr();
  const keys = Object.keys(allMatches || {});

  const filtered = keys.filter(k => {
    const m = allMatches[k];
    const playersObj = m.players || {};
    const isJoined = playersObj[uid] ? true : false;
    const isCompleted = m.status === "completed";
    const matchDate = m.date || todayStr;

    if (currentFilter === "upcoming") return isJoined && !isCompleted && matchDate > todayStr;
    if (currentFilter === "ongoing") return isJoined && !isCompleted && matchDate === todayStr;
    if (currentFilter === "completed") return isJoined && isCompleted;

    if (isCompleted) return false;
    if (currentTab === "all") return true;
    return m.type === currentTab;
  });

  if (filtered.length === 0) {
    let emptyMsg = `Abhi koi ${currentTab.toUpperCase()} match available nahi hai.`;
    if (currentFilter === "upcoming") emptyMsg = "Aapne agle din ke kisi match mein abhi join nahi kiya hai.";
    if (currentFilter === "ongoing") emptyMsg = "Aaj ke kisi match mein aapki entry nahi hai.";
    if (currentFilter === "completed") emptyMsg = "Aapka koi bhi joined match abhi complete nahi hua hai.";

    container.innerHTML = `<div class="loader">${emptyMsg}</div>`;
    return;
  }

  filtered.forEach(matchId => {
    const m = allMatches[matchId];
    const playersObj = m.players || {};
    const joinedCount = Object.keys(playersObj).length;
    const isJoined = playersObj[uid] ? true : false;
    const isCompleted = m.status === "completed";

    let btnHtml = "";
    if (isCompleted) {
      btnHtml = `<button class="btn-join" style="background:#444; color:#ccc;" disabled>COMPLETED</button>`;
    } else if (isJoined) {
      btnHtml = `<button class="btn-join joined" onclick="showRoomDetails('${matchId}')">ROOM ID / PASS</button>`;
    } else if (m.type === "free") {
      btnHtml = `<button class="btn-join free" onclick="startFreeAd('${matchId}')">▶ WATCH 5 ADS & JOIN</button>`;
    } else {
      btnHtml = `<button class="btn-join paid" onclick="joinPaidMatch('${matchId}')">JOIN ₹${m.entry}</button>`;
    }

    const card = `
      <div class="match-card">
        <div class="card-header">
          <div class="match-title">${m.title}</div>
          <div style="display:flex; gap:6px; align-items:center;">
            <button onclick="showMatchRules('${matchId}')" style="background:rgba(255,255,255,0.12); border:1px solid #ffd700; color:#ffd700; font-size:10.5px; font-weight:800; padding:4px 8px; border-radius:6px; cursor:pointer;">ℹ️ RULES</button>
            <div class="match-time">${m.time}</div>
          </div>
        </div>
        <div class="stats-grid">
          <div>
            <div class="stat-label">PRIZE POOL</div>
            <div class="stat-val prize">${m.prize}</div>
          </div>
          <div>
            <div class="stat-label">ENTRY FEE</div>
            <div class="stat-val">${m.entry === 0 ? "FREE (5 ADS)" : "₹" + m.entry}</div>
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

// Match Rules Popup (Bina Screenshot Mange)
async function showMatchRules(matchId) {
  const m = allMatches[matchId];
  const customRules = m.rules || 
    "1. Hacking, Config, ya Panel use karna sakht mana hai.\n" +
    "2. Solo match mein Team-up karne par ID ban hogi.\n" +
    "3. Room ID & Password match se 15 min pehle milega.\n" +
    "4. Result seedha Admin Spectator & Live Stream se verify hoga (koi screenshot bhejne ki zaroorat nahi).";
  await showAppAlert(customRules, `📜 ${m.title} RULES`);
}

async function startFreeAd(matchId) {
  const completed = await watchMultipleAds(5, "FREE MATCH ENTRY (5 ADS)");
  if (completed) {
    showLoader("CONFIRMING FREE ENTRY...");
    await registerPlayerInMatch(matchId);
    hideLoader();
    await showAppAlert("5 Ads poori ho gayi hain aur aapki Free Entry confirm ho gayi hai!", "JOINED SUCCESSFULLY");
  }
}

async function joinPaidMatch(matchId) {
  const m = allMatches[matchId];
  const currentDep = Number(userData.Deposited !== undefined ? userData.Deposited : (userData.Wallet || 0));
  const fee = Number(m.entry || 0);

  if (currentDep < fee) {
    const goWallet = await showAppConfirm(
      `Aapke Deposited Wallet mein ₹${currentDep} hain, aur entry fee ₹${fee} hai. Kya aap paise add karna chahte hain?`,
      "INSUFFICIENT BALANCE"
    );
    if (goWallet) {
      navigateTo("profile.html", "OPENING WALLET...");
    }
    return;
  }

  const ok = await showAppConfirm(`Kya aap ₹${fee} dekar "${m.title}" join karna chahte hain?`, "CONFIRM ENTRY");
  if (!ok) return;

  showLoader("JOINING MATCH...");

  const newDep = currentDep - fee;
  await fetch(`${FIREBASE_URL}/Users/${uid}.json`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ Deposited: newDep, Wallet: newDep })
  });

  const totalBal = newDep + Number(userData.Winning || 0);
  localStorage.setItem("FF_WAR_STATS", `LVL ${userData.Level || 1} • ₹${totalBal}`);

  await registerPlayerInMatch(matchId);
  hideLoader();
  await showAppAlert(`₹${fee} entry fee kat gayi hai aur aap match mein join ho gaye hain!`, "MATCH JOINED");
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

let fetchTimeout = null;
let fetchedFromApi = false;

window.onload = function() {
  setTimeout(() => {
    const savedUid = localStorage.getItem("FF_WAR_UID");
    if (savedUid) {
      window.location.href = "home.html";
    } else {
      const splash = document.getElementById("splashScreen");
      splash.style.opacity = "0";
      setTimeout(() => splash.style.display = "none", 500);
    }
  }, 3000);
};

function onUidTyping() {
  const uidVal = document.getElementById("pUid").value.trim();
  const nameInput = document.getElementById("pName");
  const msg = document.getElementById("statusMsg");

  fetchedFromApi = false;
  clearTimeout(fetchTimeout);

  if (uidVal.length >= 8 && uidVal.length <= 12) {
    nameInput.placeholder = "Fetching FF Name...";
    fetchTimeout = setTimeout(() => {
      fetchFreeFireNickname(uidVal);
    }, 600);
  } else {
    nameInput.placeholder = "FF Nickname (Auto-Fetches)";
    msg.innerText = "";
  }
}

async function fetchFreeFireNickname(ffUid) {
  const nameInput = document.getElementById("pName");
  const msg = document.getElementById("statusMsg");

  try {
    // 1. Pehle Firebase check karein ki kya yeh purana player hai
    const fbRes = await fetch(`${FIREBASE_URL}/Users/${ffUid}.json`);
    const fbUser = await fbRes.json();
    if (fbUser && fbUser.Name) {
      nameInput.value = fbUser.Name;
      fetchedFromApi = true;
      msg.style.color = "#00ff88";
      msg.innerText = "✅ Account found! Apna 6-digit PIN dalein.";
      return;
    }

    // 2. Naya player hai toh apni Render SyncInfo API se nickname layein
    if (typeof FF_INFO_API !== "undefined" && !FF_INFO_API.includes("YOUR_RENDER_APP_NAME")) {
      const apiRes = await fetch(FF_INFO_API + ffUid);
      const data = await apiRes.json();

      // SyncInfo response ke alag-alag possible structures check karein
      const nick = data?.basicInfo?.nickname || data?.nickname || data?.accountInfo?.nickname || data?.data?.nickname;
      if (nick) {
        nameInput.value = nick;
        fetchedFromApi = true;
        msg.style.color = "#00ff88";
        msg.innerText = `✅ FF Nickname Found: ${nick}`;
        return;
      }
    }

    nameInput.placeholder = "Enter Your Name (Auto-syncs later)";
    msg.innerText = "";
  } catch (e) {
    // API slow ho toh user bina ruke khud naam type kar sakta hai
    nameInput.placeholder = "Enter Your Name (Auto-syncs later)";
    msg.innerText = "";
  }
}

async function handleAuth() {
  const name = document.getElementById("pName").value.trim();
  const uid = document.getElementById("pUid").value.trim();
  const pin = document.getElementById("pPin").value.trim();
  const msg = document.getElementById("statusMsg");
  const btn = document.getElementById("loginBtn");

  if (!name || !uid || !pin) {
    msg.style.color = "#ff4d6d";
    msg.innerText = "Please saari details bharein!";
    return;
  }

  if (!/^\d{6}$/.test(pin)) {
    msg.style.color = "#ff4d6d";
    msg.innerText = "Exact 6-digit ka numeric PIN dalein!";
    return;
  }

  btn.disabled = true;
  btn.innerText = "CONNECTING...";
  msg.style.color = "#ffd700";
  msg.innerText = "Checking account...";

  try {
    const response = await fetch(`${FIREBASE_URL}/Users/${uid}.json`);
    const userData = await response.json();

    if (userData === null) {
      const newUser = {
        Name: name,
        UID: uid,
        Password: pin,
        AutoNameSynced: fetchedFromApi,
        ManualName: false,
        Deposited: 0,
        Winning: 0,
        Wallet: 0,
        Level: 1,
        Inbox: {
          welcome: {
            title: "Welcome to FF War!",
            text: "Yahan aapko jeete hue Redeem Codes aur tournament updates milenge.",
            read: false,
            time: new Date().toLocaleDateString()
          }
        }
      };

      await fetch(`${FIREBASE_URL}/Users/${uid}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUser)
      });

      localStorage.setItem("FF_WAR_UID", uid);
      localStorage.setItem("FF_WAR_NAME", name);
      localStorage.setItem("FF_WAR_STATS", "LVL 1 • ₹0");

      msg.style.color = "#00ff88";
      msg.innerText = "Account Created! Opening Lobby...";
      setTimeout(() => window.location.href = "home.html", 600);

    } else {
      if (String(userData.Password) === String(pin)) {
        const totalBal = Number(userData.Deposited !== undefined ? userData.Deposited : (userData.Wallet || 0)) + Number(userData.Winning || 0);
        
        localStorage.setItem("FF_WAR_UID", uid);
        localStorage.setItem("FF_WAR_NAME", userData.Name || name);
        localStorage.setItem("FF_WAR_STATS", `LVL ${userData.Level || 1} • ₹${totalBal}`);

        msg.style.color = "#00ff88";
        msg.innerText = "Login Successful! Opening Lobby...";
        setTimeout(() => window.location.href = "home.html", 600);
      } else {
        msg.style.color = "#ff4d6d";
        msg.innerText = "Galat PIN! Exact 6-digit password dalein.";
        btn.disabled = false;
        btn.innerText = "CONTINUE TO LOBBY";
      }
    }
  } catch (error) {
    msg.style.color = "#ff4d6d";
    msg.innerText = "Connection Error! Firebase URL check karein.";
    btn.disabled = false;
    btn.innerText = "CONTINUE TO LOBBY";
  }
}

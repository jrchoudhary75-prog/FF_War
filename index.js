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

  if (pin.length < 4) {
    msg.style.color = "#ff4d6d";
    msg.innerText = "Kam se kam 4-digit ka PIN dalein!";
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
      msg.style.color = "#00ff88";
      msg.innerText = "Account Created! Opening Lobby...";
      setTimeout(() => window.location.href = "home.html", 800);

    } else {
      if (String(userData.Password) === String(pin)) {
        localStorage.setItem("FF_WAR_UID", uid);
        msg.style.color = "#00ff88";
        msg.innerText = "Login Successful! Opening Lobby...";
        setTimeout(() => window.location.href = "home.html", 800);
      } else {
        msg.style.color = "#ff4d6d";
        msg.innerText = "Galat PIN! Sahi password dalein.";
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

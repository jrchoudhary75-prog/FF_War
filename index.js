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

// Har naye user ke liye alag 6-character Referral Code (e.g. FFW49X) banata hai
function generateUniqueRefCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let randomPart = "";
  for (let i = 0; i < 3; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return "FFW" + randomPart;
}

async function handleAuth() {
  const name = document.getElementById("pName").value.trim();
  const uid = document.getElementById("pUid").value.trim();
  const pin = document.getElementById("pPin").value.trim();
  const enteredRefCode = document.getElementById("pRef").value.trim().toUpperCase();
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
      let startingBonus = 0;
      let validReferrerUid = "";
      const bonusAmt = typeof REFERRAL_BONUS !== "undefined" ? Number(REFERRAL_BONUS) : 5;

      // 1. Check karein ki user ne jo Referral Code dala hai woh valid hai ya nahi
      if (enteredRefCode) {
        const refLookupRes = await fetch(`${FIREBASE_URL}/ReferralCodes/${enteredRefCode}.json`);
        const referrerUid = await refLookupRes.json();

        if (referrerUid && String(referrerUid) !== String(uid)) {
          const refUserRes = await fetch(`${FIREBASE_URL}/Users/${referrerUid}.json`);
          const refUser = await refUserRes.json();

          if (refUser) {
            validReferrerUid = String(referrerUid);
            startingBonus = bonusAmt;

            // Referrer (dost) ke wallet mein bonus aur referral count badhayein
            const refOldDep = Number(refUser.Deposited !== undefined ? refUser.Deposited : (refUser.Wallet || 0));
            const refNewDep = refOldDep + bonusAmt;
            const refCount = Number(refUser.ReferralCount || 0) + 1;

            await fetch(`${FIREBASE_URL}/Users/${referrerUid}.json`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                Deposited: refNewDep,
                Wallet: refNewDep,
                ReferralCount: refCount
              })
            });
          }
        }
      }

      // 2. Naye player ka apna alag Referral Code generate karein
      const myNewRefCode = generateUniqueRefCode();

      const newUser = {
        Name: name,
        UID: uid,
        Password: pin,
        ReferralCode: myNewRefCode,
        ReferredBy: validReferrerUid,
        ReferralCount: 0,
        Deposited: startingBonus,
        Winning: 0,
        Wallet: startingBonus,
        Level: 1,
        Inbox: {
          welcome: {
            title: "Welcome to FF War!",
            text: startingBonus > 0
              ? `Referral Bonus ₹${startingBonus} aapke wallet mein add ho gaya hai! Aapka Referral Code: ${myNewRefCode}`
              : `FF War mein swagat hai! Aapka apna Referral Code hai: ${myNewRefCode}`,
            read: false,
            time: new Date().toLocaleDateString()
          }
        }
      };

      // User data aur ReferralCode mapping dono save karein
      await fetch(`${FIREBASE_URL}/Users/${uid}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUser)
      });

      await fetch(`${FIREBASE_URL}/ReferralCodes/${myNewRefCode}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(String(uid))
      });

      localStorage.setItem("FF_WAR_UID", uid);
      localStorage.setItem("FF_WAR_NAME", name);
      localStorage.setItem("FF_WAR_STATS", `LVL 1 • ₹${startingBonus}`);

      msg.style.color = "#00ff88";
      msg.innerText = startingBonus > 0 ? `Account Created + ₹${startingBonus} Bonus!` : "Account Created! Opening Lobby...";
      setTimeout(() => window.location.href = "home.html", 700);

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
    msg.innerText = "Connection Error! Internet check karein.";
    btn.disabled = false;
    btn.innerText = "CONTINUE TO LOBBY";
  }
}

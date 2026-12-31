let uid = localStorage.getItem("FF_WAR_UID");
if (!uid) window.location.href = "index.html";

let currentUser = {};

window.onload = async function() {
  await loadProfile();
};

async function loadProfile() {
  try {
    const res = await fetch(`${FIREBASE_URL}/Users/${uid}.json`);
    currentUser = await res.json();

    if (currentUser) {
      document.getElementById("editName").value = currentUser.Name || "";
      document.getElementById("editUid").value = currentUser.UID || uid;

      const dep = currentUser.Deposited !== undefined ? currentUser.Deposited : (currentUser.Wallet || 0);
      const win = currentUser.Winning || 0;

      document.getElementById("depBalance").innerText = `₹${dep}`;
      document.getElementById("winBalance").innerText = `₹${win}`;
    }
  } catch (err) {
    console.error(err);
  }
}

async function updateProfile() {
  const newName = document.getElementById("editName").value.trim();
  const newUid = document.getElementById("editUid").value.trim();
  const msg = document.getElementById("profileMsg");
  const btn = document.getElementById("saveProfileBtn");

  if (!newName || !newUid) {
    msg.style.color = "#ff4d6d";
    msg.innerText = "Name aur UID khali nahi chhod sakte!";
    return;
  }

  btn.disabled = true;
  btn.innerText = "SAVING...";

  try {
    if (newUid !== uid) {
      currentUser.Name = newName;
      currentUser.UID = newUid;
      await fetch(`${FIREBASE_URL}/Users/${newUid}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentUser)
      });
      await fetch(`${FIREBASE_URL}/Users/${uid}.json`, { method: "DELETE" });
      localStorage.setItem("FF_WAR_UID", newUid);
      uid = newUid;
    } else {
      await fetch(`${FIREBASE_URL}/Users/${uid}.json`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ Name: newName, UID: newUid })
      });
    }

    msg.style.color = "#00ff88";
    msg.innerText = "✅ Profile Updated!";
  } catch (e) {
    msg.style.color = "#ff4d6d";
    msg.innerText = "Update failed!";
  }

  btn.disabled = false;
  btn.innerText = "UPDATE PROFILE";
}

// Withdraw Request Seedha Firestore Mein Jayegi
async function submitWithdraw() {
  const amount = Number(document.getElementById("withdrawAmount").value.trim());
  const msg = document.getElementById("withdrawMsg");
  const btn = document.getElementById("withdrawBtn");
  const currentWin = Number(currentUser.Winning || 0);

  if (!amount || amount < 10) {
    msg.style.color = "#ff4d6d";
    msg.innerText = "Minimum ₹10 withdraw kar sakte hain!";
    return;
  }

  if (amount > currentWin) {
    msg.style.color = "#ff4d6d";
    msg.innerText = `Aapke Winning Wallet mein sirf ₹${currentWin} hain!`;
    return;
  }

  btn.disabled = true;
  btn.innerText = "SUBMITTING...";

  try {
    // 1. Winning balance se amount minus karein
    const newWin = currentWin - amount;
    await fetch(`${FIREBASE_URL}/Users/${uid}/Winning.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newWin)
    });

    // 2. Cloud Firestore 'withdraw_requests' mein request save karein (aapke verify karne ke liye)
    await fetch(`${FIRESTORE_URL}/withdraw_requests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          uid: { stringValue: String(uid) },
          name: { stringValue: String(currentUser.Name || "Player") },
          amount: { integerValue: String(amount) },
          payoutMode: { stringValue: String(currentUser.PayoutMode || "REDEEM") },
          upiId: { stringValue: String(currentUser.UpiId || "") },
          qrImage: { stringValue: String(currentUser.SavedQR || "") },
          status: { stringValue: "PENDING" },
          time: { stringValue: new Date().toLocaleString() }
        }
      })
    });

    msg.style.color = "#00ff88";
    msg.innerText = "✅ Request Submitted! Verification ke baad aapke UPI ya Redeem Code par amount bhej diya jayega.";
    document.getElementById("withdrawAmount").value = "";
    await loadProfile();
  } catch (err) {
    msg.style.color = "#ff4d6d";
    msg.innerText = "Error submitting request!";
  }

  btn.disabled = false;
  btn.innerText = "REQUEST WITHDRAW";
}

// Deposit UTR Submit Karein
async function submitDeposit() {
  const utr = document.getElementById("depUtr").value.trim();
  const msg = document.getElementById("depMsg");
  const btn = document.getElementById("depBtn");

  if (utr.length !== 12) {
    msg.style.color = "#ff4d6d";
    msg.innerText = "Exact 12-digit UTR number dalein!";
    return;
  }

  btn.disabled = true;
  btn.innerText = "SUBMITTING...";

  const depId = `dep_${uid}_${Date.now()}`;
  await fetch(`${FIREBASE_URL}/Deposits/${depId}.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      uid: uid,
      name: currentUser.Name || "Player",
      utr: utr,
      status: "PENDING",
      time: new Date().toLocaleString()
    })
  });

  msg.style.color = "#00ff88";
  msg.innerText = "✅ Request Submitted! Verification ke baad Deposited Amount update ho jayega.";
  document.getElementById("depUtr").value = "";
  btn.disabled = false;
  btn.innerText = "SUBMIT UTR";
}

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

    await syncProfileToFirestore(uid, newName);

    msg.style.color = "#00ff88";
    msg.innerText = "✅ Profile Updated!";
  } catch (e) {
    msg.style.color = "#ff4d6d";
    msg.innerText = "Update failed!";
  }

  btn.disabled = false;
  btn.innerText = "UPDATE PROFILE";
}

async function syncProfileToFirestore(userUid, userName) {
  try {
    await fetch(`${FIRESTORE_URL}/users/${userUid}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          name: { stringValue: userName },
          uid: { stringValue: String(userUid) }
        }
      })
    });
  } catch (e) {}
}

async function submitDeposit() {
  const amount = document.getElementById("depAmount").value.trim();
  const utr = document.getElementById("depUtr").value.trim();
  const msg = document.getElementById("depMsg");
  const btn = document.getElementById("depBtn");

  if (!amount || amount <= 0 || utr.length < 10) {
    msg.style.color = "#ff4d6d";
    msg.innerText = "Sahi Amount aur 12-digit UTR number dalein!";
    return;
  }

  btn.disabled = true;
  btn.innerText = "SUBMITTING...";

  const depId = `dep_${uid}_${Date.now()}`;
  const depData = {
    uid: uid,
    name: currentUser.Name || "Player",
    amount: Number(amount),
    utr: utr,
    status: "PENDING",
    time: new Date().toLocaleString()
  };

  await fetch(`${FIREBASE_URL}/Deposits/${depId}.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(depData)
  });

  msg.style.color = "#00ff88";
  msg.innerText = "✅ Request Sent! Verification ke baad Deposited Amount badh jayega.";
  document.getElementById("depAmount").value = "";
  document.getElementById("depUtr").value = "";
  btn.disabled = false;
  btn.innerText = "SUBMIT DEPOSIT REQUEST";
}

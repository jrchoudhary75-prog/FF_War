const uid = localStorage.getItem("FF_WAR_UID");
if (!uid) window.location.href = "index.html";

let userData = {};
let selectedQrBase64 = {}; // Har mail ke QR code ko store karne ke liye

window.onload = async function() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("tab") === "wallet") {
    switchTab("wallet");
  }
  await loadUserData();
};

function switchTab(tab) {
  document.getElementById("tabMail").className = tab === "mail" ? "tab-btn active-mail" : "tab-btn";
  document.getElementById("tabWallet").className = tab === "wallet" ? "tab-btn active-wallet" : "tab-btn";

  document.getElementById("mailSection").style.display = tab === "mail" ? "block" : "none";
  document.getElementById("walletSection").style.display = tab === "wallet" ? "block" : "none";
}

async function loadUserData() {
  try {
    const res = await fetch(`${FIREBASE_URL}/Users/${uid}.json`);
    userData = await res.json();
    document.getElementById("topWallet").innerText = `₹${userData.Wallet || 0}`;

    renderInbox(userData.Inbox || {});
  } catch (err) {
    document.getElementById("mailLoader").innerText = "Error loading inbox!";
  }
}

function renderInbox(inboxObj) {
  const loader = document.getElementById("mailLoader");
  const container = document.getElementById("mailList");
  container.innerHTML = "";

  const keys = Object.keys(inboxObj).reverse(); // Naya message sabse upar
  if (keys.length === 0) {
    loader.innerText = "Aapka In-App Mail khali hai.";
    return;
  }
  loader.style.display = "none";

  keys.forEach(msgId => {
    const m = inboxObj[msgId];

    // Agar message unread hai toh read mark kar dein taaki lobby ka red dot hat jaye
    if (m.read === false) {
      fetch(`${FIREBASE_URL}/Users/${uid}/Inbox/${msgId}/read.json`, {
        method: "PUT",
        body: JSON.stringify(true)
      });
    }

    const isWinnerMail = m.isWinner === true;
    let extraHtml = "";

    // Agar bot ne Redeem Code bheja hai toh highlight box mein dikhayein
    if (m.redeemCode) {
      extraHtml += `<div class="redeem-box">CODE: ${m.redeemCode}</div>`;
    }

    // Agar yeh Winner Prize Claim mail hai
    if (isWinnerMail) {
      if (m.claimed) {
        extraHtml += `<div class="claim-done-badge">✅ Claim Submitted (${m.claimType}) — Bot jald hi prize bhejega!</div>`;
      } else {
        extraHtml += `
          <div class="claim-actions" id="actions_${msgId}">
            <button class="btn-redeem" onclick="claimRedeemCode('${msgId}', '${m.prizeAmount || 50}')">🎁 REDEEM CODE</button>
            <button class="btn-upi" onclick="openQrUpload('${msgId}')">📲 UPI (SCANNER)</button>
          </div>

          <div class="scanner-upload-box" id="qrBox_${msgId}">
            <label>Apna UPI QR Code (Scanner) Upload Karein:</label>
            <input type="file" accept="image/*" onchange="previewQrImage(event, '${msgId}')">
            <img id="preview_${msgId}" class="qr-preview">
            <button class="btn-action" id="submitQrBtn_${msgId}" onclick="submitUpiScanner('${msgId}', '${m.prizeAmount || 50}')">SEND SCANNER TO BOT</button>
          </div>
        `;
      }
    }

    container.innerHTML += `
      <div class="mail-card ${isWinnerMail ? 'winner-card' : ''}">
        <div class="mail-header">
          <div class="mail-title">${m.title}</div>
          <div class="mail-time">${m.time || ""}</div>
        </div>
        <div class="mail-text">${m.text}</div>
        ${extraHtml}
      </div>
    `;
  });
}

// 1. WINNER NE "REDEEM CODE" CHUNA
async function claimRedeemCode(msgId, prizeAmount) {
  if (!confirm("Kya aap prize ke badle Google Play Redeem Code chahte hain?")) return;

  const claimId = `claim_${uid}_${Date.now()}`;
  const claimData = {
    uid: uid,
    name: userData.Name,
    msgId: msgId,
    prizeAmount: prizeAmount,
    type: "REDEEM_CODE",
    status: "PENDING",
    time: new Date().toLocaleString()
  };

  // Python Bot ke liye PrizeClaims node mein entry bhejein
  await fetch(`${FIREBASE_URL}/PrizeClaims/${claimId}.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(claimData)
  });

  // Mail ko claimed mark karein
  await fetch(`${FIREBASE_URL}/Users/${uid}/Inbox/${msgId}.json`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ claimed: true, claimType: "Redeem Code" })
  });

  await loadUserData();
}

// 2. WINNER NE "UPI" CHUNA -> QR UPLOAD BOX KHOLEIN
function openQrUpload(msgId) {
  document.getElementById(`qrBox_${msgId}`).style.display = "block";
}

// Image ko compress karke Base64 mein badlein taaki Firebase mein bina kisi external server ke save ho jaye
function previewQrImage(event, msgId) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement("canvas");
      const maxDim = 400; // Chhota aur crisp QR size taaki Python bot turant padh sake
      let w = img.width;
      let h = img.height;
      if (w > h) { if (w > maxDim) { h *= maxDim / w; w = maxDim; } }
      else { if (h > maxDim) { w *= maxDim / h; h = maxDim; } }

      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);

      const compressedBase64 = canvas.toDataURL("image/jpeg", 0.75);
      selectedQrBase64[msgId] = compressedBase64;

      const previewEl = document.getElementById(`preview_${msgId}`);
      previewEl.src = compressedBase64;
      previewEl.style.display = "block";
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

// 3. UPI SCANNER SUBMIT KAREIN
async function submitUpiScanner(msgId, prizeAmount) {
  const qrData = selectedQrBase64[msgId];
  if (!qrData) {
    alert("Please pehle apna UPI QR Code (Scanner) select karein!");
    return;
  }

  const btn = document.getElementById(`submitQrBtn_${msgId}`);
  btn.disabled = true;
  btn.innerText = "UPLOADING SCANNER...";

  const claimId = `claim_${uid}_${Date.now()}`;
  const claimData = {
    uid: uid,
    name: userData.Name,
    msgId: msgId,
    prizeAmount: prizeAmount,
    type: "UPI_SCANNER",
    qrImage: qrData, // Seedha Python bot ko QR image milegi
    status: "PENDING",
    time: new Date().toLocaleString()
  };

  await fetch(`${FIREBASE_URL}/PrizeClaims/${claimId}.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(claimData)
  });

  await fetch(`${FIREBASE_URL}/Users/${uid}/Inbox/${msgId}.json`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ claimed: true, claimType: "UPI Scanner" })
  });

  await loadUserData();
}

// 4. DIRECT UPI DEPOSIT REQUEST (WALLET ADD MONEY)
async function submitDeposit() {
  const amount = document.getElementById("depAmount").value.trim();
  const utr = document.getElementById("depUtr").value.trim();
  const statusEl = document.getElementById("depStatus");
  const btn = document.getElementById("depBtn");

  if (!amount || amount <= 0 || utr.length < 10) {
    statusEl.style.color = "#ff4d6d";
    statusEl.innerText = "Sahi Amount aur 12-digit UTR number dalein!";
    return;
  }

  btn.disabled = true;
  btn.innerText = "SUBMITTING...";

  const depId = `dep_${uid}_${Date.now()}`;
  const depData = {
    uid: uid,
    name: userData.Name,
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

  statusEl.style.color = "#00ff88";
  statusEl.innerText = "✅ Request Sent! Verification ke baad wallet update ho jayega.";
  document.getElementById("depAmount").value = "";
  document.getElementById("depUtr").value = "";
  btn.disabled = false;
  btn.innerText = "SUBMIT DEPOSIT REQUEST";
}

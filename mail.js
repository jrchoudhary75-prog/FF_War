const uid = localStorage.getItem("FF_WAR_UID");
if (!uid) window.location.href = "index.html";

let selectedPrizeMethod = "REDEEM";
let compressedQrData = "";

window.onload = async function() {
  showLoader("LOADING INBOX...");
  await markLobbyMailAsRead();
  await loadUserPayoutPrefs();
  await loadFirestoreMails();
  hideLoader();
};

// Lobby ke Mail icon par dikhne wale Red Dot ko hatane ke liye
async function markLobbyMailAsRead() {
  try {
    const res = await fetch(`${FIREBASE_URL}/Users/${uid}/Inbox.json`);
    const inboxData = await res.json();
    if (inboxData) {
      const updates = {};
      Object.keys(inboxData).forEach(key => {
        if (inboxData[key] && inboxData[key].read === false) {
          updates[`${key}/read`] = true;
        }
      });
      if (Object.keys(updates).length > 0) {
        await fetch(`${FIREBASE_URL}/Users/${uid}/Inbox.json`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates)
        });
      }
    }
  } catch (e) {}
}

function switchMailTab(tab) {
  document.getElementById("tabInbox").className = tab === "inbox" ? "tab-btn active-tab" : "tab-btn";
  document.getElementById("tabClaim").className = tab === "claim" ? "tab-btn active-tab" : "tab-btn";

  document.getElementById("inboxSection").style.display = tab === "inbox" ? "block" : "none";
  document.getElementById("claimSection").style.display = tab === "claim" ? "block" : "none";
}

function selectPrizeType(method) {
  selectedPrizeMethod = method;
  document.getElementById("btnChooseRedeem").className = method === "REDEEM" ? "choice-btn active-choice" : "choice-btn";
  document.getElementById("btnChooseUpi").className = method === "UPI" ? "choice-btn active-choice" : "choice-btn";

  document.getElementById("redeemOptionBox").style.display = method === "REDEEM" ? "block" : "none";
  document.getElementById("upiOptionBox").style.display = method === "UPI" ? "block" : "none";
}

async function loadUserPayoutPrefs() {
  try {
    const res = await fetch(`${FIREBASE_URL}/Users/${uid}.json`);
    const u = await res.json();
    if (u) {
      if (u.PayoutMode) selectPrizeType(u.PayoutMode);
      if (u.UpiId) document.getElementById("userUpiId").value = u.UpiId;
      if (u.SavedQR) {
        compressedQrData = u.SavedQR;
        const prev = document.getElementById("qrPreviewImg");
        prev.src = compressedQrData;
        prev.style.display = "block";
      }
    }
  } catch (e) {}
}

async function loadFirestoreMails() {
  const loader = document.getElementById("mailLoader");
  const listEl = document.getElementById("mailList");

  try {
    const res = await fetch(`${FIRESTORE_URL}/users/${uid}/mails`);
    const data = await res.json();

    if (!data.documents || data.documents.length === 0) {
      await createWelcomeMailInFirestore();
      return loadFirestoreMails();
    }

    loader.style.display = "none";
    listEl.innerHTML = "";

    data.documents.reverse().forEach(doc => {
      const f = doc.fields || {};
      const title = f.title ? f.title.stringValue : "FF War Mail";
      const text = f.text ? f.text.stringValue : "";
      const time = f.time ? f.time.stringValue : "";
      const code = f.redeemCode ? f.redeemCode.stringValue : "";

      let codeHtml = code ? `<div class="redeem-box">REDEEM CODE: ${code}</div>` : "";

      listEl.innerHTML += `
        <div class="mail-card">
          <div class="mail-header">
            <div class="mail-title">${title}</div>
            <div class="mail-time">${time}</div>
          </div>
          <div class="mail-text">${text}</div>
          ${codeHtml}
        </div>
      `;
    });
  } catch (err) {
    loader.innerText = "Mails load karne mein error aaya. Internet connection check karein.";
  }
}

async function createWelcomeMailInFirestore() {
  await fetch(`${FIRESTORE_URL}/users/${uid}/mails`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fields: {
        title: { stringValue: "Welcome to FF War!" },
        text: { stringValue: "Apna prize payout mode (Redeem Code ya UPI) 'Payout Setup' tab mein ek baar save kar lein. Withdraw karne par aapko isi mode se payment milegi." },
        time: { stringValue: new Date().toLocaleDateString() }
      }
    })
  });
}

function previewUserQr(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement("canvas");
      const maxDim = 400;
      let w = img.width, h = img.height;
      if (w > h) { if (w > maxDim) { h *= maxDim / w; w = maxDim; } }
      else { if (h > maxDim) { w *= maxDim / h; h = maxDim; } }

      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);

      compressedQrData = canvas.toDataURL("image/jpeg", 0.75);
      const prev = document.getElementById("qrPreviewImg");
      prev.src = compressedQrData;
      prev.style.display = "block";
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

async function savePayoutSettings() {
  const upiIdVal = document.getElementById("userUpiId").value.trim();

  if (selectedPrizeMethod === "UPI" && !upiIdVal && !compressedQrData) {
    await showAppAlert("Please apni UPI ID dalein ya QR Scanner upload karein!", "MISSING DETAILS");
    return;
  }

  showLoader("SAVING SETTINGS...");

  try {
    const updatePayload = {
      PayoutMode: selectedPrizeMethod,
      UpiId: selectedPrizeMethod === "UPI" ? upiIdVal : "",
      SavedQR: selectedPrizeMethod === "UPI" ? compressedQrData : ""
    };

    await fetch(`${FIREBASE_URL}/Users/${uid}.json`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatePayload)
    });

    await fetch(`${FIRESTORE_URL}/users/${uid}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          uid: { stringValue: String(uid) },
          payoutMode: { stringValue: selectedPrizeMethod },
          upiId: { stringValue: upiIdVal },
          savedQR: { stringValue: selectedPrizeMethod === "UPI" ? compressedQrData : "" }
        }
      })
    });

    hideLoader();
    await showAppAlert("Aapki payout details successfully save ho gayi hain!", "SAVED");
  } catch (err) {
    hideLoader();
    await showAppAlert("Settings save karne mein error aaya!", "ERROR");
  }
}
const uid = localStorage.getItem("FF_WAR_UID");
if (!uid) window.location.href = "index.html";

let selectedPrizeMethod = "REDEEM"; // Default Redeem Code
let compressedQrData = "";

window.onload = async function() {
  await loadFirestoreMails();
};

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
  document.getElementById("claimStatus").innerText = "";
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
    loader.innerText = "Firestore database enable karein (Firebase Console > Firestore > Test Mode).";
  }
}

async function createWelcomeMailInFirestore() {
  await fetch(`${FIRESTORE_URL}/users/${uid}/mails`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fields: {
        title: { stringValue: "Welcome to FF War!" },
        text: { stringValue: "Yahan aapko jeete hue Redeem Codes aur tournament updates milenge. Prize claim karne ke liye 'Claim Prize' tab use karein." },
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

async function submitPrizeClaim() {
  const matchName = document.getElementById("matchNameInput").value.trim();
  const statusEl = document.getElementById("claimStatus");

  if (!matchName) {
    statusEl.style.color = "#ff4d6d";
    statusEl.innerText = "Please jeete hue Match ka naam dalein!";
    return;
  }

  if (selectedPrizeMethod === "UPI" && !compressedQrData) {
    statusEl.style.color = "#ff4d6d";
    statusEl.innerText = "Please apna UPI QR Scanner upload karein!";
    return;
  }

  statusEl.style.color = "#ffd700";
  statusEl.innerText = "Submitting claim...";

  try {
    if (selectedPrizeMethod === "REDEEM") {
      // Realtime DB PrizeClaims mein bhejein taaki Python Bot turant Redeem Code bhej de
      const claimId = `claim_${uid}_${Date.now()}`;
      await fetch(`${FIREBASE_URL}/PrizeClaims/${claimId}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid: uid,
          matchName: matchName,
          type: "REDEEM_CODE",
          status: "PENDING",
          time: new Date().toLocaleString()
        })
      });
      statusEl.style.color = "#00ff88";
      statusEl.innerText = "✅ Redeem Code Claim Submitted! Jald hi Inbox mein code aa jayega.";
    } else {
      // Firestore prize_claims mein UPI Scanner bhejein
      await fetch(`${FIRESTORE_URL}/prize_claims`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fields: {
            uid: { stringValue: String(uid) },
            matchName: { stringValue: matchName },
            qrImage: { stringValue: compressedQrData },
            status: { stringValue: "PENDING" },
            time: { stringValue: new Date().toLocaleString() }
          }
        })
      });
      statusEl.style.color = "#00ff88";
      statusEl.innerText = "✅ UPI Scanner Uploaded! Python Bot jald hi payment karega.";
    }

    document.getElementById("matchNameInput").value = "";
  } catch (err) {
    statusEl.style.color = "#ff4d6d";
    statusEl.innerText = "Error! Database rules check karein.";
  }
}

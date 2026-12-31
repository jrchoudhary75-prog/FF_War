const uid = localStorage.getItem("FF_WAR_UID");
if (!uid) window.location.href = "index.html";

let compressedQrData = "";

window.onload = async function() {
  await loadFirestoreMails();
};

function switchMailTab(tab) {
  document.getElementById("tabInbox").className = tab === "inbox" ? "tab-btn active-tab" : "tab-btn";
  document.getElementById("tabScanner").className = tab === "scanner" ? "tab-btn active-tab" : "tab-btn";

  document.getElementById("inboxSection").style.display = tab === "inbox" ? "block" : "none";
  document.getElementById("scannerSection").style.display = tab === "scanner" ? "block" : "none";
}

// Cloud Firestore se user ke mails load karein
async function loadFirestoreMails() {
  const loader = document.getElementById("mailLoader");
  const listEl = document.getElementById("mailList");

  try {
    const res = await fetch(`${FIRESTORE_URL}/users/${uid}/mails`);
    const data = await res.json();

    if (!data.documents || data.documents.length === 0) {
      // Agar Firestore khali hai toh ek Welcome Mail auto-create karein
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
        text: { stringValue: "Yahan aapko jeete hue Redeem Codes aur tournament updates milenge. UPI prize ke liye 'Upload Scanner' tab use karein." },
        time: { stringValue: new Date().toLocaleDateString() }
      }
    })
  });
}

// User ka QR Scanner compress karke preview dikhayein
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

// Scanner ko Firestore 'prize_claims' collection mein upload karein
async function submitScannerToFirestore() {
  const matchName = document.getElementById("matchNameInput").value.trim();
  const statusEl = document.getElementById("scannerStatus");
  const btn = document.getElementById("uploadQrBtn");

  if (!matchName || !compressedQrData) {
    statusEl.style.color = "#ff4d6d";
    statusEl.innerText = "Please Match ka naam aur apna UPI QR Scanner select karein!";
    return;
  }

  btn.disabled = true;
  btn.innerText = "UPLOADING TO FIRESTORE...";

  try {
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
    statusEl.innerText = "✅ Scanner Uploaded! Python Bot jald hi aapke UPI par prize bhejega.";
    document.getElementById("matchNameInput").value = "";
  } catch (err) {
    statusEl.style.color = "#ff4d6d";
    statusEl.innerText = "Upload failed! Firestore rules check karein.";
  }

  btn.disabled = false;
  btn.innerText = "UPLOAD SCANNER TO CLAIM";
}

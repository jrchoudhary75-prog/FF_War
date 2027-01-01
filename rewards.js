const uid = localStorage.getItem("FF_WAR_UID");
if (!uid) window.location.href = "index.html";

window.onload = async function() {
  showLoader("LOADING REWARDS...");
  await loadClaimedRewards();
  hideLoader();
};

async function loadClaimedRewards() {
  const listEl = document.getElementById("rewardsList");
  let totalAmount = 0;
  let count = 0;
  let cardsHtml = "";

  try {
    // 1. Firestore 'withdraw_requests' se Approved/Paid rewards fetch karein
    const wdRes = await fetch(`${FIRESTORE_URL}/withdraw_requests`);
    const wdData = await wdRes.json();

    if (wdData && wdData.documents) {
      wdData.documents.reverse().forEach(doc => {
        const f = doc.fields || {};
        const docUid = f.uid ? f.uid.stringValue : "";
        const status = f.status ? f.status.stringValue : "PENDING";

        // Sirf wahi rewards dikhayein jo user ne claim kiye hain aur approve/paid ho chuke hain
        if (docUid === String(uid) && (status === "APPROVED" || status === "PAID" || status === "SENT")) {
          const amt = Number(f.amount ? f.amount.integerValue : 0);
          const mode = f.payoutMode ? f.payoutMode.stringValue : "UPI / REDEEM";
          const time = f.time ? f.time.stringValue : "";
          const code = f.redeemCode ? f.redeemCode.stringValue : "";

          totalAmount += amt;
          count++;

          let codeHtml = code ? `<div class="rw-code-box">REDEEM CODE: ${code}</div>` : "";

          cardsHtml += `
            <div class="reward-card">
              <div class="rw-top">
                <div class="rw-title">🏆 Prize Claimed (${mode})</div>
                <div class="rw-amount">+ ₹${amt}</div>
              </div>
              <div class="rw-meta">
                <span>${time}</span>
                <span style="color:#00ff88; font-weight:700;">✅ ${status}</span>
              </div>
              ${codeHtml}
            </div>
          `;
        }
      });
    }

    // 2. Realtime DB 'PrizeClaims' se bhi agar koi SENT reward hai toh fetch karein
    const pcRes = await fetch(`${FIREBASE_URL}/PrizeClaims.json`);
    const pcData = await pcRes.json();
    if (pcData) {
      Object.values(pcData).reverse().forEach(item => {
        if (String(item.uid) === String(uid) && (item.status === "SENT" || item.status === "APPROVED")) {
          const amt = Number(item.prizeAmount || 0);
          totalAmount += amt;
          count++;
          const codeHtml = item.code ? `<div class="rw-code-box">REDEEM CODE: ${item.code}</div>` : "";

          cardsHtml += `
            <div class="reward-card">
              <div class="rw-top">
                <div class="rw-title">🎁 Tournament Reward (${item.type || "REDEEM"})</div>
                <div class="rw-amount">${amt > 0 ? "+ ₹" + amt : "CLAIMED"}</div>
              </div>
              <div class="rw-meta">
                <span>${item.time || ""}</span>
                <span style="color:#00ff88; font-weight:700;">✅ CLAIMED</span>
              </div>
              ${codeHtml}
            </div>
          `;
        }
      });
    }

    document.getElementById("totalClaimedAmt").innerText = `₹${totalAmount}`;
    document.getElementById("totalClaimedCount").innerText = `${count} Rewards Claimed`;

    if (cardsHtml === "") {
      listEl.innerHTML = `<div class="loader">Abhi tak aapne koi reward claim nahi kiya hai. Match jeetein aur Profile se prize withdraw karein!</div>`;
    } else {
      listEl.innerHTML = cardsHtml;
    }
  } catch (err) {
    listEl.innerHTML = `<div class="loader">Rewards load karne mein error aaya!</div>`;
  }
}

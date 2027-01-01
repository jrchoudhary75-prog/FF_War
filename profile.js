let uid = localStorage.getItem("FF_WAR_UID");
if (!uid) window.location.href = "index.html";

let currentUser = {};
let myReferralCode = localStorage.getItem("FF_WAR_REF_CODE") || "";

function generateUniqueRefCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let randomPart = "";
  for (let i = 0; i < 3; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return "FFW" + randomPart;
}

// Page khulte hi turant Cache se Referral Code aur Name dikhayein (0 second load)
document.addEventListener("DOMContentLoaded", () => {
  const cachedName = localStorage.getItem("FF_WAR_NAME");
  if (cachedName) document.getElementById("editName").value = cachedName;
  document.getElementById("editUid").value = uid;

  if (myReferralCode) {
    document.getElementById("myRefCode").innerText = myReferralCode;
  }
});

window.onload = async function() {
  showLoader("LOADING PROFILE...");
  await loadProfile();
  hideLoader();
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

      // Agar ReferralCode nahi bana hai toh turant banakar Cache aur Firebase mein save karein
      if (!currentUser.ReferralCode) {
        myReferralCode = generateUniqueRefCode();
        currentUser.ReferralCode = myReferralCode;
        localStorage.setItem("FF_WAR_REF_CODE", myReferralCode);
        document.getElementById("myRefCode").innerText = myReferralCode;

        await fetch(`${FIREBASE_URL}/Users/${uid}/ReferralCode.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(myReferralCode)
        });
        await fetch(`${FIREBASE_URL}/ReferralCodes/${myReferralCode}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(String(uid))
        });
      } else {
        myReferralCode = currentUser.ReferralCode;
        localStorage.setItem("FF_WAR_REF_CODE", myReferralCode);
        document.getElementById("myRefCode").innerText = myReferralCode;
      }

      const refCount = Number(currentUser.ReferralCount || 0);
      const bonusRate = typeof REFERRAL_BONUS !== "undefined" ? Number(REFERRAL_BONUS) : 5;
      document.getElementById("refStatsText").innerText = `Total Referrals: ${refCount} (Earned: ₹${refCount * bonusRate})`;
    }
  } catch (err) {
    if (!myReferralCode) {
      document.getElementById("myRefCode").innerText = "OFFLINE";
    }
  }
}

async function copyReferralCode() {
  if (!myReferralCode) return;
  try {
    await navigator.clipboard.writeText(myReferralCode);
    await showAppAlert(`Aapka Referral Code (${myReferralCode}) copy ho gaya hai! Apne doston ko bhejein.`, "COPIED!");
  } catch (e) {
    await showAppAlert(`Aapka Referral Code hai: ${myReferralCode}`, "REFERRAL CODE");
  }
}

async function updateProfile() {
  const newName = document.getElementById("editName").value.trim();
  const newUid = document.getElementById("editUid").value.trim();

  if (!newName || !newUid) {
    await showAppAlert("Name aur UID khali nahi chhod sakte!", "MISSING DETAILS");
    return;
  }

  showLoader("UPDATING PROFILE...");

  try {
    if (newUid !== uid) {
      currentUser.Name = newName;
      currentUser.UID = newUid;

      await fetch(`${FIREBASE_URL}/Users/${newUid}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentUser)
      });

      if (myReferralCode) {
        await fetch(`${FIREBASE_URL}/ReferralCodes/${myReferralCode}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(String(newUid))
        });
      }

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

    localStorage.setItem("FF_WAR_NAME", newName);

    hideLoader();
    await showAppAlert("Aapki profile successfully update ho gayi hai!", "PROFILE UPDATED");
  } catch (e) {
    hideLoader();
    await showAppAlert("Profile update karne mein error aaya!", "ERROR");
  }
}

async function submitWithdraw() {
  const amount = Number(document.getElementById("withdrawAmount").value.trim());
  const currentWin = Number(currentUser.Winning || 0);

  if (!amount || amount < 10) {
    await showAppAlert("Minimum ₹10 withdraw kar sakte hain!", "INVALID AMOUNT");
    return;
  }

  if (amount > currentWin) {
    await showAppAlert(`Aapke Winning Wallet mein sirf ₹${currentWin} hain!`, "INSUFFICIENT WINNINGS");
    return;
  }

  const ok = await showAppConfirm(`Kya aap ₹${amount} withdraw karne ki request bhejna chahte hain?`, "CONFIRM WITHDRAW");
  if (!ok) return;

  showLoader("SUBMITTING REQUEST...");

  try {
    const newWin = currentWin - amount;
    await fetch(`${FIREBASE_URL}/Users/${uid}/Winning.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newWin)
    });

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

    document.getElementById("withdrawAmount").value = "";
    await loadProfile();
    hideLoader();
    await showAppAlert("Request Submitted! Verification ke baad aapke UPI ya Redeem Code par amount bhej diya jayega.", "REQUEST SUBMITTED");
  } catch (err) {
    hideLoader();
    await showAppAlert("Request submit karne mein error aaya!", "ERROR");
  }
}

async function submitDeposit() {
  const utr = document.getElementById("depUtr").value.trim();

  if (utr.length !== 12) {
    await showAppAlert("Exact 12-digit UTR number dalein!", "INVALID UTR");
    return;
  }

  showLoader("VERIFYING UTR...");

  try {
    const checkRes = await fetch(`${FIREBASE_URL}/Bank_Transactions/${utr}.json`);
    const existingTx = await checkRes.json();
    if (existingTx && existingTx.used === true) {
      hideLoader();
      await showAppAlert("Yeh UTR number pehle hi use ho chuka hai!", "DUPLICATE UTR");
      return;
    }

    const depCheckRes = await fetch(`${FIREBASE_URL}/Deposits.json`);
    const allDeps = await depCheckRes.json();
    if (allDeps) {
      const alreadySubmitted = Object.values(allDeps).some(d => String(d.utr) === utr);
      if (alreadySubmitted) {
        hideLoader();
        await showAppAlert("Yeh UTR pehle hi submit kiya ja chuka hai!", "ALREADY SUBMITTED");
        return;
      }
    }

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

    document.getElementById("depUtr").value = "";
    hideLoader();
    await showAppAlert("Request Submitted! Verification ke baad Deposited Amount update ho jayega.", "UTR SUBMITTED");
  } catch (err) {
    hideLoader();
    await showAppAlert("Network error! Dobara koshish karein.", "ERROR");
  }
}

// Transaction History Modal (100% Working)
async function openHistoryModal() {
  const modal = document.getElementById("historyModal");
  const listEl = document.getElementById("historyList");
  modal.style.display = "flex";
  listEl.innerHTML = `<div class="hist-empty">Loading transactions...</div>`;

  try {
    let itemsHtml = "";

    // 1. Deposits load karein
    const depRes = await fetch(`${FIREBASE_URL}/Deposits.json`);
    const deps = await depRes.json();
    if (deps) {
      Object.values(deps).reverse().forEach(d => {
        if (String(d.uid) === String(uid)) {
          itemsHtml += `
            <div class="hist-item">
              <div>
                <div class="hist-type">📲 Deposit (UTR: ${d.utr})</div>
                <div class="hist-sub">${d.time || ""} ${d.amount ? "• ₹" + d.amount : ""}</div>
              </div>
              <span class="hist-status status-${d.status}">${d.status}</span>
            </div>
          `;
        }
      });
    }

    // 2. Withdrawals load karein
    const wdRes = await fetch(`${FIRESTORE_URL}/withdraw_requests`);
    const wdData = await wdRes.json();
    if (wdData && wdData.documents) {
      wdData.documents.reverse().forEach(doc => {
        const f = doc.fields || {};
        const docUid = f.uid ? f.uid.stringValue : "";
        if (docUid === String(uid)) {
          const amt = f.amount ? f.amount.integerValue : "0";
const mode = f.payoutMode ? f.payoutMode.stringValue : "REDEEM";
const status = f.status ? f.status.stringValue : "PENDING";
const time = f.time ? f.time.stringValue : "";
itemsHtml += `<div class="hist-item"> <div> <div class="hist-type">💸 Withdraw ₹${amt} (${mode})</div> <div class="hist-sub">${time}</div> </div> <span class="hist-status status-${status}">${status}</span> </div>`;
}
});
}
listEl.innerHTML = itemsHtml || `<div class="hist-empty">Abhi tak koi Deposit ya Withdraw transaction nahi hai.</div>`;
} catch (e) {
listEl.innerHTML = `<div class="hist-empty">History load karne mein error aaya!</div>`;
}
}
function closeHistoryModal() {
document.getElementById("historyModal").style.display = "none";
}
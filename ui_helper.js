document.addEventListener("DOMContentLoaded", () => {
  if (!document.getElementById("appLoaderOverlay")) {
    const loaderDiv = document.createElement("div");
    loaderDiv.id = "appLoaderOverlay";
    loaderDiv.innerHTML = `
      <div class="cyber-spinner"></div>
      <div class="loader-label" id="appLoaderText">LOADING...</div>
    `;
    document.body.appendChild(loaderDiv);
  }

  if (!document.getElementById("appPopupOverlay")) {
    const popupDiv = document.createElement("div");
    popupDiv.id = "appPopupOverlay";
    popupDiv.innerHTML = `
      <div class="app-popup-box">
        <div class="app-popup-title" id="appPopupTitle">FF WAR</div>
        <div class="app-popup-msg" id="appPopupMsg"></div>
        <div class="app-popup-btns" id="appPopupBtns"></div>
      </div>
    `;
    document.body.appendChild(popupDiv);
  }

  // Multi-Ad Player Modal (1, 2, 3, ya 5 Ads sequence ke liye)
  if (!document.getElementById("multiAdOverlay")) {
    const adDiv = document.createElement("div");
    adDiv.id = "multiAdOverlay";
    adDiv.style.cssText = `
      position: fixed; top: 0; bottom: 0; left: 50%; transform: translateX(-50%);
      width: 100%; max-width: 430px; background: rgba(0, 0, 0, 0.92);
      backdrop-filter: blur(8px); display: none; align-items: center;
      justify-content: center; padding: 20px; z-index: 11000;
    `;
    adDiv.innerHTML = `
      <div class="app-popup-box" style="border-color: #ffd700;">
        <div style="display:inline-block; background:#ffd700; color:#000; font-size:10px; font-weight:900; padding:3px 10px; border-radius:4px; margin-bottom:10px;" id="adStepBadge">AD 1 OF 5</div>
        <div class="app-popup-title" id="multiAdTitle">SPONSORED AD</div>
        <div class="app-popup-msg" id="multiAdDesc">Ad khatam hone tak rukhein...</div>
        <div style="font-size: 36px; font-weight: 900; color: #00ff88; margin: 10px 0 16px;" id="multiAdTimer">5s</div>
        <button class="popup-btn popup-btn-ok" id="multiAdNextBtn" disabled style="width:100%;">PLEASE WAIT...</button>
      </div>
    `;
    document.body.appendChild(adDiv);
  }
});

function showLoader(text = "LOADING...") {
  const el = document.getElementById("appLoaderOverlay");
  const txt = document.getElementById("appLoaderText");
  if (txt) txt.innerText = text;
  if (el) el.style.display = "flex";
}

function hideLoader() {
  const el = document.getElementById("appLoaderOverlay");
  if (el) el.style.display = "none";
}

function navigateTo(url, loadingText = "LOADING...") {
  showLoader(loadingText);
  setTimeout(() => {
    window.location.href = url;
  }, 220);
}

function showAppAlert(message, title = "FF WAR") {
  return new Promise((resolve) => {
    const overlay = document.getElementById("appPopupOverlay");
    document.getElementById("appPopupTitle").innerText = title;
    document.getElementById("appPopupMsg").innerText = message;
    document.getElementById("appPopupBtns").innerHTML = `
      <button class="popup-btn popup-btn-ok" id="popupOkBtn">OK</button>
    `;
    overlay.style.display = "flex";

    document.getElementById("popupOkBtn").onclick = () => {
      overlay.style.display = "none";
      resolve(true);
    };
  });
}

function showAppConfirm(message, title = "CONFIRM") {
  return new Promise((resolve) => {
    const overlay = document.getElementById("appPopupOverlay");
    document.getElementById("appPopupTitle").innerText = title;
    document.getElementById("appPopupMsg").innerText = message;
    document.getElementById("appPopupBtns").innerHTML = `
      <button class="popup-btn popup-btn-cancel" id="popupCancelBtn">CANCEL</button>
      <button class="popup-btn popup-btn-ok" id="popupYesBtn">CONFIRM</button>
    `;
    overlay.style.display = "flex";

    document.getElementById("popupCancelBtn").onclick = () => {
      overlay.style.display = "none";
      resolve(false);
    };
    document.getElementById("popupYesBtn").onclick = () => {
      overlay.style.display = "none";
      resolve(true);
    };
  });
}

// Multi-Ad Sequence Runner (1 Ad, 2 Ads, 3 Ads, ya 5 Ads ke liye)
function watchMultipleAds(totalAds, title = "WATCH ADS") {
  return new Promise((resolve) => {
    const overlay = document.getElementById("multiAdOverlay");
    const badge = document.getElementById("adStepBadge");
    const titleEl = document.getElementById("multiAdTitle");
    const descEl = document.getElementById("multiAdDesc");
    const timerEl = document.getElementById("multiAdTimer");
    const nextBtn = document.getElementById("multiAdNextBtn");

    let currentAd = 1;
    overlay.style.display = "flex";
    titleEl.innerText = title;

    function runSingleAd() {
      badge.innerText = `AD ${currentAd} OF ${totalAds}`;
      descEl.innerText = currentAd < totalAds
        ? `Abhi ${totalAds - currentAd} ad aur baaki hain. Timer khatam hone dein.`
        : `Aakhiri ad chal rahi hai!`;
      nextBtn.disabled = true;
      nextBtn.style.opacity = "0.5";
      nextBtn.innerText = "WATCHING AD...";

      let sec = 5;
      timerEl.innerText = sec + "s";

      const interval = setInterval(() => {
        sec--;
        timerEl.innerText = sec + "s";
        if (sec <= 0) {
          clearInterval(interval);
          timerEl.innerText = "✓ DONE";
          nextBtn.disabled = false;
          nextBtn.style.opacity = "1";
          nextBtn.innerText = currentAd < totalAds ? `NEXT AD (${currentAd + 1}/${totalAds}) ▶` : "CLAIM & CONTINUE ✓";
        }
      }, 1000);
    }

    nextBtn.onclick = () => {
      if (currentAd < totalAds) {
        currentAd++;
        runSingleAd();
      } else {
        overlay.style.display = "none";
        resolve(true);
      }
    };

    runSingleAd();
  });
}

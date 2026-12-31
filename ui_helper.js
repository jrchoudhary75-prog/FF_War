// Automatically inject Loader & Popup HTML into every page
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
});

// Show / Hide In-App Loading Spinner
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

// Navigate between pages with In-App Loading Popup
function navigateTo(url, loadingText = "LOADING...") {
  showLoader(loadingText);
  setTimeout(() => {
    window.location.href = url;
  }, 220);
}

// Custom In-App Alert (No Browser Alert)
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

// Custom In-App Confirm (No Browser Confirm)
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

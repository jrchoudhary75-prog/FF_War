const uid = localStorage.getItem("FF_WAR_UID");
if (!uid) window.location.href = "index.html";

// 7 Segments: 1-4 Coins aur teen 'Better Luck Next Time'
const segments = [
  { label: "1 COIN", value: 1, color: "#7b00ff" },
  { label: "BETTER LUCK", value: 0, color: "#1e1238" },
  { label: "2 COINS", value: 2, color: "#ff6a00" },
  { label: "BETTER LUCK", value: 0, color: "#1e1238" },
  { label: "3 COINS", value: 3, color: "#00b85c" },
  { label: "BETTER LUCK", value: 0, color: "#1e1238" },
  { label: "4 COINS", value: 4, color: "#d6006e" }
];

let currentAngle = 0;
let isSpinning = false;
let userData = {};
let spinsUsedToday = 0;

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

window.onload = async function() {
  drawWheel();
  showLoader("LOADING SPIN...");
  await loadSpinState();
  hideLoader();
};

function drawWheel() {
  const canvas = document.getElementById("wheelCanvas");
  const ctx = canvas.getContext("2d");
  const arc = (2 * Math.PI) / segments.length;
  const cx = 155, cy = 155, radius = 150;

  ctx.clearRect(0, 0, 310, 310);

  segments.forEach((seg, i) => {
    const angle = currentAngle + i * arc;
    ctx.beginPath();
    ctx.fillStyle = seg.color;
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, angle, angle + arc);
    ctx.lineTo(cx, cy);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Text likhein
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle + arc / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = seg.value > 0 ? "#ffffff" : "#b8a8d8";
    ctx.font = "bold 12px Segoe UI, sans-serif";
    ctx.fillText(seg.label, radius - 14, 4);
    ctx.restore();
  });
}

async function loadSpinState() {
  try {
    const res = await fetch(`${FIREBASE_URL}/Users/${uid}.json`);
    userData = await res.json() || {};

    const totalBal = Number(userData.Deposited !== undefined ? userData.Deposited : (userData.Wallet || 0)) + Number(userData.Winning || 0);
    document.getElementById("topWallet").innerText = `₹${totalBal}`;

    const today = getTodayKey();
    if (userData.LastSpinDate === today) {
      spinsUsedToday = Number(userData.SpinsUsedToday || 0);
    } else {
      spinsUsedToday = 0;
    }

    updateSpinButtonUI();
  } catch (e) {
    document.getElementById("spinStatusText").innerText = "Network error!";
  }
}

function updateSpinButtonUI() {
  const statusEl = document.getElementById("spinStatusText");
  const btn = document.getElementById("spinBtn");

  if (spinsUsedToday === 0) {
    statusEl.innerText = "Today's Spin: 0 / 2 Used (Watch 3 Ads to Spin)";
    btn.disabled = false;
    btn.innerText = "▶ WATCH 3 ADS & SPIN";
  } else if (spinsUsedToday === 1) {
    statusEl.innerText = "1st Spin Done! Watch 2 More Ads for 1 Extra Spin";
    btn.disabled = false;
    btn.innerText = "▶ WATCH 2 ADS FOR EXTRA SPIN";
  } else {
    statusEl.innerText = "Aaj ke dono spins poore ho chuke hain! Kal wapas aayein.";
    btn.disabled = true;
    btn.innerText = "COME BACK TOMORROW";
  }
}

async function handleSpinClick() {
  if (isSpinning || spinsUsedToday >= 2) return;

  // 1st spin ke liye 3 Ads, 2nd (extra) spin ke liye 2 Ads
  const adsNeeded = spinsUsedToday === 0 ? 3 : 2;
  const title = spinsUsedToday === 0 ? "UNLOCK DAILY SPIN (3 ADS)" : "UNLOCK EXTRA SPIN (2 ADS)";

  const watched = await watchMultipleAds(adsNeeded, title);
  if (watched) {
    startWheelSpin();
  }
}

function startWheelSpin() {
  isSpinning = true;
  const btn = document.getElementById("spinBtn");
  btn.disabled = true;
  btn.innerText = "SPINNING...";

  // Random segment chunein (0 se 6)
  const winningIndex = Math.floor(Math.random() * segments.length);
  const segArc = (2 * Math.PI) / segments.length;

  // Top pointer (270 deg = 1.5 * PI) par winningIndex ko rokne ka exact angle
  const targetStopAngle = (1.5 * Math.PI) - (winningIndex * segArc) - (segArc / 2);
  const extraSpins = 6 * 2 * Math.PI; // 6 poore chakkar
  const finalAngle = extraSpins + (targetStopAngle - (currentAngle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

  const startAngle = currentAngle;
  const duration = 3500; // 3.5 seconds spin
  const startTime = performance.now();

  function animate(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    // Smooth ease-out curve
    const easeOut = 1 - Math.pow(1 - progress, 3);
    currentAngle = startAngle + finalAngle * easeOut;
    drawWheel();

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      isSpinning = false;
      finishSpinResult(segments[winningIndex]);
    }
  }

  requestAnimationFrame(animate);
}

async function finishSpinResult(wonSegment) {
  showLoader("SAVING REWARD...");
  spinsUsedToday++;
  const today = getTodayKey();

  const oldDep = Number(userData.Deposited !== undefined ? userData.Deposited : (userData.Wallet || 0));
  const newDep = oldDep + wonSegment.value;

  await fetch(`${FIREBASE_URL}/Users/${uid}.json`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      LastSpinDate: today,
      SpinsUsedToday: spinsUsedToday,
      Deposited: newDep,
      Wallet: newDep
    })
  });

  // Cache bhi update karein taaki lobby par balance turant dikhe
  const totalBal = newDep + Number(userData.Winning || 0);
  localStorage.setItem("FF_WAR_STATS", `LVL ${userData.Level || 1} • ₹${totalBal}`);

  await loadSpinState();
  hideLoader();

  if (wonSegment.value > 0) {
    await showAppAlert(`Badhai ho! Aapne ${wonSegment.label} (₹${wonSegment.value}) jeete hain! Coins aapke wallet mein add ho gaye hain.`, "🎉 YOU WON!");
  } else {
    await showAppAlert("Better Luck Next Time! Koi baat nahi, aap extra spin try kar sakte hain.", "BETTER LUCK");
  }
}

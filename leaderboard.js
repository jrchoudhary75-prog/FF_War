window.onload = async function() {
  const container = document.getElementById("lbList");
  try {
    const res = await fetch(`${FIREBASE_URL}/Users.json`);
    const usersObj = await res.json();

    if (!usersObj) {
      container.innerHTML = `<div class="loader">Abhi koi player data nahi hai.</div>`;
      return;
    }

    // Users ko Level aur Wallet ke hisaab se sort karein
    const usersList = Object.values(usersObj).sort((a, b) => {
      return (Number(b.Wallet || 0) + Number(b.Level || 1) * 10) - (Number(a.Wallet || 0) + Number(a.Level || 1) * 10);
    });

    container.innerHTML = "";
    usersList.slice(0, 20).forEach((u, index) => {
      const rank = index + 1;
      const badge = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`;
      container.innerHTML += `
        <div class="rank-card ${rank === 1 ? 'top-1' : ''}">
          <div class="rank-left">
            <div class="rank-num">${badge}</div>
            <div>
              <div class="p-name">${u.Name || "Player"}</div>
              <div class="p-uid">UID: ${u.UID} • LVL ${u.Level || 1}</div>
            </div>
          </div>
          <div class="p-score">₹${u.Wallet || 0}</div>
        </div>
      `;
    });
  } catch (err) {
    container.innerHTML = `<div class="loader">Error loading leaderboard!</div>`;
  }
};

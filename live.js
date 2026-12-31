window.onload = async function() {
  showLoader("CHECKING LIVE STREAM...");
  const player = document.getElementById("ytPlayer");
  const titleEl = document.querySelector(".stream-info h3");
  const descEl = document.querySelector(".stream-info p");

  try {
    // Firebase se live stream ki settings mangwayein
    const res = await fetch(`${FIREBASE_URL}/LiveStream.json`);
    const liveData = await res.json();

    if (liveData && liveData.isLive === true && liveData.videoId) {
      // Agar aap abhi LIVE hain toh video chalayein
      player.src = `https://youtube.com{liveData.videoId}?autoplay=1&rel=0`;
      titleEl.innerText = liveData.title || "🔴 TOURNAMENT LIVE NOW!";
    } else {
      // Agar live nahi hain toh offline banner dikhayein
      player.style.display = "none";
      document.querySelector(".live-badge").innerText = "⚪ OFFLINE";
      document.querySelector(".live-badge").style.background = "#555";
      titleEl.innerText = "Abhi Koi Live Match Nahi Hai";
      descEl.innerText = "Match shuru hone par live stream yahin chalegi. Purane matches dekhne ke liye neeche Channel kholein.";
    }
  } catch (err) {
    console.error("Live load error:", err);
  }
  hideLoader();
};

async function openFullChannel() {
  if (typeof YOUTUBE_CHANNEL_URL !== "undefined" && YOUTUBE_CHANNEL_URL.startsWith("http")) {
    navigateTo(YOUTUBE_CHANNEL_URL, "OPENING YOUTUBE...");
  } else {
    await showAppAlert("Channel link config.js mein set karein!", "INFO");
  }
}

window.onload = async function() {
  const player = document.getElementById("ytPlayer");
  const titleEl = document.querySelector(".stream-info h3");
  const descEl = document.querySelector(".stream-info p");

  try {
    // Firebase se live stream ki settings mangwayein
    const res = await fetch(`${FIREBASE_URL}/LiveStream.json`);
    const liveData = await res.json();

    if (liveData && liveData.isLive === true && liveData.videoId) {
      // Agar aap abhi LIVE hain toh video chalayein
      player.src = `https://youtube.com/embed/${liveData.videoId}?autoplay=1&rel=0`;
      titleEl.innerText = liveData.title || "🔴 TOURNAMENT LIVE NOW!";
    } else {
      // Agar live nahi hain toh fallback message dikhayein
      player.style.display = "none";
      document.querySelector(".live-badge").innerText = "⚪ OFFLINE";
      document.querySelector(".live-badge").style.background = "#555";
      titleEl.innerText = "Abhi Koi Live Match Nahi Hai";
      descEl.innerText = "Match shuru hone par live stream yahin chalegi. Purane matches dekhne ke liye neeche Channel kholein.";
    }
  } catch (err) {
    console.error("Live load error:", err);
  }
};

function openFullChannel() {
  if (typeof YOUTUBE_CHANNEL_URL !== "undefined" && YOUTUBE_CHANNEL_URL.startsWith("http")) {
    window.location.href = YOUTUBE_CHANNEL_URL;
  } else {
    alert("Channel link config.js mein set karein!");
  }
}

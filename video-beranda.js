
(() => {
  const video = document.getElementById("peraShortVideo");
  const button = document.getElementById("peraSoundToggle");
  const icon = document.getElementById("peraSoundIcon");
  const label = document.getElementById("peraSoundText");
  if (!video || !button || !icon || !label) return;
  video.muted = true;
  function updateSoundButton() {
    const muted = video.muted || video.volume === 0;
    icon.textContent = muted ? "🔇" : "🔊";
    label.textContent = muted ? "Aktifkan suara" : "Matikan suara";
    button.setAttribute("aria-label", muted ? "Aktifkan suara" : "Matikan suara");
    button.setAttribute("aria-pressed", String(!muted));
  }
  button.addEventListener("click", () => {
    video.muted = !video.muted;
    if (!video.muted && video.volume === 0) video.volume = 1;
    updateSoundButton();
  });
  video.addEventListener("volumechange", updateSoundButton);
  updateSoundButton();
})();

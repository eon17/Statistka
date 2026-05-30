// --- SCRIPT UNTUK NOTIFIKASI POP-UP ---
document.addEventListener("DOMContentLoaded", () => {
  const notifWrapper = document.getElementById("notif-wrapper");
  const notifBtn = document.getElementById("notif-btn");
  const notifPopup = document.getElementById("notif-popup");

  function positionNotif() {
    const btnRect = notifBtn.getBoundingClientRect();
    const popupWidth = 300;
    const gap = 10;

    let top = btnRect.bottom + gap;
    let left = btnRect.right - popupWidth;
    if (left < 8) left = 8;
    if (left + popupWidth > window.innerWidth - 8) {
      left = window.innerWidth - popupWidth - 8;
    }

    notifPopup.style.top = top + "px";
    notifPopup.style.left = left + "px";
  }

  if (notifBtn && notifWrapper) {
    notifBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isActive = notifWrapper.classList.contains("active");
      notifWrapper.classList.toggle("active");
      if (!isActive) positionNotif();
    });

    document.addEventListener("click", (e) => {
      if (!notifWrapper.contains(e.target)) {
        notifWrapper.classList.remove("active");
      }
    });
  }
});
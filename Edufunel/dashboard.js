document.addEventListener("DOMContentLoaded", function () {
  const ctx = document.getElementById("weeklyChart").getContext("2d");

  // Membuat gradasi warna ungu di bawah garis (sesuai tema baru)
  let gradientFill = ctx.createLinearGradient(0, 0, 0, 300);
  gradientFill.addColorStop(0, "rgba(167, 139, 250, 0.5)"); // Ungu transparan
  gradientFill.addColorStop(1, "rgba(109, 68, 255, 0.05)"); // Memudar ke bawah

  const weeklyChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: ["WEEK 01", "WEEK 02", "WEEK 03", "WEEK 04"],
      datasets: [
        {
          label: "Registrasi",
          data: [350, 600, 820, 680], // Angka dummy sesuai grafik
          borderColor: "#ffffff",
          backgroundColor: gradientFill,
          borderWidth: 2.5,
          pointRadius: 0, // Sembunyikan titik agar mulus seperti gambar
          pointHoverRadius: 6,
          fill: true,
          tension: 0.45, // Ini yang bikin garisnya melengkung/bergelombang mulus
        },
        {
          label: "Kualifikasi",
          data: [200, 400, 550, 500],
          borderColor: "rgba(255, 255, 255, 0.35)",
          backgroundColor: "transparent",
          borderWidth: 1.5,
          borderDash: [4, 4],
          pointRadius: 0,
          pointHoverRadius: 5,
          fill: false,
          tension: 0.45,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false, // Kita pakai custom legend di HTML
        },
        tooltip: {
          mode: "index",
          intersect: false,
          backgroundColor: "rgba(30, 27, 75, 0.9)",
          titleColor: "#fff",
          bodyColor: "rgba(255, 255, 255, 0.7)",
          borderColor: "rgba(255, 255, 255, 0.1)",
          borderWidth: 1,
        },
      },
      scales: {
        x: {
          grid: {
            display: false,
            drawBorder: false,
          },
          ticks: {
            color: "rgba(255, 255, 255, 0.6)",
            font: { size: 11, weight: "600" },
          },
          border: { display: false },
        },
        y: {
          min: 0,
          max: 1000,
          grid: {
            color: "rgba(255, 255, 255, 0.07)", // Garis panduan tipis putih
            drawBorder: false,
          },
          ticks: {
            color: "rgba(255, 255, 255, 0.5)",
            font: { size: 11 },
            stepSize: 250,
            callback: function (value) {
              if (value === 1000) return "1k";
              return value;
            },
          },
          border: { display: false },
        },
      },
    },
  });
});

// --- SCRIPT UNTUK TRANSISI ANTAR HALAMAN ---
document.addEventListener("DOMContentLoaded", () => {
  // Cari semua tombol navigasi di sidebar
  const navLinks = document.querySelectorAll("nav a.nav-item");

  navLinks.forEach((link) => {
    link.addEventListener("click", function (e) {
      // Cek url tujuan dari tombol yang diklik
      const targetUrl = this.getAttribute("href");

      // Kalau tombolnya cuma "#" atau menu yang lagi aktif, abaikan saja
      if (targetUrl === "#" || this.classList.contains("active")) {
        return;
      }

      // Cegah browser pindah halaman secara instan
      e.preventDefault();

      // Tambahkan class 'fade-out' ke body supaya animasi menghilang mulai berjalan
      document.body.classList.add("fade-out");

      // Tunggu 300 milidetik (sesuai durasi animasi di CSS), baru pindah halaman beneran
      setTimeout(() => {
        window.location.href = targetUrl;
      }, 300);
    });
  });
});
// Mengunci elemen tombol HTML menggunakan ID
document.getElementById("export-btn").addEventListener("click", () => {
  // 1. Definisikan susunan data laporan (Header kolom dan isi baris)
  const reportData = [
    ["Kategori Metrik pendaftaran", "Jumlah Data", "Persentase Kontribusi"],
    ["Total Pengunjung (Visitors)", "7200", "100%"],
    ["Total Calon (Leads)", "3850", "53.47%"],
    ["Telah Terdaftar (Enrolled)", "720", "10%"],
    ["Kanal Utama: Website", "2205 Sesi", "11.79% CVR"],
    ["Kanal Pendukung: Instagram", "1410 Sesi", "10.00% CVR"],
    ["Kanal Pendukung: Google Ads", "1230 Sesi", "10.00% CVR"],
  ];

  // 2. Konversi array JavaScript menjadi baris-baris string format CSV
  let csvContent = "data:text/csv;charset=utf-8,";

  reportData.forEach((row) => {
    // Gabungkan tiap kolom dengan koma dan pisahkan baris dengan enter (\n)
    csvContent += row.join(",") + "\n";
  });

  // 3. Proses enkripsi string agar siap dibaca browser sebagai URL download
  const encodedUri = encodeURI(csvContent);

  // 4. Manipulasi DOM: Membuat tag anchor <a> virtual/samaran
  const downloadLink = document.createElement("a");
  downloadLink.setAttribute("href", encodedUri);

  // Set format nama file saat mendarat di folder Downloads komputer user
  downloadLink.setAttribute("download", "EduFunnel_Main_Dashboard_Report.csv");

  // 5. Eksekusi trigger unduhan tanpa merusak visual halaman web
  document.body.appendChild(downloadLink);
  downloadLink.click(); // Klik otomatis lewat sistem
  document.body.removeChild(downloadLink); // Hapus kembali elemen virtual dari memori
});

// --- SCRIPT UNTUK DROPDOWN HEBOH ---
document.addEventListener("DOMContentLoaded", () => {
  const dropdownContainer = document.querySelector(".heboh-dropdown");
  const dropdownBtn = document.getElementById("dropdown-btn");
  const dropdownMenu = document.querySelector(".dropdown-menu-heboh");
  const dropdownItems = document.querySelectorAll(".dropdown-menu-heboh a");
  const selectedDateText = document.getElementById("selected-date");

  function positionDropdown() {
    const btnRect = dropdownBtn.getBoundingClientRect();
    const menuWidth = 180;
    const gap = 8;

    // Hitung posisi top (di bawah tombol)
    let top = btnRect.bottom + gap;
    // Hitung posisi left, cegah keluar kanan layar
    let left = btnRect.left;
    if (left + menuWidth > window.innerWidth - 8) {
      left = window.innerWidth - menuWidth - 8;
    }
    // Cegah keluar kiri layar
    if (left < 8) left = 8;

    dropdownMenu.style.top = top + "px";
    dropdownMenu.style.left = left + "px";
  }

  if (dropdownBtn) {
    dropdownBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isActive = dropdownContainer.classList.contains("active");
      dropdownContainer.classList.toggle("active");
      if (!isActive) positionDropdown();
    });

    document.addEventListener("click", (e) => {
      if (!dropdownContainer.contains(e.target)) {
        dropdownContainer.classList.remove("active");
      }
    });

    dropdownItems.forEach((item) => {
      item.addEventListener("click", (e) => {
        e.preventDefault();
        const newValue = e.currentTarget.getAttribute("data-value");
        selectedDateText.textContent = newValue;
        dropdownContainer.classList.remove("active");
        dropdownBtn.style.transform = "scale(0.9)";
        setTimeout(() => { dropdownBtn.style.transform = ""; }, 150);
      });
    });
  }
});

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
    // Mulai dari kanan tombol, tapi cegah keluar kanan layar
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
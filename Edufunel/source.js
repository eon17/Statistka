// source.js - EduFunnel Traffic Source Integrator

// 1. Link Database CSV Google Sheets Kamu
const SPREADSHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vRKsPiF1rMlZPqnIqxGhlLbnQdms_u1do6hyzsxdwVMKFwY4Y7f5bCcSCLaKXiljw/pub?gid=85442116&single=true&output=csv";

document.addEventListener("DOMContentLoaded", () => {
  fetchDataFromSheets();
});

// 2. Fungsi Ambil Data Menggunakan Fetch API
async function fetchDataFromSheets() {
  try {
    const response = await fetch(SPREADSHEET_CSV_URL);
    const csvText = await response.text();

    // Parsing CSV menjadi baris dan kolom objek JavaScript
    const dataParsed = parseCSVToObjects(csvText);

    // Update Komponen Visual UI Dashboard
    updateDashboardUI(dataParsed);
  } catch (error) {
    console.error("Gagal sinkronisasi dengan Google Sheets:", error);
  }
}

// 3. Helper untuk Mengubah Teks CSV Kasar menjadi Objek Rapi
function parseCSVToObjects(csvText) {
  const lines = csvText.split("\n");
  const result = {};

  // Looping dimulai dari baris ke-2 (melewati header tabel)
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;

    const columns = lines[i].split(",");
    const platform = columns[0].trim(); // Kolom A: Sumber Platform

    // Abaikan baris TOTAL agar tidak masuk kalkulasi item
    if (platform.toUpperCase() === "TOTAL") continue;

    result[platform] = {
      visitors: parseInt(columns[1]) || 0, // Kolom B: Visitors
      leads: parseInt(columns[2]) || 0, // Kolom C: Leads
      examTakers: parseInt(columns[3]) || 0, // Kolom D: Exam Takers
      registered: parseInt(columns[4]) || 0, // Kolom E: Registered
      enrolled: parseInt(columns[5]) || 0, // Kolom F: Enrolled
      convRate: columns[6] ? columns[6].trim() : "0%", // Kolom G: Final Conversion Rate
    };
  }
  return result;
}

// 4. Fungsi Utama Manipulasi DOM Web Berdasarkan Data Real Sheets + Sorting Otomatis
function updateDashboardUI(data) {
  // Pembacaan Kebal Case-Sensitive & Spasi Liar HTML
  const normalizedData = {};
  Object.keys(data).forEach((key) => {
    normalizedData[key.toLowerCase().replace(/\s+/g, "")] = data[key];
  });

  function getPlatformData(name) {
    const key = name.toLowerCase().replace(/\s+/g, "");
    return (
      normalizedData[key] || {
        visitors: 0,
        leads: 0,
        examTakers: 0,
        registered: 0,
        enrolled: 0,
        convRate: "0%",
      }
    );
  }

  const googleAds = getPlatformData("Google Ads");
  const instagram = getPlatformData("Instagram");
  const website = getPlatformData("Website");

  // --- A. UPDATE KARTU TOP PERFORMER (Kanan Atas) ---
  let topPlatform = "Website";
  let maxRate = parseFloat(website.convRate);

  if (parseFloat(googleAds.convRate) > maxRate) {
    topPlatform = "Google Ads";
    maxRate = parseFloat(googleAds.convRate);
  }
  if (parseFloat(instagram.convRate) > maxRate) {
    topPlatform = "Instagram";
    maxRate = parseFloat(instagram.convRate);
  }

  const winnerData = getPlatformData(topPlatform);
  document.querySelector(".tp-value").innerText = topPlatform;
  document.querySelector(".tp-stats .tp-stat-item:nth-child(1) h4").innerText =
    winnerData.convRate;
  document.querySelector(".tp-stats .tp-stat-item:nth-child(3) h4").innerText =
    winnerData.enrolled.toLocaleString();

  // =========================================================================
  // LOCK LOGIC: FITUR SORTING OTOMATIS BERDASARKAN VISITOR TERTINGGI (DI ATAS)
  // =========================================================================
  const maxVisitors = Math.max(
    googleAds.visitors,
    instagram.visitors,
    website.visitors,
  );

  // 1. Urutkan nama platform berdasarkan jumlah visitors terbanyak
  const sortedPlatforms = Object.keys(data).sort(
    (a, b) => data[b].visitors - data[a].visitors,
  );

  // --- B. UPDATE & SORTING SOURCE VOLUME COMPARISON (Grafik Batang Kiri Atas) ---
  const barGroups = document.querySelectorAll(".bar-group");

  barGroups.forEach((group) => {
    const platformName = group
      .querySelector(".bar-label span:nth-child(1)")
      .innerText.trim();
    const targetData = getPlatformData(platformName);

    if (targetData) {
      group.querySelector(".val").innerText =
        targetData.visitors.toLocaleString();
      const barPercentage = (targetData.visitors / maxVisitors) * 100;
      group.querySelector(".bar-fill").style.width = `${barPercentage}%`;

      const urutanPosisi = sortedPlatforms.indexOf(platformName);
      const fixOrder =
        urutanPosisi !== -1
          ? urutanPosisi
          : sortedPlatforms.findIndex(
              (p) => p.toLowerCase() === platformName.toLowerCase(),
            );
      group.style.order = fixOrder !== -1 ? fixOrder : 0;

      if (targetData.visitors === maxVisitors && maxVisitors > 0) {
        group.classList.add("is-highest");
      } else {
        group.classList.remove("is-highest");
      }
    }
  });

  const barContainer = barGroups[0].parentElement;
  barContainer.style.display = "flex";
  barContainer.style.flexDirection = "column";

  // --- C. UPDATE & SORTING DETAIL DATA TABEL (Platform Breakdown) ---
  const tableRows = document.querySelectorAll(".table-card .table-row");
  tableRows.forEach((row) => {
    const sourceNode = row.querySelector(".source-name");
    if (!sourceNode) return;

    // AMBIL TEKS MURNI: Menggunakan textContent agar murni mengambil string teks platform
    const platformName = sourceNode.textContent.trim();
    const targetData = getPlatformData(platformName);

    if (targetData) {
      row.querySelector("div:nth-child(2)").innerText =
        targetData.visitors.toLocaleString();
      row.querySelector("div:nth-child(3)").innerText =
        targetData.leads.toLocaleString();
      row.querySelector("div:nth-child(4)").innerText =
        targetData.enrolled.toLocaleString();

      const progressContainer = row.querySelector(".mini-progress");
      progressContainer.querySelector("span").innerText = targetData.convRate;
      progressContainer.querySelector(".mini-fill").style.width =
        targetData.convRate;

      const urutanPosisiTabel = sortedPlatforms.indexOf(platformName);
      const fixOrderTabel =
        urutanPosisiTabel !== -1
          ? urutanPosisiTabel
          : sortedPlatforms.findIndex(
              (p) => p.toLowerCase() === platformName.toLowerCase(),
            );
      row.style.order = fixOrderTabel !== -1 ? fixOrderTabel : 0;

      if (targetData.visitors === maxVisitors && maxVisitors > 0) {
        row.classList.add("is-highest");
      } else {
        row.classList.remove("is-highest");
      }
    }
  });

  const tableContainer = tableRows[0].parentElement;
  tableContainer.style.display = "flex";
  tableContainer.style.flexDirection = "column";

  const tableHeader = document.querySelector(".table-header-row");
  if (tableHeader) tableHeader.style.order = "-1";
  const tableFooter = document.querySelector(".table-footer");
  if (tableFooter) tableFooter.style.order = "99";

  // --- D. UPDATE TOTAL STAT CARDS (Sisa 3 Kotak Karena Est. Revenue Dihapus) ---
  let totalVisitors = 0;
  let totalLeads = 0;
  let totalEnrolled = 0;

  Object.keys(data).forEach((key) => {
    totalVisitors += data[key].visitors;
    totalLeads += data[key].leads;
    totalEnrolled += data[key].enrolled;
  });

  const bottomCards = document.querySelectorAll(".grid-bottom .stat-card");
  if (bottomCards[0])
    bottomCards[0].querySelector(".stat-val").innerText =
      totalVisitors.toLocaleString();
  if (bottomCards[1])
    bottomCards[1].querySelector(".stat-val").innerText =
      totalLeads.toLocaleString();
  if (bottomCards[2])
    bottomCards[2].querySelector(".stat-val").innerText =
      totalEnrolled.toLocaleString();
}

// --- SCRIPT UNTUK NOTIFIKASI POP-UP ---
document.addEventListener("DOMContentLoaded", () => {
  const notifWrapper = document.getElementById("notif-wrapper");
  const notifBtn = document.getElementById("notif-btn");
  const notifPopup = document.getElementById("notif-popup");

  function positionNotif() {
    const btnRect = notifBtn.getBoundingClientRect();
    const popupWidth = 300;
    let top = btnRect.bottom + 10;
    let left = btnRect.right - popupWidth;
    if (left < 8) left = 8;
    if (left + popupWidth > window.innerWidth - 8) left = window.innerWidth - popupWidth - 8;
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
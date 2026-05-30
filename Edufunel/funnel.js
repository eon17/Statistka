// 1. KONFIGURASI & VARIABEL GLOBAL
// Masukkan link CSV untuk masing-masing tahun di bawah ini
const sheetUrls = {
  2025: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRKsPiF1rMlZPqnIqxGhlLbnQdms_u1do6hyzsxdwVMKFwY4Y7f5bCcSCLaKXiljw/pub?gid=85442116&single=true&output=csv",
  2026: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRKsPiF1rMlZPqnIqxGhlLbnQdms_u1do6hyzsxdwVMKFwY4Y7f5bCcSCLaKXiljw/pub?gid=798260117&single=true&output=csv",
};

let funnelData = [];

// 2. FUNGSI AMBIL DATA (FETCH)
async function fetchData(url) {
  try {
    const response = await fetch(url);
    const data = await response.text();
    const rows = data.split("\n").slice(1);

    funnelData = rows
      .filter(
        (row) => row.trim() !== "" && !row.toLowerCase().includes("total"),
      )
      .map((row) => {
        const cols = row.split(",");
        return {
          sumber: cols[0] ? cols[0].trim() : "",
          t1: parseInt(cols[1]) || 0,
          t2: parseInt(cols[2]) || 0,
          t3: parseInt(cols[3]) || 0,
          t4: parseInt(cols[4]) || 0,
          t5: parseInt(cols[5]) || 0,
        };
      });

    updateHeatmap();
    updateToDefault();
  } catch (error) {
    console.error("Gagal ambil data:", error);
  }
}

// 3. FUNGSI UPDATE UI UTAMA
// 3. FUNGSI UPDATE UI UTAMA
function updateFunnelUI(selectedData) {
  // A. Hitung Total Global untuk Source Box
  const totalAllVisitors = funnelData.reduce((acc, curr) => acc + curr.t1, 0);

  // B. Hitung Statistik Drop-off (Pusat Logika)
  // Kita hitung semua stage di awal agar kita bisa membandingkan mana yang PALING kritis
  const stageStats = [
    {
      id: "t2",
      label: "Visitors ke Leads",
      rate:
        selectedData.t1 > 0
          ? ((selectedData.t1 - selectedData.t2) / selectedData.t1) * 100
          : 0,
    },
    {
      id: "t3",
      label: "Leads ke Exam",
      rate:
        selectedData.t2 > 0
          ? ((selectedData.t2 - selectedData.t3) / selectedData.t2) * 100
          : 0,
    },
    {
      id: "t4",
      label: "Exam ke Daftar Ulang",
      rate:
        selectedData.t3 > 0
          ? ((selectedData.t3 - selectedData.t4) / selectedData.t3) * 100
          : 0,
    },
    {
      id: "t5",
      label: "Daftar Ulang ke Kuliah",
      rate:
        selectedData.t4 > 0
          ? ((selectedData.t4 - selectedData.t5) / selectedData.t4) * 100
          : 0,
    },
  ];

  // Cari SATU yang paling kritis (persentase drop tertinggi)
  const maxFail = stageStats.reduce(
    (prev, curr) => (curr.rate > prev.rate ? curr : prev),
    { rate: 0 },
  );

  // C. Update UI Angka Funnel
  const steps = ["t1", "t2", "t3", "t4", "t5"];
  steps.forEach((step) => {
    const valElement = document.getElementById(`val-${step}`);
    const pctElement = document.getElementById(`pct-${step}`);
    const value = selectedData[step];

    // Scramble Angka
    scrambleAndSetData(valElement, value.toLocaleString("id-ID"));

    // Hitung Persen terhadap T1
    if (selectedData.t1 > 0) {
      pctElement.innerText = `${((value / selectedData.t1) * 100).toFixed(0)}%`;
    }

    // --- LOGIKA HIGHLIGHT (Hanya 1 yang Merah) ---
    const stepBox =
      document.getElementById(`box-${step}`) || valElement?.parentElement;
    if (stepBox) {
      stepBox.classList.remove("critical-fail-box", "mid-fail-box");

      const stat = stageStats.find((s) => s.id === step);

      // Jika ini adalah yang PALING PARAH dan di atas 50%, beri merah
      if (maxFail.rate > 50 && stat && stat.id === maxFail.id) {
        stepBox.classList.add("critical-fail-box");
      }
      // Jika bukan yang paling parah tapi tetap di atas 15%, beri kuning (opsional)
      else if (stat && stat.rate > 15) {
        stepBox.classList.add("mid-fail-box");
      }
    }
  });

  // D. Logika Source Box
  const sourceNameEl = document.getElementById("source-name");
  const sourcePctEl = document.getElementById("source-pct");
  const sourceBarEl = document.getElementById("source-bar");

  const currentSelectedName =
    document.getElementById("selected-value").innerText;
  let displaySourceName =
    currentSelectedName === "Semua"
      ? funnelData.reduce((prev, curr) => (prev.t1 > curr.t1 ? prev : curr))
          .sumber
      : currentSelectedName;

  const displaySourceValue =
    currentSelectedName === "Semua"
      ? funnelData.reduce((prev, curr) => (prev.t1 > curr.t1 ? prev : curr)).t1
      : selectedData.t1;

  const contributionPct =
    totalAllVisitors > 0
      ? ((displaySourceValue / totalAllVisitors) * 100).toFixed(0)
      : 0;
  sourceNameEl.innerText = displaySourceName;
  sourcePctEl.innerText = `${contributionPct}%`;
  sourceBarEl.style.width = `${contributionPct}%`;

  // E. Update Attrition Alert (Sidebar)
  const alertPctEl = document.getElementById("alert-pct");
  const alertStageEl = document.getElementById("alert-stage");

  // Menggunakan data dari maxFail yang sudah dihitung di atas
  scrambleAndSetData(alertPctEl, `${maxFail.rate.toFixed(0)}%`);
  alertStageEl.innerText = maxFail.rate > 0 ? maxFail.label : "Data stabil";

  const attritionBox = document.querySelector(".attrition-box");
  if (attritionBox) {
    attritionBox.style.borderColor =
      maxFail.rate > 50 ? "#ff3e3e" : "rgba(255,255,255,0.1)";
  }
}

// 4. FUNGSI HEATMAP
// ... (Bagian atas kode tetap sama sampai bagian updateHeatmap)

// 4. FUNGSI HEATMAP & HIGHLIGHT FUNNEL
function updateHeatmap() {
  const platformMap = {
    "google ads": "google",
    instagram: "insta",
    website: "web",
    facebook: "fb",
  };

  // Kita simpan semua data kegagalan untuk mencari yang paling besar (untuk highlight tunggal)
  let allFailures = [];

  funnelData.forEach((item) => {
    const prefix = platformMap[item.sumber.toLowerCase()];
    if (!prefix) return;

    const drops = [
      { id: `heat-${prefix}-t2`, curr: item.t1, next: item.t2, step: "t2" },
      { id: `heat-${prefix}-t3`, curr: item.t2, next: item.t3, step: "t3" },
      { id: `heat-${prefix}-t4`, curr: item.t3, next: item.t4, step: "t4" },
    ];

    drops.forEach((d) => {
      const el = document.getElementById(d.id);
      if (!el) return;

      let failRate = d.curr > 0 ? ((d.curr - d.next) / d.curr) * 100 : 0;

      // Simpan untuk analisis highlight tunggal
      allFailures.push({ id: d.id, rate: failRate, step: d.step });

      el.innerText = failRate.toFixed(0) + "%";
      el.className = ""; // Reset kelas

      // Warna standar heatmap
      if (failRate > 54) el.classList.add("critical-fail");
      else if (failRate > 15) el.classList.add("mid-fail");
      else el.classList.add("low-fail");
    });
  });

  // LOGIKA HIGHLIGHT TUNGGAL (Paling gede di heatmap)
  const maxFail = allFailures.reduce(
    (prev, curr) => (prev.rate > curr.rate ? prev : curr),
    { rate: -1 },
  );

  // Hapus semua highlight dulu
  ["t2", "t3", "t4"].forEach((s) => {
    const box = document.getElementById(`box-${s}`);
    if (box) box.classList.remove("critical-fail-box");
  });

  // Berikan highlight merah hanya pada box dengan fail rate tertinggi
  if (maxFail.rate > 55) {
    const targetBox = document.getElementById(`box-${maxFail.step}`);
    if (targetBox) targetBox.classList.add("critical-fail-box");
  }
}

// 5. DROPDOWN & FILTER LOGIC
function toggleDropdown() {
  const list = document.getElementById("dropdownList");
  document.getElementById("yearList").style.display = "none";
  list.style.display = list.style.display === "block" ? "none" : "block";
}

function selectOption(val) {
  document.getElementById("selected-value").innerText = val;
  document.getElementById("dropdownList").style.display = "none";

  let filtered;
  if (val === "Semua") {
    filtered = funnelData.reduce(
      (acc, curr) => ({
        t1: acc.t1 + curr.t1,
        t2: acc.t2 + curr.t2,
        t3: acc.t3 + curr.t3,
        t4: acc.t4 + curr.t4,
        t5: acc.t5 + curr.t5,
      }),
      { t1: 0, t2: 0, t3: 0, t4: 0, t5: 0 },
    );
  } else {
    filtered = funnelData.find(
      (item) => item.sumber.toLowerCase() === val.toLowerCase(),
    );
  }
  if (filtered) updateFunnelUI(filtered);
}

function updateToDefault() {
  selectOption("Semua");
}

// 6. TAHUN DROPDOWN (HEADER)
function toggleYearDropdown() {
  const list = document.getElementById("yearList");
  document.getElementById("dropdownList").style.display = "none";
  list.style.display = list.style.display === "block" ? "none" : "block";
}

function selectYear(year) {
  document.getElementById("selected-year").innerText = year;
  document.getElementById("yearList").style.display = "none";
  console.log("Tahun dipilih:", year);

  const titleElement = document.getElementById("main-title");
  if (titleElement) {
    titleElement.innerText = "Recruitment Funnel " + year;
  }

  const targetUrl = sheetUrls[year];
  if (targetUrl) {
    fetchData(targetUrl);
  } else {
    console.error("Link CSV untuk tahun " + year + " belum diatur!");
  }
}

// 7. ANIMASI SCRAMBLE
const chars = "0123456789/?X$#%";
function scrambleAndSetData(element, finalValue) {
  element.classList.add("glitch-active");
  let counter = 0;
  const interval = setInterval(() => {
    let scrambled = "";
    for (let i = 0; i < finalValue.length; i++) {
      scrambled +=
        finalValue[i] === "." || finalValue[i] === "%"
          ? finalValue[i]
          : chars.charAt(Math.floor(Math.random() * chars.length));
    }
    element.innerText = scrambled;
    if (++counter >= 10) {
      clearInterval(interval);
      element.innerText = finalValue;
      element.classList.remove("glitch-active");
    }
  }, 30);
}

// 8. CLOSE DROPDOWN ON CLICK OUTSIDE
window.onclick = function (event) {
  if (
    !event.target.closest(".custom-dropdown") &&
    !event.target.closest(".year-dropdown")
  ) {
    document.getElementById("yearList").style.display = "none";
    document.getElementById("dropdownList").style.display = "none";
  }
};

// 9. JALANKAN PERTAMA KALI (Default ke 2026)
fetchData(sheetUrls["2026"]);

// --- SCRIPT UNTUK NOTIFIKASI POP-UP ---
document.addEventListener("DOMContentLoaded", () => {
  const notifWrapper = document.getElementById("notif-wrapper");
  const notifBtn = document.getElementById("notif-btn");

  if (notifBtn && notifWrapper) {
    // 1. Tampilkan pop-up saat icon lonceng diklik
    notifBtn.addEventListener("click", (e) => {
      e.stopPropagation(); // Biar gak langsung ketutup sama event klik window
      notifWrapper.classList.toggle("active");
    });

    // 2. Sembunyikan pop-up kalau klik sembarang tempat di layar
    document.addEventListener("click", (e) => {
      if (!notifWrapper.contains(e.target)) {
        notifWrapper.classList.remove("active");
      }
    });
  }
});

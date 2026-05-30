// 1. INISIALISASI SUPABASE
const supabaseUrl = "https://blosxxdeihyeotmjaaac.supabase.co";
const supabaseKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJsb3N4eGRlaWh5ZW90bWphYWFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk3MjMxOTcsImV4cCI6MjA5NTI5OTE5N30.w6xACNv_7cyy4kXWfivlbL0F44_VGJ1Zw4o5TBGGsm4";

const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

let funnelData = [];

// 2. FETCH DATA WITH PAGINATION
async function fetchData(tahun) {
  try {
    const startDate = `${tahun}-01-01 00:00:00`;
    const endDate   = `${tahun}-12-31 23:59:59`;

    let allData = [];
    let isFetching = true;
    let start = 0;
    const limit = 1000;

    while (isFetching) {
      const { data, error } = await supabaseClient
        .from("funnel_trafik")
        .select("*")
        .gte("created_at", startDate)
        .lte("created_at", endDate)
        .range(start, start + limit - 1);

      if (error) throw error;
      allData = allData.concat(data);
      if (data.length < limit) isFetching = false;
      else start += limit;
    }

    const summary = {
      "Google Ads": { sumber: "Google Ads", t1: 0, t2: 0, t3: 0, t4: 0, t5: 0 },
      Instagram:   { sumber: "Instagram",   t1: 0, t2: 0, t3: 0, t4: 0, t5: 0 },
      Website:     { sumber: "Website",     t1: 0, t2: 0, t3: 0, t4: 0, t5: 0 },
      Facebook:    { sumber: "Facebook",    t1: 0, t2: 0, t3: 0, t4: 0, t5: 0 },
      Tiktok:      { sumber: "Tiktok",      t1: 0, t2: 0, t3: 0, t4: 0, t5: 0 },
    };

    allData.forEach((row) => {
      let platform = row.sumber_trafik;
      if (platform === "TikTok") platform = "Tiktok";
      if (summary[platform]) {
        summary[platform].t1 += row.t1_kunjungan;
        summary[platform].t2 += row.t2_data_diri;
        summary[platform].t3 += row.t3_tes;
        summary[platform].t4 += row.t4_daftar_ulang;
        summary[platform].t5 += row.t5_kuliah;
      }
    });

    funnelData = Object.values(summary);
    updateToDefault();
    updateHeatmap();
  } catch (err) {
    console.error("Gagal mengambil data dari Supabase:", err);
  }
}

// 3. UPDATE UI — pyramid shape fixed by CSS, JS only updates values
function updateFunnelUI(selectedData) {
  const totalAllVisitors = funnelData.reduce((acc, c) => acc + c.t1, 0);
  const base = selectedData.t1 || 1;

  const stageStats = [
    { id: "t2", label: "Visitors ke Leads",       rate: selectedData.t1 > 0 ? ((selectedData.t1 - selectedData.t2) / selectedData.t1) * 100 : 0 },
    { id: "t3", label: "Leads ke Exam",            rate: selectedData.t2 > 0 ? ((selectedData.t2 - selectedData.t3) / selectedData.t2) * 100 : 0 },
    { id: "t4", label: "Exam ke Daftar Ulang",     rate: selectedData.t3 > 0 ? ((selectedData.t3 - selectedData.t4) / selectedData.t3) * 100 : 0 },
    { id: "t5", label: "Daftar Ulang ke Kuliah",   rate: selectedData.t4 > 0 ? ((selectedData.t4 - selectedData.t5) / selectedData.t4) * 100 : 0 },
  ];

  const maxFail = stageStats.reduce(
    (prev, curr) => (curr.rate > prev.rate ? curr : prev),
    { rate: 0 }
  );

  const steps = ["t1", "t2", "t3", "t4", "t5"];
  steps.forEach((step) => {
    const valEl  = document.getElementById(`val-${step}`);
    const pctEl  = document.getElementById(`pct-${step}`);
    const boxEl  = document.getElementById(`box-${step}`);

    const value = selectedData[step];
    const pct   = ((value / base) * 100);

    if (valEl)  valEl.innerText = value.toLocaleString("id-ID");
    if (pctEl)  pctEl.innerText = `${pct.toFixed(0)}%`;

    if (boxEl) {
      boxEl.classList.remove("critical-fail-box", "mid-fail-box");
      const stat = stageStats.find((s) => s.id === step);
      if (maxFail.rate > 50 && stat && stat.id === maxFail.id) {
        boxEl.classList.add("critical-fail-box");
      } else if (stat && stat.rate > 15) {
        boxEl.classList.add("mid-fail-box");
      }
    }
  });

  // Source box
  const currentFilter = document.getElementById("selected-value").innerText;
  const topSource = funnelData.reduce((prev, curr) => (prev.t1 > curr.t1 ? prev : curr));
  const displaySourceName  = currentFilter === "Semua" ? topSource.sumber : currentFilter;
  const displaySourceValue = currentFilter === "Semua" ? topSource.t1 : selectedData.t1;
  const contributionPct    = totalAllVisitors > 0 ? ((displaySourceValue / totalAllVisitors) * 100).toFixed(0) : 0;

  const snEl = document.getElementById("source-name");
  const spEl = document.getElementById("source-pct");
  const sbEl = document.getElementById("source-bar");
  if (snEl) snEl.innerText = displaySourceName;
  if (spEl) spEl.innerText = `${contributionPct}%`;
  if (sbEl) sbEl.style.width = `${contributionPct}%`;

  // Attrition alert
  const alertPctEl   = document.getElementById("alert-pct");
  const alertStageEl = document.getElementById("alert-stage");
  if (alertPctEl)   alertPctEl.innerText   = `${maxFail.rate.toFixed(0)}%`;
  if (alertStageEl) alertStageEl.innerText = maxFail.rate > 0 ? maxFail.label : "Data stabil";

  const attritionBox = document.querySelector(".attrition-box");
  if (attritionBox) {
    attritionBox.style.borderColor = maxFail.rate > 50 ? "#ff4466" : "rgba(255,68,102,0.25)";
  }
}

// 4. HEATMAP — includes T5 column
function updateHeatmap() {
  const platformMap = {
    "google ads": "google",
    instagram:    "insta",
    website:      "web",
    facebook:     "fb",
  };

  let allFailures = [];

  funnelData.forEach((item) => {
    const prefix = platformMap[item.sumber.toLowerCase()];
    if (!prefix) return;

    const drops = [
      { id: `heat-${prefix}-t1`, curr: item.t1, next: item.t1, step: "t1" }, // always 0% (baseline)
      { id: `heat-${prefix}-t2`, curr: item.t1, next: item.t2, step: "t2" },
      { id: `heat-${prefix}-t3`, curr: item.t2, next: item.t3, step: "t3" },
      { id: `heat-${prefix}-t4`, curr: item.t3, next: item.t4, step: "t4" },
      { id: `heat-${prefix}-t5`, curr: item.t4, next: item.t5, step: "t5" },
    ];

    drops.forEach((d, idx) => {
      const el = document.getElementById(d.id);
      if (!el) return;

      let failRate = idx === 0 ? 0 : (d.curr > 0 ? ((d.curr - d.next) / d.curr) * 100 : 0);
      allFailures.push({ id: d.id, rate: failRate, step: d.step });

      el.innerText  = failRate.toFixed(0) + "%";
      el.className  = "";

      if (idx === 0) {
        el.classList.add("low-fail");
      } else if (failRate > 54) {
        el.classList.add("critical-fail");
      } else if (failRate > 15) {
        el.classList.add("mid-fail");
      } else {
        el.classList.add("low-fail");
      }
    });
  });
}

// 5. DROPDOWN LOGIC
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
      (acc, curr) => ({ t1: acc.t1+curr.t1, t2: acc.t2+curr.t2, t3: acc.t3+curr.t3, t4: acc.t4+curr.t4, t5: acc.t5+curr.t5 }),
      { t1:0, t2:0, t3:0, t4:0, t5:0 }
    );
  } else {
    filtered = funnelData.find((item) => item.sumber.toLowerCase() === val.toLowerCase());
  }
  if (filtered) updateFunnelUI(filtered);
}

function updateToDefault() { selectOption("Semua"); }

// 6. YEAR DROPDOWN
function toggleYearDropdown() {
  const list = document.getElementById("yearList");
  document.getElementById("dropdownList").style.display = "none";
  list.style.display = list.style.display === "block" ? "none" : "block";
}

function selectYear(year) {
  document.getElementById("selected-year").innerText = year;
  document.getElementById("yearList").style.display = "none";
  const titleEl = document.getElementById("main-title");
  if (titleEl) titleEl.innerText = "Recruitment Funnel " + year;
  fetchData(year);
}

// 7. CLOSE DROPDOWNS ON OUTSIDE CLICK
window.onclick = function (event) {
  if (!event.target.closest(".custom-dropdown") && !event.target.closest(".year-dropdown")) {
    document.getElementById("yearList").style.display = "none";
    document.getElementById("dropdownList").style.display = "none";
  }
  // Close notif popup if clicked outside
  if (!event.target.closest(".notif-wrapper")) {
    const wrapper = document.getElementById("notif-wrapper");
    if (wrapper) wrapper.classList.remove("active");
  }
};

// 8. NOTIFICATION TOGGLE
document.addEventListener("DOMContentLoaded", () => {
  const notifBtn = document.getElementById("notif-btn");
  const notifWrapper = document.getElementById("notif-wrapper");
  const notifPopup  = document.getElementById("notif-popup");
  if (notifBtn && notifWrapper) {
    notifBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const rect = notifBtn.getBoundingClientRect();
      if (notifPopup) {
        // Anchor popup below the bell, aligned to right edge, clamped to viewport
        const popupW = 300;
        let left = rect.right - popupW;
        if (left < 8) left = 8;
        notifPopup.style.top  = (rect.bottom + 8) + "px";
        notifPopup.style.left = left + "px";
        notifPopup.style.right = "auto";
      }
      notifWrapper.classList.toggle("active");
    });
  }
});

// 9. INIT
fetchData("2026");
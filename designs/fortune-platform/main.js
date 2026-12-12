// 운담(가칭) 시안 스크립트 — 사주 맛보기 계산, 오늘의 운세, 상품 탭, 스크롤 효과
const STEMS = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
const STEMS_H = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const BRANCH = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
const BRANCH_H = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const ELEM = ["목", "목", "화", "화", "토", "토", "금", "금", "수", "수"];
const ELEM_COLOR = { 목: "var(--wood)", 화: "var(--fire)", 토: "var(--earth)", 금: "var(--metal)", 수: "var(--water)" };

const DAY_MASTER = [
  ["큰 나무", "곧게 뻗어 나가는 개척자형이에요. 목표가 생기면 끝까지 밀고 나가는 힘이 있어요."],
  ["꽃과 덩굴", "부드럽지만 끈질긴 적응형이에요. 사람 사이를 잇는 감각이 뛰어나요."],
  ["한낮의 태양", "밝고 솔직한 리더형이에요. 있는 곳을 환하게 만드는 에너지가 있어요."],
  ["촛불과 별빛", "섬세하고 따뜻한 집중형이에요. 한 사람, 한 가지 일에 깊이 몰입해요."],
  ["큰 산", "듬직하고 믿음직한 중심형이에요. 주변이 흔들릴 때 기댈 곳이 되어 줘요."],
  ["기름진 밭", "실속 있고 포용력 있는 살림꾼형이에요. 사람과 기회를 키워 내는 재주가 있어요."],
  ["단단한 바위", "결단력 있는 추진형이에요. 옳다고 믿는 일에는 망설이지 않아요."],
  ["빛나는 보석", "감각적이고 완벽을 추구하는 예술가형이에요. 디테일에서 차이를 만들어요."],
  ["넓은 바다", "스케일이 큰 전략가형이에요. 자유롭게 흐르며 큰 그림을 그려요."],
  ["봄비와 이슬", "직관이 뛰어난 공감형이에요. 조용히 스며들어 마음을 움직여요."],
];

// 율리우스 적일(JDN) — 그레고리력 기준
function jdn(y, m, d) {
  const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}
const mod = (n, k) => ((n % k) + k) % k;

// shortcut: 절기(입춘 등)를 해마다 계산하지 않고 평균 날짜로 잡음 → 절기 당일 전후 1일은 월주가 틀릴 수 있음. 실서비스는 천문 절기표(KASI) 사용.
const TERM_DAY = [6, 4, 6, 5, 6, 6, 7, 8, 8, 8, 7, 7]; // 1~12월 '절' 시작일
function pillars(y, m, d) {
  const beforeTerm = d < TERM_DAY[m - 1];
  const sajuYear = (m < 2 || (m === 2 && beforeTerm)) ? y - 1 : y;
  const ys = mod(sajuYear - 4, 10), yb = mod(sajuYear - 4, 12);
  // 인월(寅月)=0 … 축월(丑月)=11
  const mi = mod(m - 2 - (beforeTerm ? 1 : 0), 12);
  const ms = mod((ys % 5) * 2 + 2 + mi, 10), mb = mod(mi + 2, 12);
  const di = mod(jdn(y, m, d) - 11, 60);
  return { year: [ys, yb], month: [ms, mb], day: [di % 10, di % 12] };
}

// 자기 점검: 1949-10-01 = 갑자일, 2024년 = 갑진년, 2027년 = 정미년
console.assert(pillars(1949, 10, 1).day.join() === "0,0", "일주 계산 오류");
console.assert(pillars(2024, 6, 1).year.join() === "0,4", "연주 계산 오류");
console.assert(pillars(2027, 3, 1).year.join() === "3,7", "연주 계산 오류");

// ---------- 사주 맛보기 폼 ----------
const form = document.getElementById("sajuForm");
if (form) {
  const out = document.getElementById("result"), err = document.getElementById("formErr");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    err.textContent = "";
    const v = form.birth.value; // yyyy-mm-dd
    const [y, m, d] = v.split("-").map(Number);
    if (!y || y < 1930 || y > 2025) { err.textContent = "생년월일을 1930~2025년 사이로 입력해 주세요."; form.birth.focus(); return; }
    if (form.cal.value === "lunar") {
      err.textContent = "음력 생일은 정식 풀이에서 양력으로 바꿔 계산해 드려요. 맛보기는 양력으로 입력해 주세요.";
      return;
    }
    const p = pillars(y, m, d), ds = p.day[0], name = form.uname.value.trim() || "회원";
    const cell = (k, [s, b], label) => {
      const el = out.querySelector(`[data-p="${k}"]`);
      el.querySelector("small").textContent = label;
      el.querySelector("b").innerHTML = `<span style="color:${ELEM_COLOR[ELEM[s]]}">${STEMS_H[s]}</span><br>${BRANCH_H[b]}`;
      el.setAttribute("aria-label", `${label} ${STEMS[s]}${BRANCH[b]}`);
    };
    cell("year", p.year, "연주"); cell("month", p.month, "월주"); cell("day", p.day, "일주 · 나");
    out.querySelector("#dmTitle").textContent = `${name}님은 ${STEMS[ds]}${ELEM[ds]}(${STEMS_H[ds]}) · '${DAY_MASTER[ds][0]}'의 기운이에요`;
    out.querySelector("#dmText").textContent = DAY_MASTER[ds][1];
    out.classList.add("show");
    out.setAttribute("tabindex", "-1");
    out.focus({ preventScroll: true });
    out.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
  });
}

// ---------- 오늘의 운세 (띠별) ----------
const ANIMALS = [["쥐", "子"], ["소", "丑"], ["호랑이", "寅"], ["토끼", "卯"], ["용", "辰"], ["뱀", "巳"], ["말", "午"], ["양", "未"], ["원숭이", "申"], ["닭", "酉"], ["개", "戌"], ["돼지", "亥"]];
// 시안용 예시 문구 — 실서비스에서는 상담사 원고/콘텐츠 DB로 교체
const LINES = [
  "미뤄 둔 연락 하나가 좋은 소식으로 돌아오는 날이에요.",
  "작은 지출을 줄이면 이번 주 흐름이 한결 가벼워져요.",
  "새로 만나는 사람에게서 힌트를 얻을 수 있어요.",
  "오후에는 혼자만의 시간을 꼭 챙겨 보세요.",
  "평소보다 말을 아끼면 오히려 신뢰를 얻는 날이에요.",
  "정리 정돈이 행운을 부르는 날, 책상부터 비워 보세요.",
  "망설이던 일을 시작하기 좋은 타이밍이에요.",
  "가까운 사람의 조언이 생각보다 정확할 거예요.",
];
const zbox = document.getElementById("zodiac"), fout = document.getElementById("fortuneOut");
if (zbox) {
  const t = new Date(), seed = t.getFullYear() * 400 + (t.getMonth() + 1) * 31 + t.getDate();
  document.getElementById("todayDate").textContent = `${t.getMonth() + 1}월 ${t.getDate()}일 오늘의 띠별 운세`;
  ANIMALS.forEach(([n, h], i) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("aria-pressed", "false");
    b.innerHTML = `<b class="serif">${h}</b>${n}띠`;
    b.addEventListener("click", () => {
      zbox.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", "false"));
      b.setAttribute("aria-pressed", "true");
      const k = mod(seed * 7 + i * 13, LINES.length), star = (n2) => "★".repeat(n2) + "☆".repeat(5 - n2);
      fout.innerHTML = `<b>${n}띠</b> · ${LINES[k]}<div class="meter"><span>금전 <i>${star(2 + mod(seed + i, 4))}</i></span><span>연애 <i>${star(2 + mod(seed + i * 3, 4))}</i></span><span>건강 <i>${star(3 + mod(seed + i * 5, 3))}</i></span></div>`;
    });
    zbox.appendChild(b);
  });
}

// ---------- 상품 탭 ----------
const tabs = document.querySelectorAll(".tab");
tabs.forEach((tab) => tab.addEventListener("click", () => {
  tabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
  const c = tab.dataset.cat;
  document.querySelectorAll(".prod").forEach((p) => { p.hidden = c !== "all" && !p.dataset.cat.includes(c); });
}));

// ---------- 카운트다운 (실제 마감일까지) ----------
document.querySelectorAll("[data-deadline]").forEach((el) => {
  const end = new Date(el.dataset.deadline).getTime();
  const tick = () => {
    const s = Math.max(0, Math.floor((end - Date.now()) / 1000));
    const parts = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
    el.querySelectorAll("[data-u]").forEach((u, i) => { u.textContent = String(parts[i]).padStart(2, "0"); });
    if (s === 0) el.closest("[data-hide-on-end]")?.setAttribute("hidden", "");
  };
  tick(); setInterval(tick, 1000);
});

// ---------- 스크롤 등장 · 하단 고정 버튼 ----------
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
const dock = document.querySelector(".dock"), hero = document.querySelector(".hero");
if (dock && hero) new IntersectionObserver(([e]) => dock.classList.toggle("show", !e.isIntersecting)).observe(hero);

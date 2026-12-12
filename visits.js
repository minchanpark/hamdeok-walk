// Public GitHub Pages only. The offline walk never contacts the counter.
(() => {
  const site = "https://minchanpark.github.io";
  if (
    location.origin !== site ||
    !location.pathname.startsWith("/hamdeok-walk/")
  )
    return;
  const url = "https://hamdeok-walk-visits.hamdeok-walk.workers.dev/v1/visits";
  const key = "hamdeok-walk.visitor.v1";
  const badge = document.getElementById("visits");
  const status = document.getElementById("visit-status");
  const fmt = new Intl.NumberFormat("ko-KR");
  let inFlight = false,
    last = 0,
    postedDay = "",
    lastVisit = 0;

  async function browserID() {
    if (navigator.webdriver || window.top !== window.self) return null;
    function getOrCreate() {
      let id = localStorage.getItem(key);
      if (
        !id ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
          id,
        )
      ) {
        id = crypto.randomUUID();
        localStorage.setItem(key, id);
      }
      return id;
    }
    try {
      return navigator.locks
        ? await navigator.locks.request(key, getOrCreate)
        : getOrCreate();
    } catch {
      return null;
    }
  }
  async function refresh() {
    if (
      document.visibilityState !== "visible" ||
      inFlight ||
      Date.now() - last < 30000
    )
      return;
    inFlight = true;
    const today = new Date(Date.now() + 32400000).toISOString().slice(0, 10);
    const id =
      !postedDay || (today !== postedDay && Date.now() - lastVisit > 60000)
        ? await browserID()
        : null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(url, {
        method: id ? "POST" : "GET",
        ...(id
          ? {
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id }),
            }
          : {}),
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error();
      const { day, today: n, total: m } = await response.json();
      if (
        !Number.isSafeInteger(n) ||
        !Number.isSafeInteger(m) ||
        n < 0 ||
        n > m ||
        typeof day !== "string"
      )
        throw new Error();
      if (id) {
        postedDay = day;
        lastVisit = Date.now();
      }
      document.getElementById("today").textContent = fmt.format(n);
      document.getElementById("total").textContent = fmt.format(m);
      badge.hidden = false;
      status.textContent =
        "한국 시간 기준으로 같은 브라우저는 하루에 한 번, 누적에는 처음 한 번만 셉니다. 중복을 걸러내기 위해 이 브라우저에 임의의 번호를 저장하고 서버에 번호의 해시와 마지막 방문 날짜를 보관합니다.";
    } catch {
      badge.hidden = true;
      status.textContent =
        "방문자 수를 불러오지 못했습니다. 산책은 계속할 수 있어요.";
    } finally {
      clearTimeout(timer);
      last = Date.now();
      inFlight = false;
    }
  }
  refresh();
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", refresh);
  setInterval(refresh, 120000);
})();

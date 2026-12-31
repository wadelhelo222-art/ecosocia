// "Install the app" bar: a real button where the browser offers one, the steps for this device elsewhere.
const KEY = "ecosocia.install", ua = navigator.userAgent;
const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const ipad = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, ios = /iPhone|iPad|iPod/.test(ua) || ipad;
let hidden = false; try { hidden = localStorage.getItem(KEY) === "no"; } catch {}
const steps = ios
  ? ["افتح هذه الصفحة في Safari. إن فتحتها من داخل تطبيق آخر فانسخ الرابط والصقه في Safari.", "اضغط زر المشاركة (مربع يخرج منه سهم). إن لم تجده فاضغط النقاط الثلاث ••• أولاً ثم «مشاركة».", "انزل في القائمة واختر «إضافة إلى الشاشة الرئيسية». إن لم تظهر فاضغط «عرض المزيد».", "اضغط «إضافة». تظهر أيقونة EcoSocia بين تطبيقاتك."]
  : /Android/.test(ua)
  ? ["افتح هذه الصفحة في Chrome.", "افتح قائمة المتصفح (النقاط الثلاث).", "اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»."]
  : ["في Chrome أو Edge: اضغط أيقونة التثبيت في شريط العنوان، أو اختر «تثبيت» من قائمة المتصفح.", "في Safari على Mac: من قائمة «ملف» اختر «إضافة إلى Dock»."];
let offer = null;
if (!installed && !hidden) {
  const bar = document.createElement("aside");
  bar.id = "install"; bar.setAttribute("aria-label", "تثبيت التطبيق");
  bar.innerHTML = `<div><button data-go aria-expanded="false" aria-controls="install-steps">ثبّت التطبيق على جهازك</button><button data-no>إخفاء</button></div>
    <ol id="install-steps" hidden>${steps.map(s => `<li>${s}</li>`).join("")}</ol><button data-copy hidden>نسخ الرابط</button>`;
  document.getElementById("top").after(bar);
  const go = bar.querySelector("[data-go]"), list = bar.querySelector("ol"), copy = bar.querySelector("[data-copy]");
  go.onclick = async () => {
    if (offer) { const o = offer; offer = null; o.prompt(); if ((await o.userChoice).outcome === "accepted") bar.remove(); return; }
    list.hidden = copy.hidden = !list.hidden; go.setAttribute("aria-expanded", !list.hidden);
  };
  copy.onclick = async () => {
    const url = location.origin + location.pathname;
    try { await navigator.clipboard.writeText(url); copy.textContent = "نُسخ الرابط"; } catch { copy.textContent = url; }
  };
  bar.querySelector("[data-no]").onclick = () => { bar.remove(); try { localStorage.setItem(KEY, "no"); } catch {} };
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); offer = e; });
  addEventListener("appinstalled", () => bar.remove());
}

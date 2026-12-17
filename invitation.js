"use strict";

const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const compact = matchMedia("(max-width: 700px)");
const eventInfo = window.dinner;
const start = new Date(eventInfo.start);
const pad = n => String(n).padStart(2, "0");
const hostNumber = eventInfo.whatsapp.replace(/\D/g, "");
const defaultLanguage = document.documentElement.dataset.defaultLang || "id";
const languageKey = "christmas-dinner-language-" + defaultLanguage;
let language, dateText;
const say = (id, en) => language === "en" ? en : id;

// Keep the mixed Indonesian copy in the HTML. Capture it once, so changing
// language never rebuilds the form, the countdown or the animated elements.
function setupLanguage(updateRSVP) {
  $("nav").append($(".language").cloneNode(true));
  const labels = [];
  for (const attr of ["", "aria-label", "placeholder", "alt", "content"]) {
    const key = attr ? "data-en-" + attr : "data-en";
    $$(`[${key}]`).forEach(el => {
      const id = attr ? el.getAttribute(attr) : el.textContent;
      const en = el.getAttribute(key);
      labels.push(() => {
        if (attr) el.setAttribute(attr, say(id, en));
        else el.textContent = say(id, en);
      });
    });
  }

  function select(next) {
    if (next === language) return;
    language = next;
    document.documentElement.lang = language;
    labels.forEach(update => update());
    $$("[data-lang]").forEach(btn => btn.setAttribute("aria-pressed", String(btn.dataset.lang === language)));
    fillDetails();
    updateMusicTitle();
    if (mission) showMission();
    if ($(".countdown p")) $(".countdown p").textContent = christmasWish();
    $$(".speech").forEach(el => {
      el.classList.remove("show");
      el.textContent = "";
    });
    $("#send-hint").textContent = hostNumber
      ? say("Tekan Kirim di WhatsApp untuk mengabari tuan rumah.", "Tap Send in WhatsApp to let the host know.")
      : say("Pilih chat keluarga di WhatsApp, lalu tekan Kirim.", "Choose the family chat in WhatsApp, then tap Send.");
    updateRSVP();
  }

  const requested = new URLSearchParams(location.search).get("lang");
  let saved;
  try { saved = localStorage.getItem(languageKey); } catch { /* Private browsing */ }
  select([requested, saved, defaultLanguage].find(lang => lang === "en" || lang === "id"));
  $$("[data-lang]").forEach(btn => btn.addEventListener("click", () => {
    select(btn.dataset.lang);
    try { localStorage.setItem(languageKey, language); } catch { /* Storage is optional. */ }
    if (location.protocol === "http:" || location.protocol === "https:") {
      const url = new URL(location.href);
      url.searchParams.set("lang", language);
      history.replaceState(history.state, "", url);
    }
  }));
}

function fillDetails() {
  const timeZone = "Asia/Jakarta";
  dateText = start.toLocaleDateString(say("id-ID", "en-GB"), {
    timeZone, weekday: "long", day: "numeric", month: "long", year: "numeric"
  });
  const clock = start.toLocaleTimeString(say("id-ID", "en-US"), {
    timeZone, hour: say("2-digit", "numeric"), minute: "2-digit", hour12: language === "en"
  }).replace(/\s/g, " ");
  const timeText = say(clock + " WIB – selesai", "From " + clock + " (Jakarta time)");
  $("#greeting").textContent = eventInfo.greeting;
  $(".greeting svg").setAttribute("aria-label", eventInfo.greeting);
  if (eventInfo.greeting.length > 31) {
    $("#greeting").setAttribute("textLength", "445");
    $("#greeting").setAttribute("lengthAdjust", "spacingAndGlyphs");
  }
  $$(".date-text").forEach(el => el.textContent = dateText);
  $("time").dateTime = eventInfo.start;
  $$(".time-text").forEach(el => el.textContent = timeText);
  $("#venue").textContent = eventInfo.venue || say("Lokasinya menyusul, ya!", "We’ll share the location soon!");
  if (/^https:\/\//.test(eventInfo.mapUrl)) {
    $("#map").href = eventInfo.mapUrl;
    $("#map").hidden = false;
  }
  // No fixed end time was announced. Calendars receive only the start.
  const stamp = date => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const escapeICS = value => value.replace(/[\\,;]/g, "\\$&").replace(/\r?\n/g, "\\n");
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Family Christmas Dinner//" + language.toUpperCase(),
    "BEGIN:VEVENT", "UID:family-dinner-" + stamp(start) + "@family.local",
    "DTSTAMP:" + stamp(new Date()), "DTSTART:" + stamp(start),
    "SUMMARY:" + say("Christmas Dinner Keluarga Besar", "Family Christmas Dinner"),
    "DESCRIPTION:" + say("Makan malam Natal bersama keluarga besar. ", "Christmas dinner with the whole family. ") + timeText + ".",
  ];
  if (eventInfo.venue) lines.push("LOCATION:" + escapeICS(eventInfo.venue));
  if (!$("#map").hidden) lines.push("URL:" + $("#map").href);
  lines.push("END:VEVENT", "END:VCALENDAR", "");
  const link = $("#save-date");
  if (link.href) URL.revokeObjectURL(link.href);
  link.href = URL.createObjectURL(new Blob([lines.join("\r\n")], {type:"text/calendar;charset=utf-8"}));
}

const christmasWish = () => say("Selamat Natal, family!", "Merry Christmas, family!");

function countdown() {
  const now = Date.now();
  const left = Math.ceil((start - now) / 1000);
  if (left <= 0) {
    const message = document.createElement("p");
    message.textContent = christmasWish();
    $(".countdown").replaceChildren(message);
    return;
  }
  const values = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
  $$(".countdown b").forEach((part, i) => {
    const next = pad(values[i]);
    if (next === part.textContent) return;
    part.textContent = next;
    part.classList.add("tick");
    part.onanimationend = () => part.classList.remove("tick");
  });
  setTimeout(countdown, 1000 - now % 1000);
}

// The letters sit on a shallow arch and can be nudged one at a time.
function lettering() {
  $$(".word").forEach((word, row) => {
    const letters = [...word.textContent];
    word.replaceChildren();
    letters.forEach((letter, index) => {
      const t = index / (letters.length - 1) * 2 - 1;
      const el = document.createElement("span");
      el.textContent = letter;
      el.className = "letter";
      el.style.setProperty("--rise", ((row ? .038 : .113) * t * t - .025) + "em");
      el.style.setProperty("--tilt", (row ? 2 : 6) * t + "deg");
      el.style.setProperty("--lag", .08 + row * .15 + index * .029 + "s");
      el.addEventListener("click", () => {
        pop(el);
        chime(523.25 * Math.pow(2, index / 12));
      });
      word.append(el);
    });
  });
}

const inks = ["#dc3824", "#f8ae15", "#19704a"];
function lights() {
  const holder = $(".lights");
  const waves = compact.matches ? 2 : 3;
  const pieces = Math.max(4, Math.round(innerWidth / (waves * (compact.matches ? 42 : 70))));
  let d = "M0 -8";
  let html = "";
  for (let i = 0; i < waves; i++) {
    d += " q50 " + (i === 1 ? 154 : 196) + " 100 0";
    for (let j = 0; j < pieces; j++) {
      const n = pieces * i + j;
      const t = (j + .5) / pieces;
      const x = (i + t) * 100 / waves;
      const y = 2 * t * (1 - t) * (i === 1 ? 154 : 196) - 11;
      const color = inks[[0, 1, 2, 0, 2, 1][n % 6]];
      const angle = (1 - t * 2) * 25 + Math.sin(n * 11) * 10;
      html += `<svg viewBox="0 0 26 45" class="bulb" style="left:${x}%;top:${y}%;color:${color};--tilt:${angle}deg;--delay:-${(n * .71) % 3.8}s">
        <g stroke="#202719" stroke-width="2.4" stroke-linejoin="round">
          <path class="glass" d="M8 9Q-2 22 6 35Q11 44 14 43C20 41 30 22 18 9Z" fill="currentColor"/>
          <path d="M7 2h12v9H7z" fill="#28422e"/>
        </g><path d="M8 18q-2.8 6-.6 10" stroke="#fff3d6" fill="none" stroke-width="2.7" stroke-linecap="round"/>
      </svg>`;
    }
  }
  holder.innerHTML = `<svg viewBox="0 0 ${waves * 100} 100" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="#253421" stroke-width="3.5" vector-effect="non-scaling-stroke"/></svg>` + html;
}

function sparkleField() {
  // x, y, size, ink, number of points. Leave the middle clear for the invitation.
  const wide = [
    [6,22,3.5,1,8], [15,14,1.7,2], [22.5,24,4.6,0], [33,15,1.45,1,8],
    [67,17,2,0], [76.5,22,4.8,1,8], [86,15,2,2], [93.6,31,2.8,0],
    [3,37,1.3,0], [97.5,62,1.5,1],
    [6.5,79,3.4,2], [18.8,85,1.8,0], [26,74.5,4.5,1,8], [34,87,1.4,2],
    [65.6,86,2.2,1], [75,77,3.9,0,8], [88,84.5,3.2,2], [95,79,1.9,1,8],
  ];
  const narrow = [
    [7,14,5.5,1,8],[17,9.6,3.9,2], [77,10.5,4,0],
    [10,37.8,7.5,0],[90,38,7.9,1,8],[44,48,3.3,2],[56.5,57,4.8,0,8],
    [9.5,69.5,4.7,2], [92,68,4,0],[12.5,84,7.4,1,8],[87,85,5.8,2],
    [26,94,3.7,0],[74,93,3.8,1],
  ];
  const field = $(".sparkles");
  field.replaceChildren();
  (compact.matches ? narrow : wide).forEach(([x,y,size,color,points],i) => {
    const el = document.createElement("span");
    el.className = "sparkle";
    el.style.cssText = `--x:${x}%;--y:${y}%;--size:${size}em;color:${inks[color]};--tilt:${i % 2 ? -15 : -7}deg;--duration:${1.1 + i % 4 * .4}s;--delay:-${i * .53}s`;
    el.innerHTML = `<svg><use href="#${points === 8 ? "flash" : "star"}"/></svg>`;
    el.addEventListener("click", () => {
      pop(el);
      burst(el, 12);
      chime(880);
    });
    field.append(el);
  });
}

function pop(el) {
  if (motion.matches) return;
  el.animate([
    {transform: "translateY(0)"},
    {transform: "translateY(-16%) rotate(6deg) scale(1.1)", offset: .34},
    {transform: "translateY(2%) rotate(-3deg)", offset: .72},
    {transform: "translateY(0)"}
  ], {duration: 500, easing: "ease-in-out"});
}

function burst(el, count) {
  if (motion.matches) return;
  const box = el.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  for (let i = 0; i < count; i++) {
    const bit = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const size = 10 + Math.random() * 16;
    bit.classList.add("confetti");
    bit.style.cssText = `top:${y - size / 2}px;left:${x - size / 2}px;width:${size}px;height:${size}px;color:${inks[i % 3]}`;
    bit.innerHTML = `<use href="#${i % 3 ? "star" : "flash"}"/>`;
    document.body.append(bit);
    const theta = Math.PI * 2 * i / count;
    const reach = Math.min(box.width * .7 + Math.random() * 100, 350);
    const dx = Math.cos(theta) * reach;
    const dy = Math.sin(theta) * reach;
    bit.animate([
      {transform:"scale(.4)"},
      {transform:`translate(${dx}px,${dy - 45}px) rotate(130deg)`, opacity:1, offset:.58},
      {transform:`translate(${dx * 1.2}px,${dy + 45}px) rotate(320deg) scale(.3)`, opacity:0}
    ], {duration: 650 + Math.random() * 350, easing: "ease-out"}).onfinish = () => bit.remove();
  }
}

function greet(button, lines) {
  let i = 0, timer;
  const speech = button.nextElementSibling;
  button.addEventListener("click", () => {
    speech.textContent = say(...lines[i++ % lines.length]);
    speech.classList.add("show");
    burst(button, 18);
    chime(659);
    clearTimeout(timer);
    timer = setTimeout(() => speech.classList.remove("show"), 2600);
  });
}

const missions = [
  ["Ajak tiga generasi foto bareng. Bonus kalau semuanya bisa kompak pasang muka kaget!",
   "Get three generations into one photo. Bonus points if everyone pulls a surprised face!"],
  ["Cari sepupu yang bulan lahirnya paling dekat sama kamu. Ajak tos sebelum makan!",
   "Find the cousin whose birthday is closest to yours. Give them a high five before dinner!"],
  ["Tanya Oma, Opa, atau saudara yang lebih tua soal kenangan Natal paling lucu waktu kecil.",
   "Ask a grandparent or an older relative about their funniest Christmas as a kid."],
  ["Bikin satu orang ketawa tanpa ngomong. Muka konyol boleh banget.",
   "Make someone laugh without saying a word. Silly faces are fair game."],
  ["Pilih satu orang yang sibuk di dapur, ucapkan terima kasih, lalu bantu beresin meja.",
   "Thank someone who’s been busy in the kitchen, then help clear the table."],
  ["Ajak dua anggota keluarga bikin ulang gaya di foto keluarga lama.",
   "Grab two relatives and recreate the poses from an old family photo."],
  ["Senandungkan lagu Natal pelan-pelan sampai ada yang ikut nyanyi.",
   "Hum a Christmas tune under your breath until someone starts singing along."],
  ["Cari tahu siapa yang bangun paling pagi hari ini. Kasih dia gelar Santa Paling Rajin!",
   "Find out who woke up first today and crown them the Early Bird Santa!"],
];
let deck = [];
let mission;
function showMission() {
  $("#task").textContent = say(...mission);
  $("#open-gift span").textContent = say("Acak lagi", "Pick another");
}
function unwrap() {
  if (!deck.length) deck = [...missions];
  const next = Math.floor(Math.random() * deck.length);
  mission = deck.splice(next, 1)[0];
  showMission();
  pop($(".gift"));
  burst($(".gift"), 32);
  chime(784);
  if (!motion.matches) $("#task").animate([
    {opacity: .2, transform: "translateY(10px)"}, {opacity: 1, transform:"none"}
  ], {duration: 400});
}

function setupRSVP() {
  const form = $("#response");
  const count = $("#count");

  function update() {
    const going = form.elements.going.value === "yes";
    $(".people").hidden = count.disabled = !going;
    $("#minus").disabled = count.valueAsNumber <= 1;
    $("#plus").disabled = count.valueAsNumber >= Number(count.max);
    $("#copy-status").textContent = "";
    $("#manual").hidden = true;
    $("#manual").value = "";
    $("#name").setCustomValidity($("#name").value.trim() ? "" :
      say("Isi nama kamu atau keluarga, ya!", "Please enter your name or family name."));
    count.setCustomValidity("");
    if (going && !count.validity.valid) {
      count.setCustomValidity(say("Isi jumlah tamu dari 1 sampai 999.", "Enter a whole number of guests from 1 to 999."));
    }
  }
  form.addEventListener("input", update);
  $("#minus").onclick = () => { count.stepDown(); update(); };
  $("#plus").onclick = () => { count.stepUp(); update(); };

  function message() {
    const name = $("#name").value.trim();
    const note = $("#note").value.trim();
    const yes = count.valueAsNumber === 1
      ? say("Aku ikut makan malam!", "I’ll be there for dinner!")
      : say(`Kami ikut makan malam! Total ${count.value} orang.`, `We’ll be there for dinner! There’ll be ${count.value} of us.`);
    const attendance = count.disabled
      ? say("Kali ini belum bisa ikut. Selamat Natal, semuanya!", "Can’t make it this time. Merry Christmas, everyone!")
      : yes;
    return [say("🎄 RSVP Christmas Dinner", "🎄 Christmas Dinner RSVP"), dateText, name, attendance, note].filter(Boolean).join("\n");
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    window.open("https://wa.me/" + hostNumber + "?text=" + encodeURIComponent(message()), "_blank", "noopener,noreferrer");
  });
  $("#copy").onclick = async () => {
    if (!form.reportValidity()) return;
    const text = message();
    try {
      await navigator.clipboard.writeText(text);
      if (text !== message()) return;
      $("#copy-status").textContent = say("Tersalin! Tinggal tempel di chat keluarga.", "Copied! Paste it into the family chat.");
    } catch {
      if (text !== message()) return;
      $("#manual").value = text;
      $("#manual").hidden = false;
      $("#manual").focus();
      $("#manual").select();
      $("#copy-status").textContent = say("Salin teks di bawah ini, lalu kirim ke chat keluarga.", "Copy the message below and send it to the family chat.");
    }
  };
  return update;
}

// A quiet bell arrangement of Jingle Bells. The audio context is only created
// inside the music button's click. Pausing also stops future scheduled notes.
const AudioEngine = window.AudioContext || window.webkitAudioContext;
let audio, playing = false;
function bell(hz, at, volume, length) {
  for (const [multiple, level] of [[1,1],[2,.28],[3.01,.07]]) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = multiple * hz;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level * volume, at + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, at + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + length + .04);
  }
}
function chime(hz) {
  if (playing) bell(hz, audio.currentTime, .048, .6);
}
const pitch = {C:523.25, D:587.33, E:659.25, F:698.46, G:783.99, A:880, B:987.77};
const tune = [
  "EEE-EEE-","EGCD E---","FFFF FEEE","EDDE D-G-",
  "EEE-EEE-","EGCD E---","FFFF FEEE","GGFD C---"
].join("").replaceAll(" ", "");
const bass = "CCCGFFGGCCCCFFGC";
function playBeat(beat, time) {
  const key = tune[beat];
  if (key !== "-") bell(pitch[key], time, .06, .84);
  if (beat % 2 === 0) {
    const root = pitch[bass[Math.floor(beat / 4)]] / 4;
    bell(beat % 4 ? root * 1.5 : root, time, .044, .43);
  }
}

function updateMusicTitle() {
  $("#music").title = playing
    ? say("Jeda musik Natal", "Pause Christmas music")
    : say("Putar musik Natal", "Play Christmas music");
}

function setupMusic() {
  const button = $("#music");
  if (!AudioEngine) return;
  button.hidden = false;
  let next = 0, beat = 0, poll;
  function schedule() {
    while (next < audio.currentTime + .32) {
      playBeat(beat, next);
      next += beat % 2 ? .222 : .278;
      beat = (beat + 1) % tune.length;
    }
    poll = setTimeout(schedule, 120);
  }
  button.addEventListener("click", async () => {
    if (!audio) audio = new AudioEngine();
    playing = !playing;
    button.setAttribute("aria-pressed", String(playing));
    updateMusicTitle();
    if (playing) {
      await audio.resume();
      if (!playing) return;
      clearTimeout(poll);
      next = Math.max(next, audio.currentTime + .08);
      schedule();
    } else {
      clearTimeout(poll);
      await audio.suspend();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (!playing) return;
    if (document.hidden) audio.suspend();
    else audio.resume();
  });
}

function scrollEffects() {
  const field = $(".sparkles");
  const sections = [...$$("main section")];
  const links = [...$$("nav a")];
  let active, queued = false;
  function sync() {
    if (!motion.matches && scrollY < innerHeight * 1.5) {
      field.style.transform = "translateY(" + Math.round(scrollY * .12) + "px)";
    } else field.style.transform = "";
    const current = sections.filter(el => el.getBoundingClientRect().top <= innerHeight * .36).length;
    $("#music").classList.toggle("docked", scrollY > innerHeight * .9);
    if (active !== current) {
      links[active]?.removeAttribute("aria-current");
      links[current].setAttribute("aria-current", "location");
      active = current;
    }
    queued = false;
  }
  sync();
  addEventListener("scroll", () => {
    if (!queued) requestAnimationFrame(sync);
    queued = true;
  }, {passive:true});
  if (!("IntersectionObserver" in window) || motion.matches) return;
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({target,isIntersecting}) => {
      if (!isIntersecting) return;
      target.classList.remove("waiting");
      observer.unobserve(target);
    });
  }, {rootMargin:"0px 0px -4% 0px"});
  $$(".reveal").forEach(el => {
    el.classList.add("waiting");
    observer.observe(el);
  });
}

const updateRSVP = setupRSVP();
setupLanguage(updateRSVP);
countdown();
lettering();
lights();
sparkleField();
compact.addEventListener("change", sparkleField);
let lastWidth = innerWidth;
addEventListener("resize", () => {
  if (innerWidth !== lastWidth) lights();
  lastWidth = innerWidth;
});
greet($(".santa button"), [
  ["Ho ho ho! Lapar, nih!", "Ho ho ho! I’m hungry!"],
  ["Mau paha atau dada?", "Who wants a drumstick?"],
  ["Sisain nastar buat Santa!", "Save Santa a cookie!"]
]);
greet($(".pine button"), [
  ["Aku ikut foto, ya!", "Save me a spot in the photo!"],
  ["Dress code aku hijau!", "I’m wearing green!"],
  ["Jangan gantung piring di sini!", "No hanging plates on me!"]
]);
$(".gift").onclick = $("#open-gift").onclick = unwrap;
setupMusic();
scrollEffects();

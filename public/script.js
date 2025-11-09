const form = document.getElementById("chat-form");
const input = document.getElementById("user-input");
const chatBox = document.getElementById("chat-box");

const KEYWORDS_RINDU = ["rindu", "kangen", "kange", "kangennya", "kangenya"];

const RINDU_RESPONSES = [
  `Aku rindu. Sesederhana itu.\nTapi rasanya tidak pernah sesederhana itu ketika menyangkut kamu.`,
  `Ada satu hal yang selalu kembali meski aku coba pergi: rinduku padamu.`,
  `Rindu ini pelan, tapi dalam. Selalu mengingatkan aku tentang kamu.`,
];

function scrollBottom() {
  chatBox.scrollTo({ top: chatBox.scrollHeight, behavior: "smooth" });
}

function addMsg(sender, text) {
  const div = document.createElement("div");
  div.className = `msg ${sender}`;
  div.innerHTML = text.replace(/\n/g, "<br>");
  chatBox.appendChild(div);
  scrollBottom();
}

function addLoader() {
  const loader = document.createElement("div");
  loader.className = "msg bot";
  loader.innerHTML = `
    <div class="loader">
      <div class="dot"></div><div class="dot"></div><div class="dot"></div>
    </div>`;
  chatBox.appendChild(loader);
  scrollBottom();
  return loader;
}

function isRindu(text) {
  return KEYWORDS_RINDU.some(k => text.toLowerCase().includes(k));
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  addMsg("user", text);
  input.value = "";

  // Kalau kata rindu → langsung beri jawaban estetik tanpa API
  if (isRindu(text)) {
    const random = RINDU_RESPONSES[Math.floor(Math.random() * RINDU_RESPONSES.length)];
    addMsg("bot", random);
    return;
  }

  // Loader
  const loader = addLoader();

  try {
    const res = await fetch("http://localhost:3000/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: text }]
      })
    });

    const data = await res.json();
    loader.remove();

    addMsg("bot", data.result || "…");
  } catch (err) {
    loader.remove();
    addMsg("bot", "❌ Tidak dapat terhubung ke server.");
  }
});

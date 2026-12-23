const $ = (id) => document.getElementById(id);

function add(tag, className, text, parent = $("chat")) {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  parent.append(el);
  return el;
}

async function send() {
  const question = $("question").value.trim();
  if ($("ask").disabled || question.length < 5) return;
  $("chips")?.remove();
  add("div", "msg user", question);
  $("question").value = "";
  $("ask").disabled = true;
  const reply = add("div", "msg bot", "Searching the law...");
  reply.scrollIntoView({ behavior: "smooth" });

  try {
    const res = await fetch("/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    if (!res.ok) throw new Error();
    const data = await res.json();
    reply.textContent = data.answer;
    for (const s of data.sources) {
      const box = add("details", "", "", reply);
      add("summary", "", `${s.act}, Section ${s.section}`, box);
      add("div", "", s.text, box);
    }
  } catch {
    reply.textContent = "Something went wrong. Please try again in a minute.";
  }
  $("ask").disabled = false;
  reply.scrollIntoView({ behavior: "smooth", block: "start" });
}

$("ask").onclick = send;
$("question").onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
};
$("chips").onclick = (e) => {
  if (e.target.tagName === "BUTTON") {
    $("question").value = e.target.textContent;
    send();
  }
};
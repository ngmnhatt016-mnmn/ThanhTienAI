const input = document.getElementById("user-input");
const button = document.getElementById("send-button");
const messages = document.getElementById("chat-messages");
const sessionId = crypto.randomUUID();

function addMessage(text, type) {
    const div = document.createElement("div");
    div.className = type + "-message";
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
}

async function sendMessage() {
    const question = input.value.trim();

    if (!question) return;

    addMessage(question, "user");
    input.value = "";

    button.disabled = true;

    const loading = document.createElement("div");
    loading.className = "bot-message";
    loading.textContent = "ThanhTienAI đang suy nghĩ... 🌸";
    messages.appendChild(loading);

    try {
        const response = await fetch("https://thanhtienai.onrender.com/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
           body: JSON.stringify({
    message: question,
    sessionId: sessionId
})
        });

        const data = await response.json();

      loading.innerHTML = marked.parse(data.reply || "AI chưa có câu trả lời.");
    } catch (error) {
        loading.textContent = "Không kết nối được với AI. Bạn thử lại nhé!";
        console.error(error);

    } finally {
        button.disabled = false;
        messages.scrollTop = messages.scrollHeight;
    }
}

button.addEventListener("click", sendMessage);

input.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        sendMessage();
    }
});
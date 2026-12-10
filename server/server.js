const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

app.post("/chat", async (req, res) => {
    console.log("ĐÃ NHẬN ĐƯỢC CÂU HỎI:", req.body.message);
    try {
        const question = req.body.message;

        if (!question) {
            return res.status(400).json({
                reply: "Bạn hãy nhập câu hỏi nhé!"
            });
        }

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: `Bạn là trợ lý AI ThanhTienAI, chuyên hỗ trợ học sinh tìm hiểu và bảo tồn nghề hoa giấy Thanh Tiên ở Huế.

Hãy trả lời bằng tiếng Việt, dễ hiểu, ngắn gọn và chính xác.
Nếu không biết thông tin, hãy nói rõ là chưa có dữ liệu, không tự bịa.

Câu hỏi của học sinh: ${question}`
        });

        res.json({
            reply: response.text
        });

    } catch (error) {
        console.error("Lỗi Gemini:", error.message);

        res.status(500).json({
            reply: "Xin lỗi, trợ lý đang gặp sự cố. Bạn thử lại nhé!"
        });
    }
});

app.get("/", (req, res) => {
    res.send("ThanhTienAI Server đang hoạt động 🌸");
});

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
   console.log("ThanhTienAI dang chay tai cong " + PORT);
});

server.on("error", (error) => {
    console.log("Lỗi server:", error.message);
});
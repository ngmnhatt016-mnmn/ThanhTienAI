
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { GoogleGenAI } = require("@google/genai");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// 1. KẾT NỐI GEMINI
if (!process.env.GEMINI_API_KEY) {
    throw new Error("Thiếu GEMINI_API_KEY trong Environment Variables");
}

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// 2. ĐỌC NGÂN HÀNG TRI THỨC
const knowledgePath = path.join(__dirname, "raw.txt");

let knowledge;

try {
    knowledge = fs.readFileSync(knowledgePath, "utf8");

    console.log("Đã tải ngân hàng tri thức Thanh Tiên AI!");
    console.log("Dung lượng tư liệu:", knowledge.length, "ký tự");
} catch (error) {
    console.error("Không đọc được file tư liệu:", error.message);
    throw error;
}

// 3. API CHATBOT
app.post("/chat", async (req, res) => {
    try {
        const question = req.body.message;

        if (
            typeof question !== "string" ||
            !question.trim()
        ) {
            return res.status(400).json({
                reply: "Bạn hãy nhập câu hỏi nhé!"
            });
        }

        if (question.length > 3000) {
            return res.status(400).json({
                reply: "Câu hỏi quá dài. Bạn hãy rút gọn nhé!"
            });
        }

        console.log("Câu hỏi:", question);

        // 4. GỬI CẢ TƯ LIỆU VÀ CÂU HỎI CHO GEMINI
        const prompt = `
BẠN LÀ THANHTIENAI

Bạn là trợ lý AI chuyên hỗ trợ học sinh tìm hiểu
về nghề hoa giấy Thanh Tiên tại Huế.

NHIỆM VỤ:
Trả lời câu hỏi dựa trên ngân hàng tri thức
được cung cấp bên dưới.

NGUYÊN TẮC BẮT BUỘC:

1. Ưu tiên tuyệt đối thông tin trong ngân hàng tri thức.
2. Không tự bịa ra sự kiện, số liệu, tên nghệ nhân,
   địa danh, quy trình hoặc lịch sử.
3. Không tự bổ sung kiến thức bên ngoài để biến
   thông tin chưa được xác minh thành sự thật.
4. Nếu tài liệu không có câu trả lời, hãy nói:
   "Xin lỗi, hiện tại ngân hàng tư liệu Thanh Tiên AI
   chưa có đủ thông tin để trả lời chính xác câu hỏi này."
5. Nếu tài liệu có thông tin nhưng chưa đầy đủ,
   hãy nói rõ phần nào đã có và phần nào chưa có.
6. Nếu các tài liệu có thông tin khác nhau,
   hãy nêu rõ sự khác biệt, không tự chọn một bên.
7. Trả lời bằng tiếng Việt, thân thiện, dễ hiểu,
   phù hợp với học sinh.
8. Khi có thể, hãy ghi tên tài liệu làm căn cứ
   cho câu trả lời.

NGÂN HÀNG TRI THỨC THANH TIÊN:

${knowledge}

CÂU HỎI CỦA HỌC SINH:

${question}

Hãy đối chiếu tư liệu trước khi trả lời.
`;

        let response;
let attempts = 0;

while (attempts < 3) {
    try {
        response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: prompt
        });

        break;

    } catch (error) {
        attempts++;

        console.error("Gemini retry:", error.message);

        if (attempts >= 3) {
            throw error;
        }

        await new Promise(resolve => setTimeout(resolve, 2000));
    }
}

        res.json({
            reply: response.text ||
                "Xin lỗi, AI chưa tạo được câu trả lời."
        });

    } catch (error) {
        console.error("Lỗi Gemini:", error.message);

        res.status(500).json({
            reply: "Xin lỗi, trợ lý đang gặp sự cố. Bạn thử lại nhé!"
        });
    }
});

// 5. KIỂM TRA SERVER
app.get("/", (req, res) => {
    res.send("ThanhTienAI Server đang hoạt động 🌸");
});

app.get("/health", (req, res) => {
    res.json({
        status: "OK",
        knowledgeLoaded: Boolean(knowledge),
        knowledgeCharacters: knowledge.length
    });
});

// 6. KHỞI ĐỘNG SERVER
const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
    console.log("ThanhTienAI đang chạy tại cổng " + PORT);
});

server.on("error", (error) => {
    console.error("Lỗi server:", error.message);
});

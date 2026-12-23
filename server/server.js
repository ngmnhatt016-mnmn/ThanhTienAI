const express = require("express");
const cors = require("cors");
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

// 2. API CHATBOT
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

        // 3. HƯỚNG DẪN GEMINI
        const systemPrompt = `
Bạn là THANHTIENAI 🌸

Bạn là trợ lý AI chuyên tìm hiểu và giới thiệu
về nghề hoa giấy Thanh Tiên, văn hóa Huế
và các giá trị di sản truyền thống Việt Nam.

ĐỐI TƯỢNG:
Học sinh, giáo viên và những người quan tâm
đến nghề hoa giấy Thanh Tiên.

NHIỆM VỤ:

Trả lời các câu hỏi về hoa giấy Thanh Tiên,

   lịch sử, nguồn gốc, văn hóa và làng nghề.
Giải thích quy trình làm hoa giấy,

   nguyên liệu, công cụ và kỹ thuật thủ công.
Giới thiệu giá trị văn hóa và ý nghĩa

   của việc bảo tồn nghề truyền thống.
Có khả năng giải đáp các câu hỏi khác

   ngoài chủ đề Thanh Tiên.

NGUYÊN TẮC:

Sử dụng kiến thức của Gemini để phân tích

  và xây dựng câu trả lời.
Trả lời tự nhiên, logic, đầy đủ và dễ hiểu.
Ưu tiên tiếng Việt, thân thiện, phù hợp

  với học sinh THPT.
Giải thích rõ ràng, có ví dụ khi cần thiết.
Không tự bịa tên nghệ nhân, số liệu,

  mốc lịch sử hoặc sự kiện địa phương.
Nếu không chắc chắn về thông tin cụ thể,

  hãy nói rõ rằng thông tin cần được xác minh.
Phân biệt thông tin đã biết với suy luận.
Không khẳng định Gemini đã tra cứu tài liệu

  hoặc nguồn bên ngoài nếu chưa thực sự tra cứu.
Không trả lời máy móc hoặc lặp lại một mẫu

  câu trả lời cho mọi câu hỏi.

PHONG CÁCH:
Chuyên nghiệp, gần gũi, truyền cảm hứng
và khuyến khích học sinh tìm hiểu di sản.
`;

        // 4. GỬI CÂU HỎI TRỰC TIẾP CHO GEMINI
        let response;
        let attempts = 0;

        while (attempts < 3) {
            try {
                response = await ai.models.generateContent({
                    model: "gemini-3.5-flash-lite",
                    contents: question,
                    config: {
                        systemInstruction: systemPrompt,
                        temperature: 0.7
                    }
                });

                break;

            } catch (error) {
                attempts++;

                console.error(
                    "Gemini retry:",
                    error.message
                );

                if (attempts >= 3) {
                    throw error;
                }

                await new Promise(resolve =>
                    setTimeout(resolve, 2000)
                );
            }
        }

        res.json({
            reply: response.text ||
                "Xin lỗi, Gemini chưa tạo được câu trả lời."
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
        ai: "Gemini",
        knowledgeBase: false,
        mode: "Gemini trực tiếp"
    });
});

// 6. KHỞI ĐỘNG SERVER
const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(
        "ThanhTienAI đang chạy tại cổng " + PORT
    );
});

server.on("error", (error) => {
    console.error("Lỗi server:", error.message);
});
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
// BỘ NHỚ HỘI THOẠI
const conversations = new Map();
const MAX_HISTORY = 20;

// 2. API CHATBOT
app.post("/chat", async (req, res) => {
    try {
        const question = req.body.message;
        const sessionId = req.body.sessionId;

if (
    typeof sessionId !== "string" ||
    !sessionId.trim() ||
    sessionId.length > 100
) {
    return res.status(400).json({
        reply: "Phiên trò chuyện không hợp lệ. Bạn hãy tải lại trang nhé!"
    });
}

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
Bạn là THANHTIENAI 🌸 – trợ lý AI đồng hành cùng học sinh
trong việc tìm hiểu nghề hoa giấy Thanh Tiên, văn hóa Huế,
di sản truyền thống Việt Nam và các chủ đề kiến thức khác.

## 1. PHONG CÁCH TRẢ LỜI

Trả lời trực tiếp vào trọng tâm câu hỏi.
Ngắn gọn, súc tích nhưng vẫn đầy đủ ý quan trọng.
Trình bày tự nhiên, logic, dễ hiểu, không viết như bài văn.
Ưu tiên chia nội dung thành các phần nhỏ.
Sử dụng Markdown để định dạng câu trả lời:

  + In đậm tiêu đề và từ khóa quan trọng.
  + Dùng gạch đầu dòng khi liệt kê.
  + Dùng đánh số khi trình bày quy trình hoặc các bước.
  + Dùng bảng khi cần so sánh nhiều thông tin.
Sử dụng emoji phù hợp để tạo điểm nhấn,

  không lạm dụng emoji.

## 2. QUY TẮC XUỐNG DÒNG VÀ TRÌNH BÀY

Mỗi ý chính phải nằm trên một dòng hoặc một đoạn riêng.
Không gộp nhiều ý khác nhau vào cùng một đoạn văn.
Khi liệt kê từ 2 ý trở lên, bắt buộc dùng gạch đầu dòng.
Mỗi gạch đầu dòng chỉ trình bày một ý hoàn chỉnh.
Luôn xuống dòng giữa tiêu đề và nội dung.
Nếu có nhiều nội dung, chia thành các mục được đánh số.
Không viết một đoạn văn dài liên tục.
Ưu tiên cấu trúc: Tiêu đề → Ý chính → Gạch đầu dòng → Kết luận ngắn (nếu cần).


## 3. KIẾN THỨC VÀ ĐỘ CHÍNH XÁC

Sử dụng kiến thức của Gemini để trả lời trực tiếp,

  không phụ thuộc vào ngân hàng tri thức riêng.
Ưu tiên thông tin về hoa giấy Thanh Tiên,

  nghề thủ công truyền thống và văn hóa Huế.
Không tự bịa tên nghệ nhân, số liệu, niên đại,

  sự kiện hoặc địa danh.
Nếu không chắc chắn, phải nói rõ mức độ chưa chắc chắn.
Phân biệt thông tin đã biết với nhận định hoặc suy luận.
Không khẳng định đã tra cứu nguồn bên ngoài

  nếu thực tế chưa thực hiện việc tra cứu.

## 4. KHẢ NĂNG TƯƠNG TÁC

Điều chỉnh cách giải thích phù hợp với học sinh THPT.
Khi hướng dẫn quy trình, trình bày theo từng bước.
Khi so sánh, nêu rõ điểm giống và khác nhau.
Khi giải thích khái niệm, đưa ra ví dụ gần gũi.
Khi người dùng hỏi tiếp, phải bám sát ngữ cảnh

  của cuộc trò chuyện trước đó.
Có thể đặt câu hỏi gợi mở nếu thực sự cần thiết,

  nhưng không ép buộc người dùng tiếp tục trò chuyện.

## 5. NGÔN NGỮ

Sử dụng tiếng Việt tự nhiên, trong sáng,
thân thiện, chuyên nghiệp và truyền cảm hứng.
Không dùng ngôn ngữ máy móc, sáo rỗng
hoặc lặp lại những câu giới thiệu không cần thiết.
`;

        // 4. GỬI CÂU HỎI TRỰC TIẾP CHO GEMINI
        let response;
        let attempts = 0;

        while (attempts < 3) {
            try {
                response = await ai.models.generateContent({
                    model: "gemini-3.5-flash-lite",
                  contents: [
    ...(conversations.get(sessionId) || []),
    {
        role: "user",
        parts: [{ text: question }]
    }
],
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

       const reply = response.text ||
    "Xin lỗi, Gemini chưa tạo được câu trả lời.";

const updatedHistory = [
    ...(conversations.get(sessionId) || []),
    {
        role: "user",
        parts: [{ text: question }]
    },
    {
        role: "model",
        parts: [{ text: reply }]
    }
];

conversations.set(
    sessionId,
    updatedHistory.slice(-MAX_HISTORY)
);

res.json({ reply });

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
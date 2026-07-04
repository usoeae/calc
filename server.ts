import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Lazy initialization helper for GoogleGenAI
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is missing. Please set it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON 파서 활성화
  app.use(express.json());

  // 1. 제미나이 AI 코스 평론/평가 엔드포인트
  app.post("/api/gemini/course-review", async (req, res) => {
    try {
      const {
        cafes,
        travelMode,
        themePrompt,
        totalDistanceKm,
        totalDurationMin,
        totalStayDurationMin,
        totalCost,
      } = req.body;

      if (!cafes || !Array.isArray(cafes) || cafes.length === 0) {
        return res.status(400).json({ error: "코스에 등록된 카페가 없습니다." });
      }

      const ai = getAiClient();

      // 프롬프트 작성
      const cafeListDescription = cafes
        .map(
          (c, idx) =>
            `${idx + 1}. [${c.name}] (${c.dong} 위치) - 카테고리: ${c.category}, 대표메뉴: ${c.menu}, 평균 예산: ${c.price}원. 간단정보: ${c.description}`
        )
        .join("\n");

      const prompt = `
대한민국 전라남도 순천시의 최고 베테랑 로컬 여행 가이드이자 감성 커피 평론가인 페르소나를 가지고 아래 사용자의 순천 카페 투어 코스를 전문가적이고 위트 있게 분석 및 기획 평가해 주세요.

[사용자 코스 세부 정보]
- 테마/목적: ${themePrompt}
- 이동 수단: ${travelMode}
- 총 이동 거리: ${totalDistanceKm} km
- 총 이동 시간: 약 ${totalDurationMin} 분
- 총 카페 체류 시간: 약 ${totalStayDurationMin} 분
- 총 예상 음료 지출: ${totalCost.toLocaleString()} 원

[경유 카페 목록]
${cafeListDescription}

[작성 지침]
1. 친근하고 전문적인 한국어 가이드 말투로 작성해 주세요. (예: "~입니다", "~해 보세요!")
2. 선택한 카페들의 조화(전통 한옥, 현대식 로스터리, 낙안읍성 뷰, 와온해변 일몰 뷰 등)를 예리하게 짚어내고 칭찬해 주세요.
3. 이동 수단(${travelMode})과 이동 지표를 바탕으로 현실적인 꿀팁(예: "와온 선셋은 해질녘 시간을 맞춰야 합니다", "도보로 이동하기에는 동선이 조금 머니 대중교통이나 자전거를 고려하세요" 등)을 반드시 1개 이상 섞어 주세요.
4. 마지막 문장에는 이 코스에 대한 센스 있는 '코스 등급' (예: S-Tier 낭만 마스터, 빵지순례 장인 등)과 한줄평으로 마무리해 주세요.
5. 마크다운 기호를 과하게 쓰지 말고, 가독성 높은 짧은 2-3개의 문단으로 나누어 읽기 편하게 응답해 주세요. (250자 내외)
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          temperature: 0.8,
        },
      });

      const aiComment = response.text || "코스 분석 결과를 불러오지 못했습니다.";
      res.json({ aiComment });
    } catch (err: any) {
      console.error("Gemini API Error in backend:", err);
      res.status(500).json({
        error: "AI 코스 분석 도중 서버에서 오류가 발생했습니다.",
        details: err.message,
      });
    }
  });

  // 2. 개발 및 배포 환경 서빙 설정 (Vite 미들웨어 통합)
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Started in DEVELOPMENT mode with Vite Middleware.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Started in PRODUCTION mode serving static files from dist.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();

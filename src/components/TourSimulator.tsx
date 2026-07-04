import { useState } from "react";
import { Play, Sparkles, Trash2, ArrowUp, ArrowDown, HelpCircle, Loader2, RefreshCw } from "lucide-react";
import { Cafe, TourSimulationResult } from "../types";

interface TourSimulatorProps {
  tourRoute: Cafe[];
  onRemoveFromRoute: (cafeId: string) => void;
  onReorderRoute: (cafes: Cafe[]) => void;
}

// Haversine 공식 거리 계산 (단위: km, 도로 굴곡도 1.3배 반영)
function getHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // 지구 반경
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c * 1.3; // 도로 Winding Factor 반영
}

export default function TourSimulator({
  tourRoute,
  onRemoveFromRoute,
  onReorderRoute,
}: TourSimulatorProps) {
  const [travelMode, setTravelMode] = useState<"DRIVING" | "WALKING">("DRIVING");
  const [targetBudget, setTargetBudget] = useState<number>(30000);
  const [themePrompt, setThemePrompt] = useState("데이트 코스");
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [isLoadingAi, setIsLoadingAi] = useState(false);

  // 1. 코스 순서 변경 함수 (위/아래 이동)
  const moveStep = (index: number, direction: "UP" | "DOWN") => {
    const newRoute = [...tourRoute];
    const targetIndex = direction === "UP" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= tourRoute.length) return;

    // 스와이프 변경
    const temp = newRoute[index];
    newRoute[index] = newRoute[targetIndex];
    newRoute[targetIndex] = temp;

    onReorderRoute(newRoute);
  };

  // 2. 이동 지표 계산
  let totalDistanceKm = 0;
  for (let i = 0; i < tourRoute.length - 1; i++) {
    totalDistanceKm += getHaversineDistance(
      tourRoute[i].lat,
      tourRoute[i].lng,
      tourRoute[i + 1].lat,
      tourRoute[i + 1].lng
    );
  }

  // 속도 가설: 차량 30km/h, 도보 4.5km/h
  const speed = travelMode === "DRIVING" ? 30 : 4.5;
  const totalDurationMin = Math.round((totalDistanceKm / speed) * 60);
  const totalStayDurationMin = tourRoute.reduce((sum, c) => sum + c.simulationTime, 0);
  const totalCost = tourRoute.reduce((sum, c) => sum + c.avgPrice, 0);

  // 3. AI 제미나이 총평 호출
  const handleGenerateAiCourse = async () => {
    if (tourRoute.length === 0) return;
    setIsLoadingAi(true);
    setAiResult(null);

    try {
      const response = await fetch("/api/gemini/course-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cafes: tourRoute.map((c) => ({
            name: c.name,
            dong: c.dong,
            category: c.category,
            menu: c.recommendedMenu,
            description: c.description,
            price: c.avgPrice,
          })),
          travelMode: travelMode === "DRIVING" ? "차량" : "도보",
          themePrompt,
          totalDistanceKm: totalDistanceKm.toFixed(1),
          totalDurationMin,
          totalStayDurationMin,
          totalCost,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        setAiResult(data.aiComment);
      } else {
        setAiResult(`AI 분석 도중 문제가 발생했습니다: ${data.error || "서버 응답 오류"}`);
      }
    } catch (err) {
      console.error(err);
      setAiResult("서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setIsLoadingAi(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-4 h-full overflow-y-auto">
      {/* 1. 시뮬레이션 설정 영역 */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs flex flex-col gap-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h3 className="font-display font-bold text-slate-800 text-sm flex items-center gap-1.5">
            <span>⚙️ 시뮬레이션 제어판</span>
          </h3>
          <span className="text-[10px] bg-blue-50 text-blue-800 font-bold px-1.5 py-0.5 rounded border border-blue-100">
            실시간 연산중
          </span>
        </div>

        {/* 이동수단 토글 */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setTravelMode("DRIVING")}
            className={`py-1.5 text-xs font-semibold rounded-lg border transition-all flex items-center justify-center gap-1.5 ${
              travelMode === "DRIVING"
                ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                : "bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200"
            }`}
          >
            🚗 차량 (30km/h)
          </button>
          <button
            onClick={() => setTravelMode("WALKING")}
            className={`py-1.5 text-xs font-semibold rounded-lg border transition-all flex items-center justify-center gap-1.5 ${
              travelMode === "WALKING"
                ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                : "bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200"
            }`}
          >
            🚶 도보 (4.5km/h)
          </button>
        </div>

        {/* 타겟 예산 설정 */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-semibold text-slate-500 flex justify-between">
            <span>예산 상한치 설정</span>
            <span className="text-slate-800 font-bold">{targetBudget.toLocaleString()}원</span>
          </label>
          <input
            type="range"
            min="10000"
            max="100000"
            step="5000"
            value={targetBudget}
            onChange={(e) => setTargetBudget(Number(e.target.value))}
            className="w-full accent-blue-600 cursor-pointer h-1 bg-slate-100 rounded-lg appearance-none"
          />
        </div>
      </div>

      {/* 2. 경유지 흐름 및 코스 빌더 */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs flex flex-col gap-3">
        <h3 className="font-display font-bold text-slate-800 text-sm border-b border-slate-100 pb-2">
          🗺️ 여행 경로 빌더 ({tourRoute.length}개 선택됨)
        </h3>

        {tourRoute.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <HelpCircle className="mx-auto text-slate-300 mb-1.5" size={24} />
            <p className="text-xs font-semibold">선택한 경유지가 없습니다</p>
            <p className="text-[10px] mt-0.5">왼쪽의 카페 리스트에서 원하는 경유지를 추가해 보세요!</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto pr-1">
            {tourRoute.map((cafe, index) => (
              <div
                key={cafe.id}
                className="flex items-center gap-2 p-2 bg-slate-50 hover:bg-slate-100/50 rounded-lg border border-slate-200/40 transition-colors text-xs"
              >
                {/* 순서 라벨 */}
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                  {index + 1}
                </span>

                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-800 truncate">{cafe.name}</p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {cafe.category} · {cafe.avgPrice.toLocaleString()}원
                  </p>
                </div>

                {/* 제어 버튼 */}
                <div className="flex items-center gap-0.5">
                  <button
                    onClick={() => moveStep(index, "UP")}
                    disabled={index === 0}
                    className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30 disabled:pointer-events-none hover:bg-white rounded transition-colors"
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    onClick={() => moveStep(index, "DOWN")}
                    disabled={index === tourRoute.length - 1}
                    className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30 disabled:pointer-events-none hover:bg-white rounded transition-colors"
                  >
                    <ArrowDown size={12} />
                  </button>
                  <button
                    onClick={() => onRemoveFromRoute(cafe.id)}
                    className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. 시뮬레이션 상세 결과 */}
      {tourRoute.length > 0 && (
        <div className="bg-slate-900 text-slate-100 rounded-xl p-4 shadow-md flex flex-col gap-3.5 border border-slate-800">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs font-mono tracking-wider font-semibold text-blue-400">
              📊 SIMULATION METRICS
            </span>
            <span className="text-[10px] text-slate-400 font-semibold">
              {travelMode === "DRIVING" ? "차량 이동" : "도보 이동"} 기준
            </span>
          </div>

          <div className="grid grid-cols-2 gap-y-3.5 gap-x-2">
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400 font-medium">총 이동 거리</span>
              <span className="text-lg font-display font-bold text-blue-300">
                {totalDistanceKm.toFixed(1)} km
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400 font-medium">총 이동 시간</span>
              <span className="text-lg font-display font-bold text-blue-300">
                약 {totalDurationMin}분
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400 font-medium">카페 총 체류 시간</span>
              <span className="text-lg font-display font-bold text-white">
                약 {(totalStayDurationMin / 60).toFixed(1)}시간
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400 font-medium">예상 음료 지출</span>
              <span className={`text-lg font-display font-bold ${
                totalCost > targetBudget ? "text-rose-400" : "text-green-400"
              }`}>
                {totalCost.toLocaleString()}원
                <span className="text-[9px] block text-slate-400 font-normal">
                  목표대비 {totalCost > targetBudget ? `+${(totalCost - targetBudget).toLocaleString()}원 초과` : "안정권"}
                </span>
              </span>
            </div>
          </div>

          {/* AI 제미나이 가이드 호출 */}
          <div className="border-t border-slate-800 pt-3.5 mt-1 flex flex-col gap-2.5">
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-semibold text-slate-400">코스 테마:</span>
              <select
                value={themePrompt}
                onChange={(e) => setThemePrompt(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded text-[11px] px-2 py-0.5 text-white font-medium focus:ring-1 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
              >
                <option value="연인과의 낭만 데이트 코스">💖 연인과 낭만 데이트</option>
                <option value="인스타 감성 샷 무한 생성 코스">📸 인스타 감성샷 생성</option>
                <option value="진정한 커피 애호가를 위한 깊은 맛 코스">☕ 진정한 커피 애호가</option>
                <option value="식도락 빵순이를 위한 빵지순례">🍞 식도락 빵지순례</option>
                <option value="혼자서 생각하기 좋은 조용한 힐링 코스">🌿 나홀로 힐링 사색</option>
              </select>
            </div>

            <button
              onClick={handleGenerateAiCourse}
              disabled={isLoadingAi || tourRoute.length === 0}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white font-semibold py-2 rounded-lg text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-[0.98] cursor-pointer"
            >
              {isLoadingAi ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>제미나이가 여행코스 분석 중...</span>
                </>
              ) : (
                <>
                  <Sparkles size={13} className="text-teal-200" />
                  <span>AI 제미나이 코스 평론 듣기</span>
                </>
              )}
            </button>

            {aiResult && (
              <div className="bg-slate-800/80 border border-slate-700/60 p-3 rounded-lg text-slate-200 text-xs leading-relaxed animate-fadeIn relative">
                <span className="absolute top-2.5 right-2.5 text-[9px] font-mono font-bold text-blue-400 flex items-center gap-0.5">
                  <Sparkles size={8} /> GEMINI AI
                </span>
                <p className="font-semibold text-slate-300 border-b border-slate-700 pb-1 mb-1.5 flex items-center gap-1">
                  💡 코스 심층 총평
                </p>
                <p className="whitespace-pre-line text-slate-300">{aiResult}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

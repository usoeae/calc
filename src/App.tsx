import { useState } from "react";
import { Coffee, MapPin, Sparkles, Navigation, ListFilter, HelpCircle, FilePlus2, Compass, RotateCcw } from "lucide-react";
import { Cafe } from "./types";
import { DEFAULT_CAFES } from "./data/defaultCafes";
import MapView from "./components/MapView";
import DongSelector from "./components/DongSelector";
import FileUploader from "./components/FileUploader";
import CafeList from "./components/CafeList";
import TourSimulator from "./components/TourSimulator";

export default function App() {
  const [allCafes, setAllCafes] = useState<Cafe[]>(DEFAULT_CAFES);
  const [selectedCafe, setSelectedCafe] = useState<Cafe | null>(null);
  const [selectedDong, setSelectedDong] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number; level: number } | null>(null);
  const [tourRoute, setTourRoute] = useState<Cafe[]>([]);
  const [activeTab, setActiveTab] = useState<"SEARCH" | "SIMULATOR">("SEARCH");

  // 1. 카페 파싱(업로드) 처리
  const handleCafesParsed = (newCafes: Cafe[]) => {
    // 기존 데이터에 업로드 데이터 추가 (이름 중복 방지)
    setAllCafes((prev) => {
      const existingNames = new Set(prev.map((c) => c.name));
      const filteredNew = newCafes.filter((c) => !existingNames.has(c.name));
      return [...prev, ...filteredNew];
    });
    // 업로드 직후 첫 번째 새로운 카페로 맵 초점 이동
    if (newCafes.length > 0) {
      setSelectedCafe(newCafes[0]);
      setMapCenter({ lat: newCafes[0].lat, lng: newCafes[0].lng, level: 14 });
    }
  };

  // 2. 동 필터 처리
  const handleSelectDong = (dong: string | null, center: any | null) => {
    setSelectedDong(dong);
    if (center) {
      setMapCenter(center);
    } else {
      // 전체보기 시 순천시청 원위치
      setMapCenter({ lat: 34.9506, lng: 127.4870, level: 12 });
    }
    setSelectedCafe(null);
  };

  // 3. 코스 추가 및 삭제
  const handleAddToRoute = (cafe: Cafe) => {
    if (tourRoute.some((c) => c.id === cafe.id)) return; // 중복 추가 방지
    setTourRoute((prev) => [...prev, cafe]);
  };

  const handleRemoveFromRoute = (cafeId: string) => {
    setTourRoute((prev) => prev.filter((c) => c.id !== cafeId));
  };

  const handleReorderRoute = (newRoute: Cafe[]) => {
    setTourRoute(newRoute);
  };

  // 4. 시뮬레이션 상태 전체 초기화
  const handleResetSimulation = () => {
    if (confirm("모든 시뮬레이션 경로와 커스텀 업로드 카페 목록을 초기화하고 기본 세팅으로 돌아가시겠습니까?")) {
      setAllCafes(DEFAULT_CAFES);
      setSelectedCafe(null);
      setSelectedDong(null);
      setMapCenter({ lat: 34.9506, lng: 127.4870, level: 12 });
      setTourRoute([]);
      setActiveTab("SEARCH");
    }
  };

  // 현재 필터된 카페 목록 (동 단위 반영)
  const filteredCafes = allCafes.filter((c) => {
    return !selectedDong || c.dong === selectedDong;
  });

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-50 font-sans overflow-hidden">
      {/* GORGEOUS TOP APP BAR */}
      <header className="bg-white text-slate-800 px-6 py-3.5 flex items-center justify-between border-b border-slate-200 shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shrink-0 shadow-sm">
            <Coffee size={18} />
          </div>
          <div>
            <h1 className="font-display font-bold text-base tracking-tight flex items-center gap-1.5 text-slate-900">
              순천시 카페 <span className="text-blue-600">시뮬레이터</span> <span className="text-xs text-slate-500 font-mono font-medium bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">v2.0 Beta</span>
            </h1>
            <p className="text-[10px] text-slate-500 font-medium">
              Suncheon Cafe Tourism Planner & Server-side Gemini AI Route Reviewer
            </p>
          </div>
        </div>

        {/* 컨트롤 메뉴 */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleResetSimulation}
            className="flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
          >
            <RotateCcw size={12} />
            <span>시뮬레이터 전체 리셋</span>
          </button>
          
          <div className="hidden md:flex items-center bg-slate-100 rounded-full px-4 py-1.5 gap-2 border border-slate-200/50">
            <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-xs font-semibold text-slate-600 uppercase font-mono">AI Engine Online</span>
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT (SIDEBAR 5 cols vs MAP 7 cols) */}
      <main className="flex-1 flex overflow-hidden">
        {/* LEFT SIDE PANEL (40% width in lg) */}
        <div className="w-full md:w-[420px] lg:w-[450px] bg-white border-r border-slate-200/80 flex flex-col shadow-lg shrink-0 z-10 overflow-hidden">
          {/* 탭 네비게이션 */}
          <div className="flex border-b border-slate-200 shrink-0 bg-slate-50">
            <button
              onClick={() => setActiveTab("SEARCH")}
              className={`flex-1 py-3 text-xs font-bold transition-all flex items-center justify-center gap-1.5 border-b-2 cursor-pointer ${
                activeTab === "SEARCH"
                  ? "border-blue-600 text-blue-600 bg-white"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Compass size={14} />
              <span>관광 카페 검색</span>
            </button>
            <button
              onClick={() => setActiveTab("SIMULATOR")}
              className={`flex-1 py-3 text-xs font-bold transition-all flex items-center justify-center gap-1.5 border-b-2 relative cursor-pointer ${
                activeTab === "SIMULATOR"
                  ? "border-blue-600 text-blue-600 bg-white"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Navigation size={14} />
              <span>경로 시뮬레이터</span>
              {tourRoute.length > 0 && (
                <span className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center animate-bounce">
                  {tourRoute.length}
                </span>
              )}
            </button>
          </div>

          {/* 탭 콘텐츠 슬라이더 */}
          <div className="flex-1 overflow-hidden flex flex-col">
            {activeTab === "SEARCH" ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* 1. 동 필터 패널 */}
                <div className="p-3 bg-slate-50/50 border-b border-slate-100 flex flex-col gap-3">
                  <DongSelector
                    selectedDong={selectedDong}
                    onSelectDong={handleSelectDong}
                  />
                  <FileUploader onCafesParsed={handleCafesParsed} />
                </div>

                {/* 2. 카페 결과 리스트 */}
                <div className="flex-1 overflow-hidden">
                  <CafeList
                    cafes={filteredCafes}
                    selectedCafe={selectedCafe}
                    onSelectCafe={(c) => {
                      setSelectedCafe(c);
                      if (c) setMapCenter({ lat: c.lat, lng: c.lng, level: 14 });
                    }}
                    tourRoute={tourRoute}
                    onAddToRoute={handleAddToRoute}
                    onRemoveFromRoute={handleRemoveFromRoute}
                  />
                </div>
              </div>
            ) : (
              <TourSimulator
                tourRoute={tourRoute}
                onRemoveFromRoute={handleRemoveFromRoute}
                onReorderRoute={handleReorderRoute}
              />
            )}
          </div>
        </div>

        {/* RIGHT FULL-SCREEN MAP PANEL */}
        <div className="flex-1 h-full relative bg-slate-100 overflow-hidden">
          <MapView
            filteredCafes={filteredCafes}
            selectedCafe={selectedCafe}
            onSelectCafe={(c) => {
              setSelectedCafe(c);
              // 만약 맵에서 마커 클릭했는데 검색 탭이 아닐 경우 탭 이동을 유도하되 모달을 띄워도 좋음
            }}
            mapCenter={mapCenter}
            tourRoute={tourRoute}
          />

          {/* FLOATING SELECTED CAFE CARD */}
          {selectedCafe && (
            <div className="absolute bottom-6 left-6 right-6 md:right-auto md:w-96 bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-2xl shadow-xl p-4 z-500 animate-slideUp">
              <div className="flex justify-between items-start mb-2.5">
                <span className="text-[9px] font-mono font-bold tracking-wider uppercase px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-100">
                  {selectedCafe.category}
                </span>
                <button
                  onClick={() => setSelectedCafe(null)}
                  className="text-slate-400 hover:text-slate-600 font-semibold text-xs cursor-pointer"
                >
                  ✕ 닫기
                </button>
              </div>

              <div className="flex gap-3">
                {selectedCafe.photo && (
                  <img
                    src={selectedCafe.photo}
                    alt={selectedCafe.name}
                    className="w-20 h-20 rounded-lg object-cover shadow-2xs"
                    referrerPolicy="no-referrer"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-bold text-slate-800 text-sm truncate">
                    {selectedCafe.name}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] text-amber-500 font-bold">
                    <span>⭐ {selectedCafe.rating.toFixed(1)}</span>
                    <span className="text-slate-400 font-medium">({selectedCafe.reviewsCount}평)</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 truncate">
                    📍 {selectedCafe.roadAddress}
                  </p>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 mt-3 line-clamp-2 leading-relaxed bg-slate-50 p-2 rounded-lg border border-slate-100">
                {selectedCafe.description}
              </p>

              <div className="flex items-center justify-between gap-2 mt-3.5 pt-2 border-t border-slate-100 text-xs">
                <div>
                  <span className="text-[9px] text-slate-400 block">시그니처 메뉴</span>
                  <span className="font-bold text-slate-700">{selectedCafe.recommendedMenu}</span>
                </div>
                
                {tourRoute.some((c) => c.id === selectedCafe.id) ? (
                  <button
                    onClick={() => handleRemoveFromRoute(selectedCafe.id)}
                    className="bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    🗑️ 제거
                  </button>
                ) : (
                  <button
                    onClick={() => handleAddToRoute(selectedCafe)}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 shadow-sm shadow-blue-700/20 active:scale-95 transition-all cursor-pointer"
                  >
                    ➕ 코스 추가
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

import { useState } from "react";
import { Search, MapPin, Tag, Star, Plus, Check, Trash2, ArrowUpDown } from "lucide-react";
import { Cafe } from "../types";

interface CafeListProps {
  cafes: Cafe[];
  selectedCafe: Cafe | null;
  onSelectCafe: (cafe: Cafe | null) => void;
  tourRoute: Cafe[];
  onAddToRoute: (cafe: Cafe) => void;
  onRemoveFromRoute: (cafeId: string) => void;
}

const CATEGORIES = [
  "전체", "감성카페", "정원/그린 뷰", "한옥/전통", "베이커리", "오션/일몰 뷰", "로스터리"
];

type SortType = "rating" | "reviews" | "price";

export default function CafeList({
  cafes,
  selectedCafe,
  onSelectCafe,
  tourRoute,
  onAddToRoute,
  onRemoveFromRoute,
}: CafeListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("전체");
  const [sortBy, setSortBy] = useState<SortType>("rating");

  // 필터링 및 정렬 처리
  const filteredCafes = cafes
    .filter((cafe) => {
      const matchesSearch =
        cafe.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cafe.roadAddress.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cafe.recommendedMenu.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cafe.dong.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory =
        selectedCategory === "전체" || cafe.category === selectedCategory;

      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "reviews") return b.reviewsCount - a.reviewsCount;
      if (sortBy === "price") return a.avgPrice - b.avgPrice;
      return 0;
    });

  const getRouteIndex = (cafeId: string) => {
    return tourRoute.findIndex((c) => c.id === cafeId);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50/50">
      {/* 1. 검색 및 필터 패널 */}
      <div className="p-4 bg-white border-b border-slate-200/80 flex flex-col gap-3.5 shadow-2xs">
        {/* 검색 인풋 */}
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="카페명, 메뉴, 주소로 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-slate-50/50 focus:bg-white transition-all placeholder:text-slate-400"
          />
        </div>

        {/* 카테고리 스크롤 칩스 */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 -mx-2 px-2 scrollbar-none">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`text-[11px] px-3 py-1 font-semibold rounded-full shrink-0 border transition-all cursor-pointer ${
                selectedCategory === cat
                  ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                  : "bg-slate-50 hover:bg-slate-100 text-slate-500 border-slate-200/60"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* 정렬 셀렉터 */}
        <div className="flex items-center justify-between text-xs">
          <span className="text-[11px] text-slate-400 font-medium">
            검색 결과 <strong className="text-slate-700">{filteredCafes.length}개</strong>
          </span>
          <div className="flex items-center gap-2 bg-slate-50 px-2 py-1 rounded-lg border border-slate-200/40">
            <ArrowUpDown size={12} className="text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortType)}
              className="bg-transparent border-none text-[11px] font-semibold text-slate-600 focus:ring-0 focus:outline-hidden cursor-pointer"
            >
              <option value="rating">⭐️ 별점 높은 순</option>
              <option value="reviews">💬 리뷰 많은 순</option>
              <option value="price">💸 가격 낮은 순</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. 카페 리스트 */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
        {filteredCafes.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-200">
            <MapPin className="mx-auto text-slate-300 mb-2" size={28} />
            <p className="text-xs font-semibold text-slate-500">조건에 부합하는 카페가 없습니다</p>
            <p className="text-[10px] text-slate-400 mt-1">다른 검색어 혹은 필터를 이용해 보세요.</p>
          </div>
        ) : (
          filteredCafes.map((cafe) => {
            const isSelected = selectedCafe?.id === cafe.id;
            const routeIndex = getRouteIndex(cafe.id);
            const isInRoute = routeIndex !== -1;

            return (
              <div
                key={cafe.id}
                onClick={() => onSelectCafe(cafe)}
                className={`group bg-white border rounded-xl overflow-hidden cursor-pointer transition-all ${
                  isSelected
                    ? "border-blue-600 ring-2 ring-blue-600/10 shadow-md"
                    : "border-slate-200/80 hover:border-slate-300 hover:shadow-xs"
                }`}
              >
                <div className="flex p-3 gap-3">
                  {/* 카페 사진 */}
                  {cafe.photo && (
                    <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-slate-100 shrink-0 shadow-2xs">
                      <img
                        src={cafe.photo}
                        alt={cafe.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[8px] font-bold text-white bg-slate-900/85 backdrop-blur-3xs">
                        {cafe.category}
                      </span>
                    </div>
                  )}

                  {/* 카페 요약 정보 */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <h4 className="font-display font-bold text-slate-800 text-sm leading-tight group-hover:text-blue-600 transition-colors line-clamp-1">
                          {cafe.name}
                        </h4>
                        <div className="flex items-center gap-0.5 text-amber-500 text-xs shrink-0 font-bold">
                          <Star size={11} fill="currentColor" />
                          <span>{cafe.rating.toFixed(1)}</span>
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-0.5">
                        <MapPin size={10} />
                        <span className="line-clamp-1">{cafe.dong} · {cafe.roadAddress}</span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-2 pt-1.5 border-t border-slate-100/60">
                      <div className="flex flex-col">
                        <span className="text-[9px] text-slate-400 font-mono">시그니처</span>
                        <span className="text-[10px] text-slate-600 font-semibold truncate max-w-[120px]">
                          {cafe.recommendedMenu}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                        약 {cafe.avgPrice.toLocaleString()}원
                      </span>
                    </div>
                  </div>
                </div>

                {/* 하단 제어 바 (선택되었거나 호버 시 표시) */}
                <div className={`px-3 py-1.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold transition-all ${
                  isSelected ? "opacity-100 bg-blue-50/20" : "opacity-90"
                }`}>
                  <span className="text-slate-400 text-[10px]">
                    ⏱️ 체류 약 {cafe.simulationTime}분
                  </span>
                  
                  {isInRoute ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveFromRoute(cafe.id);
                      }}
                      className="flex items-center gap-1 text-rose-600 hover:text-rose-700 px-2 py-1 rounded bg-rose-50 border border-rose-200/50 hover:bg-rose-100/50 transition-colors"
                    >
                      <Trash2 size={11} />
                      <span>{routeIndex + 1}번 경유지 삭제</span>
                    </button>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddToRoute(cafe);
                      }}
                      className="flex items-center gap-1 text-blue-600 hover:text-white px-2.5 py-1 rounded-md bg-blue-50 hover:bg-blue-600 border border-blue-200/50 transition-all cursor-pointer"
                    >
                      <Plus size={11} />
                      <span>여행 코스 추가</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

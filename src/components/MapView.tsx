import { useEffect, useRef } from "react";
import L from "leaflet";
import { Cafe } from "../types";

interface MapViewProps {
  filteredCafes: Cafe[];
  selectedCafe: Cafe | null;
  onSelectCafe: (cafe: Cafe | null) => void;
  mapCenter: { lat: number; lng: number; level: number } | null;
  tourRoute: Cafe[];
}

// Cafe 카테고리별 마커 색상 정의
const getCategoryColor = (category: string) => {
  switch (category) {
    case "감성카페":
      return "#f43f5e"; // Rose
    case "정원/그린 뷰":
      return "#10b981"; // Emerald
    case "한옥/전통":
      return "#d97706"; // Amber
    case "베이커리":
      return "#f97316"; // Orange
    case "오션/일몰 뷰":
      return "#06b6d4"; // Cyan
    case "로스터리":
      return "#8b5cf6"; // Violet
    default:
      return "#0f766e"; // Teal
  }
};

// DivIcon을 이용한 세련된 SVG 마커 생성 함수
const createMarkerIcon = (cafe: Cafe, isSelected: boolean) => {
  const color = getCategoryColor(cafe.category);
  const size = isSelected ? 42 : 32;
  const innerSymbol = cafe.category === "베이커리" ? "🍞" : 
                      cafe.category === "한옥/전통" ? "⛩️" : 
                      cafe.category === "오션/일몰 뷰" ? "🌅" : 
                      cafe.category === "정원/그린 뷰" ? "🌿" : 
                      cafe.category === "로스터리" ? "☕" : "✨";

  const html = `
    <div class="relative flex items-center justify-center transition-transform duration-300 ${isSelected ? 'scale-110' : 'hover:scale-105'}" style="width: ${size}px; height: ${size}px;">
      <!-- 선택되었을 때만 맥동 애니메이션 링 -->
      ${isSelected ? `
        <div class="absolute inset-0 rounded-full bg-slate-900/10 animate-ping" style="animation-duration: 2s"></div>
        <div class="absolute -inset-1.5 rounded-full border-2 border-dashed border-blue-600 animate-spin" style="animation-duration: 10s"></div>
      ` : ""}
      <!-- 세련된 위치 핀 SVG -->
      <svg viewBox="0 0 24 24" class="w-full h-full drop-shadow-md" style="color: ${color}; filter: drop-shadow(0px 4px 6px rgba(0,0,0,0.15));">
        <path fill="currentColor" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
        <circle cx="12" cy="9" r="4.5" fill="#ffffff" />
      </svg>
      <!-- 중심 카테고리 아이콘 또는 이모지 -->
      <div class="absolute text-[10px] font-bold" style="top: ${isSelected ? '6px' : '4px'}; left: 50%; transform: translateX(-50%);">
        ${innerSymbol}
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: "custom-marker-icon",
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
  });
};

export default function MapView({
  filteredCafes,
  selectedCafe,
  onSelectCafe,
  mapCenter,
  tourRoute,
}: MapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const routeLayerGroupRef = useRef<L.LayerGroup | null>(null);

  // 1. 지도 인스턴스 초기화 (마운트 시 단 한 번 수행)
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // 순천시청 중심 좌표
    const defaultCenter: L.LatLngExpression = [34.9506, 127.4870];
    const map = L.map(mapContainerRef.current, {
      center: defaultCenter,
      zoom: 12,
      zoomControl: false, // 줌 컨트롤은 원하는 위치에 직접 배치하기 위해 기본 제공 비활성화
    });

    // 줌 버튼 우하단 배치
    L.control.zoom({ position: "bottomright" }).addTo(map);

    // OpenStreetMap 타일 레이어 추가
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> contributors',
    }).addTo(map);

    // 마커 및 경로용 독립 레이어 그룹 추가
    const markerLayer = L.layerGroup().addTo(map);
    const routeLayer = L.layerGroup().addTo(map);

    markerLayerGroupRef.current = markerLayer;
    routeLayerGroupRef.current = routeLayer;
    mapInstanceRef.current = map;

    // 언마운트 시 자원 정리 (메모리 누수 및 재초기화 방지)
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // 2. 필터 및 전체 카페 목록 변경 시 마커 생성
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markerLayer = markerLayerGroupRef.current;
    if (!map || !markerLayer) return;

    // 기존 마커 모두 제거
    markerLayer.clearLayers();

    filteredCafes.forEach((cafe) => {
      const isSelected = selectedCafe?.id === cafe.id;
      const marker = L.marker([cafe.lat, cafe.lng], {
        icon: createMarkerIcon(cafe, isSelected),
        zIndexOffset: isSelected ? 1000 : 0,
      });

      // 마커 클릭 이벤트 핸들러
      marker.on("click", () => {
        onSelectCafe(cafe);
        map.panTo([cafe.lat, cafe.lng]);
      });

      // 우아하고 화려한 마우스 호버 팝업 툴팁 추가
      const popupContent = `
        <div class="text-left w-64 overflow-hidden rounded-lg">
          ${cafe.photo ? `
            <div class="relative h-28 w-full overflow-hidden">
              <img src="${cafe.photo}" alt="${cafe.name}" class="w-full h-full object-cover transition-transform duration-500 hover:scale-105" referrerpolicy="no-referrer" />
              <span class="absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-semibold text-white bg-slate-900/80 backdrop-blur-sm">
                ${cafe.category}
              </span>
            </div>
          ` : ""}
          <div class="p-3">
            <h4 class="font-bold text-slate-800 text-sm leading-tight hover:text-blue-600 transition-colors">${cafe.name}</h4>
            <p class="text-xs text-slate-500 mt-1 line-clamp-1">📍 ${cafe.roadAddress}</p>
            <div class="flex items-center gap-2 mt-2">
              <span class="text-xs font-semibold text-amber-500">⭐ ${cafe.rating.toFixed(1)}</span>
              <span class="text-[11px] text-slate-400">(${cafe.reviewsCount})</span>
              <span class="text-[11px] font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded ml-auto">
                약 ${cafe.avgPrice.toLocaleString()}원
              </span>
            </div>
          </div>
        </div>
      `;

      marker.bindPopup(popupContent, {
        className: "custom-popup",
        closeButton: true,
        autoPan: false,
      });

      // 마우스 호버 시 팝업 열기/닫기
      marker.on("mouseover", (e) => {
        const m = e.target;
        m.openPopup();
      });
      
      // 마크 아웃일 때는 클릭 상태가 아닐 때만 닫기
      marker.on("mouseout", (e) => {
        if (!isSelected) {
          setTimeout(() => {
            if (e.target && !e.target.isPopupOpen()) {
              e.target.closePopup();
            }
          }, 3000);
        }
      });

      marker.addTo(markerLayer);
    });
  }, [filteredCafes, selectedCafe, onSelectCafe]);

  // 3. 여행 코스(경로) 구성 시 순서대로 연결하는 시뮬레이션 라인 그리기
  useEffect(() => {
    const map = mapInstanceRef.current;
    const routeLayer = routeLayerGroupRef.current;
    if (!map || !routeLayer) return;

    routeLayer.clearLayers();

    if (tourRoute.length < 2) return;

    const latlngs = tourRoute.map((c) => [c.lat, c.lng] as L.LatLngTuple);

    // 1) 배경 어두운 라인 (그림자 효과)
    L.polyline(latlngs, {
      color: "#0f172a",
      weight: 6,
      opacity: 0.15,
    }).addTo(routeLayer);

    // 2) 실제 활성 경로용 라인 (컬러풀한 점선)
    L.polyline(latlngs, {
      color: "#2563eb", // Blue 600
      weight: 4,
      opacity: 0.85,
      dashArray: "10, 8", // 점선 형식
    }).addTo(routeLayer);

    // 3) 각 경유지 숫자 라벨 추가
    tourRoute.forEach((cafe, index) => {
      const numberIcon = L.divIcon({
        html: `
          <div class="flex items-center justify-center w-6 h-6 rounded-full bg-slate-900 text-white text-[11px] font-bold border-2 border-white shadow-md animate-bounce" style="animation-delay: ${index * 150}ms">
            ${index + 1}
          </div>
        `,
        className: "route-number-marker",
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      L.marker([cafe.lat, cafe.lng], { icon: numberIcon, zIndexOffset: 2000 })
        .addTo(routeLayer);
    });

    // 경로가 전체 보이도록 지도 범위 조정
    const bounds = L.latLngBounds(latlngs);
    map.fitBounds(bounds, { padding: [50, 50] });
  }, [tourRoute]);

  // 4. 법정읍면동 선택 시 해당 위치로 부드럽게 이동 (flyTo 애니메이션)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapCenter) return;

    map.flyTo([mapCenter.lat, mapCenter.lng], mapCenter.level - 1, {
      animate: true,
      duration: 1.5,
    });
  }, [mapCenter]);

  // 5. 특정 카페 선택 시 해당 마커 활성화 및 패닝
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedCafe) return;

    map.setView([selectedCafe.lat, selectedCafe.lng], map.getZoom() < 14 ? 14 : map.getZoom());
  }, [selectedCafe]);

  return (
    <div className="relative w-full h-full shadow-inner rounded-xl overflow-hidden border border-slate-200">
      <div ref={mapContainerRef} className="w-full h-full z-0" />
      
      {/* 레이어 정보 패널 */}
      <div className="absolute top-4 left-4 z-10 bg-white/95 backdrop-blur-md px-3 py-2 rounded-lg border border-slate-200/80 shadow-md pointer-events-none text-xs flex flex-col gap-1.5 max-w-xs">
        <span className="font-bold text-slate-800 border-b border-slate-100 pb-1 flex items-center gap-1">
          🗺️ 범례 및 카테고리
        </span>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-slate-600 font-medium">
          <div className="flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#f43f5e" }}></span>
            <span>감성카페 🌸</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#10b981" }}></span>
            <span>정원 뷰 🌿</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#d97706" }}></span>
            <span>한옥/전통 ⛩️</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#f97316" }}></span>
            <span>베이커리 🍞</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#06b6d4" }}></span>
            <span>오션/일몰 🌅</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#8b5cf6" }}></span>
            <span>로스터리 ☕</span>
          </div>
        </div>
      </div>
    </div>
  );
}

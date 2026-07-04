export interface Cafe {
  id: string;
  name: string;
  dong: string;        // 법정읍면동명칭 (e.g., 조곡동)
  jibun: string;       // 번지
  roadName?: string;
  buildingNo?: string;
  lat: number;
  lng: number;
  zipcode?: string;
  roadAddress: string;
  jibunAddress: string;
  homepage?: string;
  phone?: string;
  hours?: string;
  photo?: string;
  category: "감성카페" | "정원/그린 뷰" | "한옥/전통" | "베이커리" | "오션/일몰 뷰" | "로스터리";
  description: string;
  recommendedMenu: string;
  avgPrice: number;    // 평균 가격 (시뮬레이션 예산 계산용)
  rating: number;      // 별점
  reviewsCount: number; // 리뷰 수
  simulationTime: number; // 시뮬레이션 체류 시간 (분)
}

export interface TourRoute {
  id: string;
  name: string;
  cafes: Cafe[];
  createdAt: string;
}

export interface TourSimulationResult {
  totalDistanceKm: number;    // 총 이동 거리
  totalDurationMin: number;   // 총 이동 시간 (도보/차량 기준)
  totalStayDurationMin: number; // 총 카페 체류 시간
  totalCost: number;          // 총 예상 비용 (음료 가격 합산)
  aiComment?: string;         // 제미나이가 작성해주는 코스 한줄평/분석
}

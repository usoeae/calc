import React, { useRef, useState } from "react";
import * as XLSX from "xlsx";
import Papa from "papaparse";
import { Upload, FileCode, CheckCircle2, AlertTriangle } from "lucide-react";
import { Cafe } from "../types";

interface FileUploaderProps {
  onCafesParsed: (cafes: Cafe[]) => void;
}

// 컬럼명 매핑 (엑셀 헤더 유연 흡수)
const COL_MAP: Record<string, keyof Cafe | string> = {
  "카페명": "name", "상호": "name", "상호명": "name", "이름": "name",
  "법정읍면동명칭": "dong", "읍면동": "dong", "법정동": "dong",
  "번지": "jibun",
  "도로명 이름": "roadName", "도로명": "roadName",
  "건물 번호": "buildingNo", "건물번호": "buildingNo",
  "위도": "lat", "lat": "lat", "latitude": "lat",
  "경도": "lng", "lng": "lng", "lon": "lng", "longitude": "lng",
  "우편번호": "zipcode",
  "도로명주소": "roadAddress", "도로명전체주소": "roadAddress",
  "지번주소": "jibunAddress", "지번전체주소": "jibunAddress",
  "홈페이지": "homepage", "url": "homepage", "인스타": "homepage",
  "전화번호": "phone", "tel": "phone",
  "운영시간": "hours", "영업시간": "hours",
  "사진": "photo", "photo": "photo", "이미지": "photo"
};

const CATEGORIES: ("감성카페" | "정원/그린 뷰" | "한옥/전통" | "베이커리" | "오션/일몰 뷰" | "로스터리")[] = [
  "감성카페", "정원/그린 뷰", "한옥/전통", "베이커리", "오션/일몰 뷰", "로스터리"
];

const CAFE_PLACEHOLDER_PHOTOS = [
  "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=600&auto=format&fit=crop"
];

function normalize(rows: any[]): Cafe[] {
  return rows.map((r, index) => {
    const cafe: any = {
      id: `uploaded-${Date.now()}-${index}`
    };
    
    // 컬럼 매핑 처리
    for (const key of Object.keys(r)) {
      const trimmedKey = key.trim();
      const mapped = COL_MAP[trimmedKey];
      if (mapped) {
        cafe[mapped] = r[key];
      }
    }

    // 값 보정 및 타입 컨버팅
    cafe.lat = parseFloat(cafe.lat);
    cafe.lng = parseFloat(cafe.lng);

    // 기본값 설정 (값 누락 대비)
    if (!cafe.name) cafe.name = `미등록 카페 ${index + 1}`;
    if (!cafe.dong) {
      // 주소에서 동 이름 추출 시도
      const addressStr = cafe.roadAddress || cafe.jibunAddress || "";
      const dongMatch = addressStr.match(/([가-힣]+[동읍면])\b/);
      cafe.dong = dongMatch ? dongMatch[1] : "조곡동";
    }
    if (!cafe.jibunAddress) cafe.jibunAddress = cafe.roadAddress || "전라남도 순천시";
    if (!cafe.roadAddress) cafe.roadAddress = cafe.jibunAddress || "전라남도 순천시";
    
    // 카테고리 랜덤 배정 혹은 기본값
    if (!cafe.category || !CATEGORIES.includes(cafe.category)) {
      cafe.category = CATEGORIES[index % CATEGORIES.length];
    }
    
    if (!cafe.photo) {
      cafe.photo = CAFE_PLACEHOLDER_PHOTOS[index % CAFE_PLACEHOLDER_PHOTOS.length];
    }

    if (!cafe.description) {
      cafe.description = "시뮬레이터를 위해 사용자가 업로드한 신규 로컬 카페 정보입니다.";
    }

    if (!cafe.recommendedMenu) {
      cafe.recommendedMenu = "아메리카노, 에스프레소";
    }

    if (!cafe.avgPrice || isNaN(parseInt(cafe.avgPrice))) {
      cafe.avgPrice = 5500 + (index % 5) * 500;
    } else {
      cafe.avgPrice = parseInt(cafe.avgPrice);
    }

    if (!cafe.rating || isNaN(parseFloat(cafe.rating))) {
      cafe.rating = 4.0 + (index % 10) * 0.1;
    } else {
      cafe.rating = parseFloat(cafe.rating);
    }

    if (!cafe.reviewsCount || isNaN(parseInt(cafe.reviewsCount))) {
      cafe.reviewsCount = 10 + (index % 15) * 8;
    } else {
      cafe.reviewsCount = parseInt(cafe.reviewsCount);
    }

    if (!cafe.simulationTime || isNaN(parseInt(cafe.simulationTime))) {
      cafe.simulationTime = 60 + (index % 4) * 15;
    } else {
      cafe.simulationTime = parseInt(cafe.simulationTime);
    }

    return cafe as Cafe;
  }).filter((c) => !isNaN(c.lat) && !isNaN(c.lng));
}

export default function FileUploader({ onCafesParsed }: FileUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "success" | "error">("idle");
  const [successCount, setSuccessCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  const processFile = async (file: File) => {
    try {
      const ext = file.name.split(".").pop()?.toLowerCase();
      let parsedCafes: Cafe[] = [];

      if (ext === "csv") {
        await new Promise<void>((resolve, reject) => {
          Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: (res) => {
              parsedCafes = normalize(res.data as any[]);
              resolve();
            },
            error: (err) => reject(err),
          });
        });
      } else if (ext === "xlsx" || ext === "xls") {
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: "array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(ws);
        parsedCafes = normalize(jsonData);
      } else {
        throw new Error("지원하지 않는 파일 형식입니다. .csv 또는 .xlsx 파일을 업로드해주세요.");
      }

      if (parsedCafes.length === 0) {
        throw new Error("유효한 카페 정보(위도/경도가 올바른 데이터)를 찾을 수 없습니다.");
      }

      onCafesParsed(parsedCafes);
      setSuccessCount(parsedCafes.length);
      setUploadStatus("success");
      
      // 3초 후 초기화
      setTimeout(() => setUploadStatus("idle"), 4000);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "파일 분석 중 알 수 없는 오류가 발생했습니다.");
      setUploadStatus("error");
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await processFile(e.target.files[0]);
    }
  };

  return (
    <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-sm flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-bold text-slate-800 text-sm flex items-center gap-1.5">
          <span>📁 사용자 데이터 매핑</span>
        </h3>
        <span className="text-[10px] text-slate-400 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded font-mono">
          CSV / XLSX
        </span>
      </div>

      {uploadStatus === "idle" && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 ${
            isDragging
              ? "border-blue-500 bg-blue-50/50"
              : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/40"
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".csv, .xlsx, .xls"
            className="hidden"
          />
          <div className="p-2.5 rounded-full bg-slate-50 border border-slate-100 text-slate-400 shadow-2xs group-hover:scale-105 transition-transform">
            <Upload size={16} className="text-slate-500" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-700">
              드래그 앤 드롭 또는 파일 선택
            </p>
            <p className="text-[10px] text-slate-400 mt-1">
              "카페명", "위도", "경도" 컬럼 필수 포함
            </p>
          </div>
        </div>
      )}

      {uploadStatus === "success" && (
        <div className="border border-emerald-200 bg-emerald-50/50 rounded-xl p-4 flex items-start gap-2.5 animate-fadeIn">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-xs font-bold text-emerald-800">업로드 완료!</p>
            <p className="text-[11px] text-emerald-700 mt-1">
              <strong>{successCount}개</strong>의 카페 데이터가 시뮬레이터에 성공적으로 통합되었습니다.
            </p>
          </div>
        </div>
      )}

      {uploadStatus === "error" && (
        <div className="border border-rose-200 bg-rose-50/50 rounded-xl p-4 flex items-start gap-2.5 animate-fadeIn">
          <AlertTriangle size={18} className="text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-xs font-bold text-rose-800">오류가 발생했습니다</p>
            <p className="text-[11px] text-rose-700 mt-1 leading-relaxed">
              {errorMessage}
            </p>
            <button
              onClick={() => setUploadStatus("idle")}
              className="text-[10px] font-bold text-rose-800 underline mt-2 hover:text-rose-950"
            >
              다시 시도하기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

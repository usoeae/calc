import { useState } from "react";
import { SUNCHEON_DONG, DONG_CENTER } from "../lib/suncheonDong";

interface DongSelectorProps {
  selectedDong: string | null;
  onSelectDong: (dong: string | null, center: any | null) => void;
}

export default function DongSelector({ selectedDong, onSelectDong }: DongSelectorProps) {
  const [activeGroup, setActiveGroup] = useState<"ALL" | "RURAL" | "URBAN">("ALL");

  return (
    <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
        <h3 className="font-display font-bold text-slate-800 text-sm flex items-center gap-1.5">
          <span>📍 법정읍면동 필터</span>
          <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
            총 37개 구역
          </span>
        </h3>
        
        {/* 그룹 필터 버튼 */}
        <div className="flex gap-1 bg-slate-50 p-1 rounded-lg border border-slate-200/50">
          <button
            onClick={() => setActiveGroup("ALL")}
            className={`text-[11px] px-2 py-1 font-semibold rounded-md transition-all cursor-pointer ${
              activeGroup === "ALL"
                ? "bg-white text-slate-800 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            전체
          </button>
          <button
            onClick={() => setActiveGroup("URBAN")}
            className={`text-[11px] px-2 py-1 font-semibold rounded-md transition-all cursor-pointer ${
              activeGroup === "URBAN"
                ? "bg-white text-slate-800 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            시내동
          </button>
          <button
            onClick={() => setActiveGroup("RURAL")}
            className={`text-[11px] px-2 py-1 font-semibold rounded-md transition-all cursor-pointer ${
              activeGroup === "RURAL"
                ? "bg-white text-slate-800 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            읍면
          </button>
        </div>
      </div>

      {/* 전체보기 */}
      <div className="flex flex-col gap-2">
        <button
          onClick={() => onSelectDong(null, null)}
          className={`w-full py-2 px-3 rounded-md text-xs font-bold transition-all cursor-pointer ${
            !selectedDong
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-white border border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600"
          }`}
        >
          순천시 전체보기 🇰🇷
        </button>

        {/* 법정동 및 읍면 목록 */}
        <div className="grid grid-cols-3 gap-1.5 max-h-[140px] overflow-y-auto pr-1 mt-1">
          {/* 법정동 목록 */}
          {(activeGroup === "ALL" || activeGroup === "URBAN") &&
            SUNCHEON_DONG.법정동.map((d) => (
              <button
                key={d}
                onClick={() => onSelectDong(d, DONG_CENTER[d] || null)}
                className={`py-1.5 px-1.5 text-[10px] rounded truncate transition-all cursor-pointer ${
                  selectedDong === d
                    ? "bg-slate-100 border border-blue-400 text-blue-700 font-bold"
                    : "bg-white border border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600"
                }`}
              >
                {d}
              </button>
            ))}

          {/* 읍면 목록 */}
          {(activeGroup === "ALL" || activeGroup === "RURAL") &&
            [...SUNCHEON_DONG.읍, ...SUNCHEON_DONG.면].map((d) => (
              <button
                key={d}
                onClick={() => onSelectDong(d, DONG_CENTER[d] || null)}
                className={`py-1.5 px-1.5 text-[10px] rounded truncate transition-all cursor-pointer ${
                  selectedDong === d
                    ? "bg-slate-100 border border-blue-400 text-blue-700 font-bold"
                    : "bg-white border border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600"
                }`}
              >
                🌾 {d}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}

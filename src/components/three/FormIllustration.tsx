import React, { useId } from "react";
import type { ProductForm } from "@/lib/types";

interface FormIllustrationProps {
  form: ProductForm;
  accentColor?: string;
  brand?: string;
  name?: string;
  dosage?: string;
  requiresRx?: boolean;
}

export function FormIllustration({
  form,
  accentColor = "#0D9488",
  brand = "MEDAURA",
  name = "Formula",
  dosage = "",
  requiresRx = false,
}: FormIllustrationProps) {
  const uid = useId().replace(/:/g, "");
  const shortBrand = brand.split(" ")[0]?.toUpperCase() || "MED";
  const shortName =
    name.length > 14 ? `${name.slice(0, 12).trim()}…` : name;

  return (
    <div className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-slate-50 via-white to-teal-50/40 p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-50 transition-transform duration-500 group-hover:scale-110"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${accentColor}24 0%, transparent 65%)`,
        }}
      />

      {/* Soft contact shadow */}
      <div
        aria-hidden="true"
        className="absolute bottom-5 h-4 w-28 rounded-full opacity-30 blur-md transition-transform duration-500 group-hover:scale-110"
        style={{ backgroundColor: "#0B1F23" }}
      />

      <div className="relative z-10 transition-all duration-500 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.04]">
        {form === "capsule" && (
          <svg
            viewBox="0 0 180 140"
            className="h-32 w-40 drop-shadow-[0_14px_20px_rgba(11,31,35,0.16)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`capG-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                <stop offset="100%" stopColor={accentColor} stopOpacity="0.22" />
              </linearGradient>
              <linearGradient id={`capB-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={accentColor} />
                <stop offset="100%" stopColor="#0B1F23" stopOpacity="0.92" />
              </linearGradient>
            </defs>
            <g transform="rotate(-28 90 70)">
              {/* Lower solid half */}
              <rect x="42" y="42" width="54" height="56" rx="28" fill={`url(#capB-${uid})`} />
              <rect x="74" y="42" width="22" height="56" fill={`url(#capB-${uid})`} />
              {/* Clear upper half */}
              <rect x="88" y="42" width="52" height="56" rx="26" fill={`url(#capG-${uid})`} stroke="#CBD5E1" strokeWidth="1.2" />
              {/* Inner micro-spheres */}
              <circle cx="106" cy="60" r="6" fill={accentColor} opacity="0.88" />
              <circle cx="120" cy="70" r="5" fill="#FFFFFF" opacity="0.95" />
              <circle cx="108" cy="79" r="5.5" fill={accentColor} opacity="0.7" />
              <circle cx="126" cy="58" r="4" fill="#0F766E" opacity="0.7" />
              <circle cx="124" cy="82" r="4.5" fill={accentColor} opacity="0.85" />
              {/* Metallic waist ring */}
              <rect x="86" y="41" width="6" height="58" rx="3" fill="#E2E8F0" />
              {/* Specular highlight */}
              <path d="M58 52 L126 52" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.45" />
            </g>
          </svg>
        )}

        {form === "bottle" && (
          <svg
            viewBox="0 0 140 150"
            className="h-32 w-32 drop-shadow-[0_14px_20px_rgba(11,31,35,0.16)]"
            aria-hidden="true"
          >
            {/* Cap */}
            <rect x="46" y="12" width="48" height="22" rx="6" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" />
            <rect x="46" y="30" width="48" height="5" fill={accentColor} />
            {/* Neck */}
            <rect x="52" y="34" width="36" height="12" fill="#4A2E1A" />
            {/* Bottle Body */}
            <path d="M36 58 Q36 44 52 44 L88 44 Q104 44 104 58 L104 128 Q104 138 92 138 L48 138 Q36 138 36 128 Z" fill="#3B2516" />
            {/* Gloss reflection */}
            <rect x="43" y="54" width="8" height="74" rx="4" fill="#FFFFFF" opacity="0.16" />
            {/* Label */}
            <rect x="38" y="66" width="64" height="54" rx="3" fill="#FFFFFF" />
            <rect x="38" y="66" width="64" height="10" fill={accentColor} />
            <text x="70" y="88" fontSize="6.5" fontWeight="700" textAnchor="middle" fill={accentColor}>
              {shortBrand}
            </text>
            <text x="70" y="99" fontSize="7" fontWeight="800" textAnchor="middle" fill="#0B1F23">
              {shortName.slice(0, 11)}
            </text>
            <text x="70" y="111" fontSize="5.5" fontWeight="600" textAnchor="middle" fill="#64748B">
              {dosage.slice(0, 12)}
            </text>
          </svg>
        )}

        {form === "box" && (
          <svg
            viewBox="0 0 160 150"
            className="h-32 w-36 drop-shadow-[0_14px_20px_rgba(11,31,35,0.16)]"
            aria-hidden="true"
          >
            {/* 3D Side depth */}
            <polygon points="108,22 132,34 132,126 108,136" fill={accentColor} opacity="0.88" />
            {/* Top face */}
            <polygon points="32,22 56,14 132,34 108,22" fill="#E2E8F0" />
            {/* Front face */}
            <rect x="32" y="22" width="76" height="114" rx="4" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
            <rect x="32" y="22" width="76" height="22" fill={accentColor} />
            {/* White cross */}
            <rect x="44" y="27" width="4" height="12" fill="#FFFFFF" />
            <rect x="40" y="31" width="12" height="4" fill="#FFFFFF" />
            {requiresRx && (
              <>
                <rect x="82" y="26" width="20" height="12" rx="4" fill="#E11D48" />
                <text x="92" y="34.5" fontSize="7" fontWeight="800" textAnchor="middle" fill="#FFFFFF">Rx</text>
              </>
            )}
            <text x="42" y="62" fontSize="7" fontWeight="700" fill={accentColor}>
              {shortBrand}
            </text>
            <text x="42" y="76" fontSize="8.5" fontWeight="800" fill="#0B1F23">
              {shortName.slice(0, 11)}
            </text>
            <rect x="42" y="88" width="56" height="18" rx="5" fill="#F0FDFA" stroke={accentColor} strokeWidth="0.9" />
            <text x="70" y="100" fontSize="6" fontWeight="700" textAnchor="middle" fill="#0B1F23">
              {dosage.slice(0, 12) || "CLINICAL"}
            </text>
            <rect x="42" y="118" width="32" height="8" fill="#0B1F23" opacity="0.7" />
          </svg>
        )}

        {form === "dropper" && (
          <svg
            viewBox="0 0 140 150"
            className="h-32 w-32 drop-shadow-[0_14px_20px_rgba(11,31,35,0.16)]"
            aria-hidden="true"
          >
            {/* Rubber Bulb */}
            <path d="M60 28 C60 12 80 12 80 28 L80 42 L60 42 Z" fill="#0F172A" />
            {/* Collar */}
            <rect x="54" y="40" width="32" height="11" rx="3" fill="#E2E8F0" />
            {/* Glass body */}
            <path d="M40 68 Q40 52 56 52 L84 52 Q100 52 100 68 L100 126 Q100 136 88 136 L52 136 Q40 136 40 126 Z" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1.2" />
            {/* Inner liquid */}
            <rect x="43" y="84" width="54" height="48" rx="8" fill={accentColor} opacity="0.45" />
            {/* Label */}
            <rect x="41" y="76" width="58" height="44" rx="2" fill="#FFFFFF" opacity="0.96" />
            <rect x="41" y="76" width="58" height="7" fill={accentColor} />
            <text x="70" y="95" fontSize="6.5" fontWeight="800" textAnchor="middle" fill="#0B1F23">
              {shortName.slice(0, 10)}
            </text>
            <text x="70" y="108" fontSize="5.5" fontWeight="600" textAnchor="middle" fill={accentColor}>
              {dosage.slice(0, 12) || "SERUM"}
            </text>
            <rect x="47" y="59" width="5" height="62" rx="2.5" fill="#FFFFFF" opacity="0.65" />
          </svg>
        )}

        {form === "tube" && (
          <svg
            viewBox="0 0 140 150"
            className="h-32 w-32 drop-shadow-[0_14px_20px_rgba(11,31,35,0.16)]"
            aria-hidden="true"
          >
            {/* Crimp top */}
            <rect x="36" y="14" width="68" height="8" rx="2" fill="#CBD5E1" />
            {/* Tapered body */}
            <polygon points="38,22 102,22 90,114 50,114" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
            <polygon points="38,22 102,22 99,44 41,44" fill={accentColor} />
            {/* Cap */}
            <rect x="57" y="114" width="26" height="22" rx="4" fill={accentColor} />
            <text x="70" y="64" fontSize="6.5" fontWeight="700" textAnchor="middle" fill={accentColor}>
              {shortBrand}
            </text>
            <text x="70" y="79" fontSize="7.5" fontWeight="800" textAnchor="middle" fill="#0B1F23">
              {shortName.slice(0, 10)}
            </text>
            <rect x="52" y="90" width="36" height="12" rx="6" fill="#F0FDFA" />
            <text x="70" y="98.5" fontSize="5.2" fontWeight="700" textAnchor="middle" fill="#0F766E">
              {dosage.slice(0, 10) || "GEL"}
            </text>
          </svg>
        )}

        {form === "device" && (
          <svg
            viewBox="0 0 160 150"
            className="h-32 w-36 drop-shadow-[0_14px_20px_rgba(11,31,35,0.16)]"
            aria-hidden="true"
          >
            {/* Side grip band */}
            <rect x="34" y="68" width="92" height="24" rx="8" fill={accentColor} />
            {/* Outer chassis */}
            <rect x="40" y="18" width="80" height="114" rx="20" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            {/* OLED screen */}
            <rect x="52" y="34" width="56" height="44" rx="8" fill="#07161B" />
            <text x="60" y="54" fontSize="14" fontWeight="800" fill="#2DD4BF" fontFamily="monospace">
              98
            </text>
            <polyline
              points="56,67 68,67 73,58 78,72 83,63 90,67 104,67"
              fill="none"
              stroke="#5EEAD4"
              strokeWidth="2"
            />
            {/* Button */}
            <circle cx="80" cy="104" r="12" fill={accentColor} />
            <circle cx="80" cy="104" r="6" fill="#FFFFFF" opacity="0.45" />
          </svg>
        )}
      </div>

      {/* Subtle Rx pill */}
      {requiresRx && (
        <span className="absolute top-3 left-3 z-20 inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-rose-700 uppercase">
          Rx Required
        </span>
      )}
    </div>
  );
}

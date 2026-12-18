'use client'

import { useState, FormEvent, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  DollarSign,
  ShoppingBag,
  Package,
  Eye,
  Sun,
  Volume2,
  Truck,
  Sprout,
  Search,
  Calendar,
  TrendingUp,
  TrendingDown,
  Check,
  Loader2,
  Leaf,
  Play,
  X,
  LogOut,
  Star,
} from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { supabase } from "@/lib/supabase";
import { useI18nStore } from '@/stores/i18n-store';
import { useTeluguSpeech } from '@/hooks/useTeluguSpeech';
import PriceForecastCard from '@/components/modules/PriceForecastCard';
import FertilizerCalculator from '@/components/farmer/FertilizerCalculator';
import GovernmentSchemes from '@/components/farmer/GovernmentSchemes';
import FarmCreditScore from '@/components/farmer/FarmCreditScore';
import FarmerSalesRevenue from '@/components/farmer/FarmerSalesRevenue';
import { fetchFarmerReviewStats } from '@/lib/reviews';
import { isValidUuid } from '@/lib/utils';

// ---------------------------------------------------------------------------
// Static reference data (kept local so this file is fully self-contained)
// ---------------------------------------------------------------------------

type CropId = "tomato" | "paddy" | "groundnut" | "chilli" | "cotton" | "onion";

const AP_CROPS: { id: CropId; name: string; emoji: string }[] = [
  { id: "tomato", name: "Tomato", emoji: "🍅" },
  { id: "paddy", name: "Paddy", emoji: "🍚" },
  { id: "groundnut", name: "Groundnut", emoji: "🥜" },
  { id: "chilli", name: "Red Chilli", emoji: "🌶️" },
  { id: "cotton", name: "Cotton", emoji: "☁️" },
  { id: "onion", name: "Onion", emoji: "🧅" },
];

const AP_MANDIS_BY_CROP: Record<CropId, { mandi: string; min: number; max: number; trend: "up" | "down" }[]> = {
  tomato: [
    { mandi: "Madanapalle", min: 1080, max: 1490, trend: "up" },
    { mandi: "Nellore", min: 1010, max: 1420, trend: "up" },
    { mandi: "Kadapa", min: 990, max: 1380, trend: "up" },
    { mandi: "Guntur", min: 1040, max: 1460, trend: "up" },
    { mandi: "Tirupati", min: 1025, max: 1430, trend: "up" },
  ],
  paddy: [
    { mandi: "Madanapalle", min: 1750, max: 2030, trend: "down" },
    { mandi: "Nellore", min: 1720, max: 1995, trend: "down" },
    { mandi: "Kadapa", min: 1700, max: 1960, trend: "down" },
    { mandi: "Guntur", min: 1735, max: 2010, trend: "down" },
    { mandi: "Tirupati", min: 1745, max: 2025, trend: "down" },
  ],
  groundnut: [
    { mandi: "Madanapalle", min: 4880, max: 5650, trend: "up" },
    { mandi: "Nellore", min: 4920, max: 5700, trend: "up" },
    { mandi: "Kadapa", min: 4850, max: 5600, trend: "up" },
    { mandi: "Guntur", min: 4900, max: 5680, trend: "up" },
    { mandi: "Tirupati", min: 4870, max: 5620, trend: "up" },
  ],
  chilli: [
    { mandi: "Madanapalle", min: 8300, max: 9750, trend: "up" },
    { mandi: "Nellore", min: 8450, max: 9850, trend: "up" },
    { mandi: "Kadapa", min: 8200, max: 9600, trend: "up" },
    { mandi: "Guntur", min: 8380, max: 9780, trend: "up" },
    { mandi: "Tirupati", min: 8280, max: 9650, trend: "up" },
  ],
  cotton: [
    { mandi: "Madanapalle", min: 5380, max: 6100, trend: "down" },
    { mandi: "Nellore", min: 5350, max: 6050, trend: "down" },
    { mandi: "Kadapa", min: 5400, max: 6120, trend: "down" },
    { mandi: "Guntur", min: 5370, max: 6080, trend: "down" },
    { mandi: "Tirupati", min: 5360, max: 6090, trend: "down" },
  ],
  onion: [
    { mandi: "Madanapalle", min: 1260, max: 1650, trend: "up" },
    { mandi: "Nellore", min: 1290, max: 1680, trend: "up" },
    { mandi: "Kadapa", min: 1240, max: 1620, trend: "up" },
    { mandi: "Guntur", min: 1275, max: 1665, trend: "up" },
    { mandi: "Tirupati", min: 1255, max: 1640, trend: "up" },
  ],
};

const VEHICLE_OPTIONS = [
  { id: "auto", label: "Auto / 3-Wheeler", capacityTons: 0.5, baseFare: 50, perKm: 6 },
  { id: "tata-ace", label: "Tata Ace / Pickup", capacityTons: 2.5, baseFare: 150, perKm: 14 },
  { id: "truck10", label: "10-Ton Truck", capacityTons: 10, baseFare: 700, perKm: 22 },
];

const CROP_HEALTH_SAMPLES = [
  { cropId: "tomato", cropName: "Tomato", sampleLabel: "Tomato leaf — underside, mild spots" },
  { cropId: "paddy", cropName: "Paddy", sampleLabel: "Paddy leaf — tip drying with lesions" },
  { cropId: "cotton", cropName: "Cotton", sampleLabel: "Cotton leaf — curling and yellowing" },
];

const DIAGNOSIS_BY_CROP: Record<string, { diseaseName: string; confidence: number; chemicalName: string; chemicalDosage: string; organicName: string; organicDosage: string; note: string }> = {
  tomato: {
    diseaseName: "Tomato Early Blight (Alternaria)",
    confidence: 94,
    chemicalName: "Mancozeb 75% WP + Copper Oxychloride 30% WP",
    chemicalDosage: "2.5 g Mancozeb + 1 g Copper Oxychloride per litre of water",
    organicName: "Panchagavya 3% spray, evening application",
    organicDosage: "300 ml Panchagavya in 10 litres of water",
    note: "Prune the lowest infected leaves and remove them from the field.",
  },
  paddy: {
    diseaseName: "Paddy Blast (Magnaporthe)",
    confidence: 91,
    chemicalName: "Tricyclazole 75% WP",
    chemicalDosage: "1 g per litre of water",
    organicName: "Seedling dip in 3% COC (Carbendazim + Oxathirdin) then FYM application",
    organicDosage: "2.5 kg well-rotten FYM per sq m",
    note: "Keep irrigation shallow in affected patches and drain waterlogged zones immediately.",
  },
  cotton: {
    diseaseName: "Cotton Leaf Curl (whitefly-borne)",
    confidence: 88,
    chemicalName: "Imidacloprid 17.8% SL",
    chemicalDosage: "0.3 ml per litre of water",
    organicName: "Yellow sticky traps + neem oil 3% spray on alternate days",
    organicDosage: "30 ml neem oil + 1 ml Tween in 1 litre of water",
    note: "Remove whitefly-heavy zones manually before spraying.",
  },
};

const REGION_WEATHER = {
  location: "Tirupati / Chittoor Region",
  temperatureCelsius: 32,
  humidityPercent: 61,
  rainChancePercent: 28,
  windKph: 12,
  condition: "clear" as const,
};

const REGION_ADVISORY = [
  { label: "Today", summary: "Clear and hot. Good time for harvesting perishables early morning. Avoid field work after 12:00 to reduce heat stress on team and plants.", icon: "sun" as const },
  { label: "Tomorrow", summary: "Increasing heat with low cloud build-up. Watch for blossom drop in tomato; provide light shade netting where possible.", icon: "sun" as const },
  { label: "Day 3", summary: "Chance of brief afternoon showers near 28%. If rain occurs, delay pesticide sprays and harvest leafy greens before noon.", icon: "rain" as const },
];

// ---------------------------------------------------------------------------
// Small internal helpers (no external UI library imports)
// ---------------------------------------------------------------------------

function Rupee(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value).replace("₹", "₹ ");
}

function TrendBadge({ trend }: { trend: "up" | "down" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
        trend === "up" ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200" : "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200"
      }`}
    >
      {trend === "up" ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {trend === "up" ? "Up" : "Down"}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Module 1 — Mandi Market Rates
// ---------------------------------------------------------------------------

function MandiMarketRates({ lang }: { lang: 'en' | 'te' }) {
  const [query, setQuery] = useState("");
  const filteredCrops = (Array.isArray(AP_CROPS) ? AP_CROPS : []).filter((crop) =>
    crop.name.toLowerCase().includes(query.toLowerCase().trim())
  );
  const activeCropIds = new Set((Array.isArray(filteredCrops) ? filteredCrops : []).map((c) => c.id));
  const activeRows = AP_CROPS.flatMap((crop) =>
    activeCropIds.has(crop.id)
      ? AP_MANDIS_BY_CROP[crop.id].map((row) => ({ ...row, cropId: crop.id, cropName: crop.name }))
      : []
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <span className="inline-flex items-center justify-center rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-700 text-xs font-semibold ring-1 ring-inset ring-emerald-200">
              {lang === 'te' ? 'ఏపీ మండిస్' : 'AP Mandis'}
            </span>
            {lang === 'te' ? 'మండి మార్కెట్ ధరలు' : 'Mandi Market Rates'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'te' ? 'సజీవ ఏపీ మండి ధరలు — ప్రతి క్వింటాల్ (₹/Qtl)' : 'Live AP mandi rates — figure per quintal (₹/Qtl)'}
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search commodity…"
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 py-2 text-sm text-slate-800 placeholder:text-slate-400 ring-1 ring-inset ring-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(Array.isArray(AP_CROPS) ? AP_CROPS : []).map((crop) => {
          const active = (Array.isArray(filteredCrops) ? filteredCrops : []).some((c) => c.id === crop.id);
          return (
            <button
              key={crop.id}
              type="button"
              onClick={() => {
                const next = query;
                const needle = crop.name.toLowerCase();
                setQuery(next.includes(needle) && next.trim().toLowerCase() === needle ? "" : next + (next ? " " : "") + crop.name);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "bg-emerald-700 text-white ring-1 ring-inset ring-emerald-800"
                  : "bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {crop.emoji && <span aria-hidden="true">{crop.emoji}</span>}
              {crop.name}
            </button>
          );
        })}
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white ring-1 ring-inset ring-slate-200">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Commodity</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Mandi</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Min (₹/Qtl)</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Max (₹/Qtl)</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Trend</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600 text-right">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(Array.isArray(activeRows) ? activeRows.length : 0) === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                  No commodities match your search.
                </td>
              </tr>
            ) : (
              (Array.isArray(activeRows) ? activeRows : []).map((row) => (
                <tr key={`${row.cropId}-${row.mandi}`} className="hover:bg-emerald-50/40 transition-colors">
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-800">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-emerald-100 text-emerald-700 text-xs font-semibold ring-1 ring-inset ring-emerald-200">
                        {row.cropName.charAt(0)}
                      </span>
                      {row.cropName}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-700">{row.mandi}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-slate-800">{Rupee(row.min)}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-slate-800">{Rupee(row.max)}</td>
                  <td className="px-4 py-3">
                    <TrendBadge trend={row.trend} />
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-slate-500">{new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-400 flex items-center gap-1.5">
        <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
        Showing {(Array.isArray(activeRows) ? activeRows.length : 0)} mandi price records{(Array.isArray(filteredCrops) ? filteredCrops.length : 0) > 0 ? ` for ${(Array.isArray(filteredCrops) ? filteredCrops : []).map((c) => c.name).join(", ")}` : ""}.
      </p>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Module 2 — Fair Transport Estimator
// ---------------------------------------------------------------------------

function estimateFare(vehicle: typeof VEHICLE_OPTIONS[number], distanceKm: number) {
  return Math.round(vehicle.baseFare + distanceKm * vehicle.perKm);
}

function FairTransportEstimator({ lang }: { lang: 'en' | 'te' }) {
  const [distance, setDistance] = useState(40);
  const [weight, setWeight] = useState(1.5);

  type VehicleQuote = { vehicle: typeof VEHICLE_OPTIONS[number]; fare: number; feasible: boolean };
  const quotes: VehicleQuote[] = (Array.isArray(VEHICLE_OPTIONS) ? VEHICLE_OPTIONS : []).map((vehicle) => ({
    vehicle,
    fare: estimateFare(vehicle, distance),
    feasible: weight <= vehicle.capacityTons,
  }));

  const recommended = (Array.isArray(quotes) ? quotes : []).find((q) => q.feasible) ?? quotes[(Array.isArray(quotes) ? quotes.length : 0) - 1];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Truck className="h-5 w-5 text-emerald-600" />
            {lang === 'te' ? 'నిజానికి బద్దరాన్ని అంచనా' : 'Fair Transport Estimator'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'te' ? 'వాహన సూచనతో తక్షణ అంచనా' : 'Instant fare estimate with vehicle recommendation'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-emerald-50/70 p-3 text-xs text-emerald-700 ring-1 ring-inset ring-emerald-200">
          Formula: <strong>base fare + (distance × per km rate)</strong>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 ring-1 ring-inset ring-slate-200">
          <div className="flex items-center justify-between">
            <label htmlFor="distance-slider" className="text-sm font-medium text-slate-700">Distance (km)</label>
            <span className="text-sm font-semibold text-slate-800">{distance} km</span>
          </div>
          <input
            id="distance-slider"
            type="range"
            min={5}
            max={150}
            step={1}
            value={distance}
            onChange={(e) => setDistance(parseInt(e.target.value, 10))}
            className="w-full h-2 rounded-full appearance-none bg-slate-200 accent-emerald-600 cursor-pointer"
          />
          <div className="flex justify-between text-xs text-slate-400">
            <span>5 km</span>
            <span>150 km</span>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <label htmlFor="weight-slider" className="text-sm font-medium text-slate-700">Harvest weight (tonnes)</label>
            <span className="text-sm font-semibold text-slate-800">{weight.toFixed(1)} t</span>
          </div>
          <input
            id="weight-slider"
            type="range"
            min={0.5}
            max={10}
            step={0.1}
            value={weight}
            onChange={(e) => setWeight(parseFloat(e.target.value))}
            className="w-full h-2 rounded-full appearance-none bg-slate-200 accent-emerald-600 cursor-pointer"
          />
          <div className="flex justify-between text-xs text-slate-400">
            <span>0.5 t</span>
            <span>10 t</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 ring-1 ring-inset ring-slate-200">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Vehicle quotes</h3>
          <ul className="space-y-2">
            {(Array.isArray(quotes) ? quotes : []).map((quote) => (
              <li
                key={quote.vehicle.id}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors ${
                  quote.vehicle.id === recommended.vehicle.id
                    ? "border-emerald-300 bg-emerald-50/70 ring-1 ring-inset ring-emerald-200"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Truck className={`h-4 w-4 ${quote.vehicle.id === recommended.vehicle.id ? "text-emerald-600" : "text-slate-500"}`} />
                  <span className="text-sm text-slate-800">{quote.vehicle.label}</span>
                  <span className="text-xs text-slate-500">(cap {quote.vehicle.capacityTons} t)</span>
                </div>
                <div className="flex items-center gap-3">
                  {quote.feasible ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      <Check className="h-3 w-3" /> OK
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-200">
                      <X className="h-3 w-3" /> Overload
                    </span>
                  )}
                  <span className="text-sm font-semibold text-slate-900">{Rupee(quote.fare)}</span>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200">
            <span className="font-semibold">Recommended:</span>{" "}
            <span className="font-medium">{recommended.vehicle.label}</span>
            {" "}— estimated fare <span className="font-semibold">{Rupee(recommended.fare)}</span> for {distance} km.
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Module 3 — AI Crop Health & Leaf Disease Scanner
// ---------------------------------------------------------------------------

function CropHealthScanner({ lang }: { lang: 'en' | 'te' }) {
  const [scanState, setScanState] = useState<"idle" | "scanning" | "done">("idle");
  const [selectedCrop, setSelectedCrop] = useState<typeof CROP_HEALTH_SAMPLES[number] | null>(null);
  const [diagnosis, setDiagnosis] = useState<typeof DIAGNOSIS_BY_CROP[string] | null>(null);

  function handleScan(sample: typeof CROP_HEALTH_SAMPLES[number]) {
    setSelectedCrop(sample);
    setDiagnosis(null);
    setScanState("scanning");
    setTimeout(() => {
      setDiagnosis(DIAGNOSIS_BY_CROP[sample.cropId] ?? DIAGNOSIS_BY_CROP.tomato);
      setScanState("done");
    }, 1500);
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Eye className="h-5 w-5 text-emerald-600" />
            {lang === 'te' ? 'ఏఐ పంట ఆరోగ్యం మరియు ఆకు వ్యాధి స్కానర్' : 'AI Crop Health & Leaf Disease Scanner'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'te' ? 'పంటను ఎంచుకుని ఆకు నమూనాను స్కాన్ చేసి వ్యాధి నిర్ధారణ చేసుకోండి' : 'Select a crop and scan a leaf sample for a diagnosis'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600 ring-1 ring-inset ring-slate-200">
          <Calendar className="h-3.5 w-3.5" />
          Simulated analysis
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {(Array.isArray(CROP_HEALTH_SAMPLES) ? CROP_HEALTH_SAMPLES : []).map((sample) => {
          const active = selectedCrop?.cropId === sample.cropId;
          return (
            <button
              key={sample.cropId}
              type="button"
              disabled={scanState === "scanning"}
              onClick={() => handleScan(sample)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "border-emerald-400 bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              } ${scanState === "scanning" ? "opacity-60 cursor-not-allowed" : ""}`}
            >
              <Sprout className="h-4 w-4" />
              {sample.cropName}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 ring-1 ring-inset ring-slate-200">
        {scanState === "idle" && (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <div className="rounded-full bg-emerald-100 p-3 text-emerald-700">
              <Eye className="h-6 w-6" />
            </div>
            <p className="text-sm text-slate-600">Choose a crop above, then press <strong className="text-slate-800">Scan Leaf</strong>.</p>
          </div>
        )}

        {scanState === "scanning" && (
          <div className="flex flex-col items-center gap-3 py-4">
            <Loader2 className="h-8 w-8 text-emerald-600 animate-spin" />
            <p className="text-sm text-slate-700">Scanning leaf sample…</p>
            <div className="w-48 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-0 animate-[width_1.4s_ease-in-out_1.2s] rounded-full bg-emerald-500" />
            </div>
            <p className="text-xs text-slate-400">Simulated AI analysis in progress</p>
          </div>
        )}

        {scanState === "done" && diagnosis && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg border-l-4 border-emerald-500 bg-emerald-50/70 p-3">
              <div className="mt-0.5 rounded-full bg-emerald-100 p-2 text-emerald-700">
                <Leaf className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{diagnosis.diseaseName}</p>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                  <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  Confidence: <strong className="text-slate-800">{diagnosis.confidence}%</strong>
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-white p-3 ring-1 ring-inset ring-slate-200">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Chemical spray</p>
                <p className="text-sm font-medium text-slate-800 mt-1">{diagnosis.chemicalName}</p>
                <p className="text-xs text-slate-600 mt-1">{diagnosis.chemicalDosage}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3 ring-1 ring-inset ring-slate-200">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Organic remedy</p>
                <p className="text-sm font-medium text-slate-800 mt-1">{diagnosis.organicName}</p>
                <p className="text-xs text-slate-600 mt-1">{diagnosis.organicDosage}</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 rounded-lg bg-slate-50 p-3 ring-1 ring-inset ring-slate-200">
              <span className="font-medium text-slate-700">Advisory note:</span> {diagnosis.note}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Module 4 — Voice Weather Forecast Alert
// ---------------------------------------------------------------------------

function VoiceWeatherAlert({ lang }: { lang: 'en' | 'te' }) {
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [alertPlayed, setAlertPlayed] = useState(false);

  function speak(textTelugu: string, textEnglish: string) {
    if (typeof window === "undefined") {
      setError("Speech synthesis is only available in the browser.");
      return;
    }
    const synth = window.speechSynthesis;
    if (!synth) {
      setError("Your browser does not support speech synthesis.");
      return;
    }
    setSpeaking(true);
    setError(null);

    const teluguUtterance = new SpeechSynthesisUtterance(textTelugu);
    teluguUtterance.lang = "te-IN";
    teluguUtterance.rate = 0.95;

    const voices = synth.getVoices();
    const teluguVoice = (Array.isArray(voices) ? voices : []).find((v) => v.lang.startsWith("te"));
    if (teluguVoice) {
      teluguUtterance.voice = teluguVoice;
    }

    synth.cancel();
    synth.speak(teluguUtterance);

    teluguUtterance.onend = () => setSpeaking(false);
    teluguUtterance.onerror = () => {
      setSpeaking(true);
      const en = new SpeechSynthesisUtterance(textEnglish);
      en.lang = "en-IN";
      en.rate = 0.95;
      synth.cancel();
      synth.speak(en);
      en.onend = () => setSpeaking(false);
      en.onerror = () => setSpeaking(false);
    };
  }

  function stop() {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }

  const teluguScript =
    "తిరుపతి ప్రాంతంలో ప్రస్తుత వాతావరణం: ఉష్ణోగ్రత 32 డిగ్రీల సెల్సియస్, తేమ 61 శాతం. వర్షం సంభావ్యత 28 శాతం. పవన వేగం 12 కిలోమీటర్లు ప్రతి గంటకు. రైతులకు సార్వత్రిక సలహా: ఉష్ణోగ్రత ఎక్కువ కాబట్టి మొక్కలకు సంరక్షణ చేయండి, వ్యవసాయ పనులు ఉదయం సమయంలో చేయాలి.";
  const englishScript =
    "Tirupati region weather alert: current temperature is 32 degrees celsius with 61 percent humidity. Rain chance is 28 percent and wind speed is 12 kilometres per hour. Farmers are advised to protect crops from heat stress and schedule field work for early morning.";

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-emerald-600" />
            {lang === 'te' ? 'వాయిస్ వాతావరణ అంచనా అలర్ట్' : 'Voice Weather Forecast Alert'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'te' ? 'స్పీక్ చేయబడే తెలుగు అలర్ట్‌తో సజీవ ప్రాంత వాతావరణం' : 'Live region weather with spoken Telugu alert'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
          <Sun className="h-3.5 w-3.5" />
          Live weather
        </span>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 ring-1 ring-inset ring-slate-200">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Sun className="h-4 w-4 text-amber-500" />
              {REGION_WEATHER.location}
            </p>
            <ul className="space-y-1 text-sm text-slate-700">
              <li className="flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-amber-400" />
                Temperature: <strong className="text-slate-900">{REGION_WEATHER.temperatureCelsius}°C</strong>
              </li>
              <li className="flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-blue-400" />
                Humidity: <strong className="text-slate-900">{REGION_WEATHER.humidityPercent}%</strong>
              </li>
              <li className="flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-indigo-400" />
                Rain chance: <strong className="text-slate-900">{REGION_WEATHER.rainChancePercent}%</strong>
              </li>
              <li className="flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-teal-400" />
                Wind: <strong className="text-slate-900">{REGION_WEATHER.windKph} km/h</strong>
              </li>
            </ul>
          </div>

          <div className="flex shrink-0 flex-col items-center gap-2">
            {speaking ? (
              <button type="button" onClick={stop} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-50">
                <Volume2 className="h-4 w-4" /> Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  speak(teluguScript, englishScript);
                  setAlertPlayed(true);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
              >
                <Play className="h-4 w-4" /> Play Voice Alert
              </button>
            )}
            {error && <p className="text-xs text-red-600">{error}</p>}
          </div>
        </div>

        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200">
          <span className="font-semibold">Farming advisory:</span>{" "}
          With {REGION_WEATHER.temperatureCelsius}°C and high humidity, water early morning, avoid midday spraying, and watch for heat stress in vegetable crops.
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Page shell
// ---------------------------------------------------------------------------

export default function FarmerDashboardPage() {
  const { lang } = useI18nStore();
  const { speakTelugu } = useTeluguSpeech();
  const router = useRouter();
  const authUser = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [profile, setProfile] = useState<{ full_name: string; role: string } | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [reviewStats, setReviewStats] = useState<{ average: number; count: number }>({ average: 0, count: 0 });

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const { data: userData, error: userError } = await supabase.auth.getUser();
        if (userError) {
          console.error("Supabase getUser error:", userError);
        }
        const userId = isValidUuid(userData.user?.id)
          ? userData.user.id
          : isValidUuid(authUser?.id)
            ? authUser!.id
            : null;
        if (!userId) {
          console.warn("User id is not a valid UUID; skipping profile fetch");
          if (active) setProfileLoading(false);
          return;
        }
        const { data, error } = await supabase
          .from("profiles")
          .select("full_name, role")
          .eq("id", userId)
          .maybeSingle();
        if (error) {
          console.error("Profile fetch error:", error);
        }
        if (active) setProfile(data);
        const stats = await fetchFarmerReviewStats(userId);
        if (active) setReviewStats(stats);
      } catch (err) {
        console.error("Profile fetch error:", err);
      } finally {
        if (active) setProfileLoading(false);
      }
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, [authUser?.id]);

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error("Supabase signOut error:", error);
      }
    } catch (err) {
      console.error("Supabase signOut error:", err);
    }
    await logout();
    router.push("/login");
  };

  const pageSummaryTelugu = "మీ ఫార్మ్ డాష్‌బోర్డ్‌లో ఏపీ మండి ధరలు, బాటనెట్ అంచనా, పంట ఆరోగ్య స్కాన్ మరియు ప్రాంతీయ వాతావరణ అలర్ట్‌లు ఉన్నాయి.";
  const pageSummaryEnglish = "AP mandi rates, transport estimates, crop health scans, and regional voice weather alerts.";

  return (
    <div className="mx-auto max-w-6xl space-y-6 sm:space-y-10 px-1 py-4 sm:px-6 sm:py-8 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Package className="h-7 w-7 text-emerald-600" />
            {lang === 'te' ? 'ఫ్రెష్‌ఫార్మ్ రైతు డాష్‌బోర్డ్' : 'FreshFarm Farmer Dashboard'}
            <button
              type="button"
              onClick={() => speakTelugu(lang === 'te' ? pageSummaryTelugu : pageSummaryEnglish)}
              className="shrink-0 p-1 rounded hover:bg-emerald-100 transition-colors"
              aria-label="వినండి"
              title="వినండి"
            >
              <Volume2 className="h-4 w-4 text-gray-400 hover:text-gray-600" />
            </button>
          </h1>
          <p className="text-sm text-slate-500 mt-1 flex items-center gap-1.5">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            {lang === 'te'
              ? 'ఏపీ మండి ధరలు, బాటనెట్ అంచనా, పంట ఆరోగ్య స్కాన్ మరియు ప్రాంతీయ వాతావరణ అలర్ట్‌లు.'
              : 'AP mandi rates, transport estimates, crop health scans, and regional voice weather alerts.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Calendar className="h-4 w-4" />
            {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", year: "numeric" })}
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold text-slate-800">
                {profileLoading ? "…" : profile?.full_name || authUser?.name || "Farmer"}
              </p>
              <span className="inline-flex items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium capitalize text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  {profileLoading ? "…" : profile?.role || authUser?.role || "farmer"}
                </span>
                <span
                  className="inline-flex items-center gap-1 text-xs font-medium text-amber-600"
                  title={lang === 'te' ? 'సగటు రేటింగ్' : 'Average rating'}
                >
                  <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                  {reviewStats.average.toFixed(1)} ({reviewStats.count})
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
              <span>{lang === 'te' ? 'లాగౌట్' : 'Logout'}</span>
            </button>
          </div>
        </div>
      </header>

      <FarmerSalesRevenue farmerId={authUser?.id} />

      <div className="grid gap-4 sm:gap-8 lg:grid-cols-2">
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 sm:p-5 text-emerald-900 ring-1 ring-inset ring-emerald-200">
          <div className="flex items-center gap-3">
            <DollarSign className="h-6 w-6 text-emerald-600" />
            <div>
              <h2 className="text-lg font-semibold">
                {lang === 'te' ? 'మండి మార్కెట్ ధరలు' : 'Mandi Market Rates'}
              </h2>
              <p className="text-sm text-emerald-700">
                {lang === 'te' ? 'టమేటా, పలకము, కొబ్బరి, మరియు పిండి మొక్కల కోసం సజీవ ఏపీ మండి ధరలు.' : 'Live AP mandi prices for tomato, paddy, groundnut, and chilli.'}
              </p>
            </div>
          </div>
          <div className="mt-4">
            <MandiMarketRates lang={lang} />
          </div>
        </section>

        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 sm:p-5 text-emerald-900 ring-1 ring-inset ring-emerald-200">
          <div className="flex items-center gap-3">
            <Truck className="h-6 w-6 text-emerald-600" />
            <div>
              <h2 className="text-lg font-semibold">Fair Transport Estimator</h2>
              <p className="text-sm text-emerald-700">Estimate transport cost and recommended vehicle.</p>
            </div>
          </div>
          <div className="mt-4">
            <FairTransportEstimator lang={lang} />
          </div>
        </section>

        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 sm:p-5 text-emerald-900 ring-1 ring-inset ring-emerald-200">
          <div className="flex items-center gap-3">
            <Eye className="h-6 w-6 text-emerald-600" />
            <div>
              <h2 className="text-lg font-semibold">AI Crop Health & Leaf Disease Scanner</h2>
              <p className="text-sm text-emerald-700">Simulate a leaf scan and get dosage advice.</p>
            </div>
          </div>
          <div className="mt-4">
            <CropHealthScanner lang={lang} />
          </div>
        </section>

        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 sm:p-5 text-emerald-900 ring-1 ring-inset ring-emerald-200">
          <div className="flex items-center gap-3">
            <Volume2 className="h-6 w-6 text-emerald-600" />
            <div>
              <h2 className="text-lg font-semibold">Voice Weather Forecast Alert</h2>
              <p className="text-sm text-emerald-700">Live weather card with Web Speech API voice alert.</p>
            </div>
          </div>
          <div className="mt-4">
            <VoiceWeatherAlert lang={lang} />
          </div>
        </section>
      </div>

      <PriceForecastCard />

      <FertilizerCalculator />

      <GovernmentSchemes />

      <FarmCreditScore />

      <footer className="border-t border-slate-200 pt-6 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-3">
        <span className="flex items-center gap-1.5">
          <ShoppingBag className="h-4 w-4 text-emerald-600" />
          FreshFarm — supporting AP farmers
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          All prices are illustrative live market references
        </span>
      </footer>
    </div>
  );
}

export default function CropDoctorPage() {
  return (
    <div className="p-4">
      <header className="bg-[#1B4D3E] border-b border-[#163A30] text-white px-4 py-3">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <a
              href="/farm"
              className="h-9 w-9 rounded-full bg-white/10 text-white border border-white/20"
              aria-label="Back"
            >
              ←
            </a>
            <div className="text-center">
              <div className="font-extrabold text-sm text-white">AI Crop Doctor</div>
              <div className="text-[10px] text-white/80">పంట వైద్యుడు</div>
            </div>
          </div>
          <button
            type="button"
            id="langBtn"
            className="h-9 w-20 rounded-full bg-white/10 text-white border border-white/20 text-xs font-bold"
          >
            TE
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-5">
        <section id="captureSection" className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center">
          <p className="text-sm font-bold text-gray-900 mb-3">ఆకు ఫోటోను తీయండి లేదా ఎంచుకోండి / Take or choose a leaf photo</p>
          <button
            id="cameraBtn"
            type="button"
            className="w-full h-12 rounded-xl bg-[#1B4D3E] text-white font-bold inline-flex items-center justify-center gap-2"
          >
            📷 Take Photo with Camera
          </button>
          <button
            id="galleryBtn"
            type="button"
            className="w-full h-12 rounded-xl bg-white text-gray-900 font-bold inline-flex items-center justify-center gap-2 border border-gray-200 mt-3"
          >
            🖼️ Upload from Gallery
          </button>
          <p className="text-[10px] text-gray-400 mt-2">లోపలి కెమెరా లేదా గ్యాలరీ అనుమతి అవసరం. / Camera or gallery permission required.</p>
        </section>

        <section id="previewSection" className="hidden rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-4">
          <img
            id="previewImg"
            src=""
            alt="preview"
            className="w-full max-h-72 object-contain rounded-xl bg-gray-50"
          />
          <div className="flex gap-3">
            <button
              id="retakeBtn"
              type="button"
              className="flex-1 h-12 rounded-full border border-gray-200 bg-white text-gray-700 font-bold inline-flex items-center justify-center gap-2"
            >
              ↺ Retake
            </button>
            <button
              id="scanBtn"
              type="button"
              className="flex-1 h-12 rounded-full bg-[#1B4D3E] text-white font-bold inline-flex items-center justify-center gap-2"
            >
              <span id="scanIcon" className="text-lg">🔍</span>
              <span id="scanLabel">Scan Leaf</span>
            </button>
          </div>
        </section>

        <section id="spinnerSection" className="hidden rounded-2xl bg-white p-8 shadow-sm border border-gray-100 flex flex-col items-center gap-3">
          <div className="relative h-14 w-14">
            <div className="absolute inset-0 rounded-full border-4 border-emerald-100" />
            <div className="absolute inset-0 rounded-full border-4 border-[#1B4D3E] border-t-transparent animate-spin" />
          </div>
          <p className="text-sm font-bold text-gray-700">Scanning leaf...</p>
          <p className="text-[10px] text-gray-400">AI మోడెల్ ఆకును విశ్లేషిస్తోంది. / AI model is analyzing the leaf.</p>
        </section>

        <section id="errorSection" className="hidden rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          <p id="errorText"></p>
        </section>

        <section id="reportSection" className="hidden rounded-2xl bg-white p-5 shadow-sm border border-gray-100 space-y-4">
          <div className="flex items-center gap-2 text-[#1B4D3E]">
            <span className="text-2xl">🍃</span>
            <p id="cropName" className="font-extrabold text-lg">Tomato</p>
          </div>
          <p id="sciRow" className="text-xs text-gray-500 italic">Scientific name: Solanum lycopersicum</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-emerald-50 p-3 border border-emerald-200">
              <p className="text-[10px] font-bold text-emerald-800">Disease</p>
              <p id="diseaseName" className="text-sm font-extrabold text-emerald-900">Early Blight</p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 border border-emerald-200 text-center">
              <p className="text-[10px] font-bold text-emerald-800">నమ్మకం / Confidence</p>
              <p id="confidenceValue" className="text-sm font-extrabold text-emerald-900">92%</p>
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-gray-700">మూల కారణం / Root Cause</p>
            <p id="rootCause" className="text-sm text-gray-700 whitespace-pre-line">High humidity and soil splash onto lower leaves.</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-gray-700 flex items-center gap-1">
              <span>🧪</span> Medicine &amp; Dosage
            </p>
            <p id="medicineText" className="text-sm text-gray-700 whitespace-pre-line">Mancozeb 75% WP + Copper Oxychloride 30% WP</p>
            <p id="dosageText" className="text-sm text-gray-900 font-medium whitespace-pre-line">2.5 g Mancozeb + 1 g Copper Oxychloride per litre of water</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-gray-700">స్ప్రే సమయం / Spray Timing</p>
            <p id="sprayTiming" className="text-sm text-gray-700 whitespace-pre-line">Evening, 30 minutes before sunset, no rain in next 6 hours.</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-gray-700">తక్షణమే చేయాల్సినవి / Immediate Steps</p>
            <p id="immediateSteps" className="text-sm text-gray-700 whitespace-pre-line">Remove the lowest infected leaves and destroy them away from the field.</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-gray-700">తీసుకోవలసిన జాగ్రత్తలు / Prevention Tips</p>
            <p id="preventionTips" className="text-sm text-gray-700 whitespace-pre-line">Avoid overhead watering, keep soil drained, and rotate crop next season.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              id="readAloudBtn"
              type="button"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#1B4D3E]"
            >
              <span>🔊</span> తెలుగులో చదివించు / Read Aloud in Telugu
            </button>
            <button
              id="inputStoreBtn"
              type="button"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#2563EB]"
            >
              <span>🛍️</span> ఇన్పుట్ స్టోర్ / Input Store
            </button>
          </div>
        </section>

        <section id="recentSection" className="hidden rounded-2xl bg-white p-5 shadow-sm border border-gray-100 space-y-3">
          <p className="text-sm font-bold text-gray-900">ఇటీవలి స్కాన్లు / Recent Scans</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" id="recentGrid"></div>
        </section>

        <section id="emptyHistorySection" className="hidden text-center text-xs text-gray-400">
          మీ స్కాన్ చరిత్ర ఇక్కడ కనిపిస్తుంది. / Your scan history will appear here.
        </section>
      </main>
    </div>
  )
}

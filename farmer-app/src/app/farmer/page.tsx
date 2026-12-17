'use client'

import LeafDiseaseDiagnostic from '@/components/modules/LeafDiseaseDiagnostic'
import MandiMarketDashboard from '@/components/modules/MandiMarketDashboard'
import TransportPooling from '@/components/modules/TransportPooling'
import VoiceWeatherGuard from '@/components/modules/VoiceWeatherGuard'

export default function FarmerPage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Farmer Dashboard - FreshFarm</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <LeafDiseaseDiagnostic />
        <MandiMarketDashboard />
        <TransportPooling />
        <VoiceWeatherGuard />
      </div>
    </div>
  )
}

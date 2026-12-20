'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { AccessDeniedScreen } from '@/components/auth/AuthGuardScreens'
import { useAdminStore } from '@/stores/admin-store'
import { CheckCircle, Loader2, Save, Settings } from 'lucide-react'

interface AdminSettings {
  platformName: string
  supportEmail: string
  supportPhone: string
  commissionPercent: string
  maintenanceMode: boolean
}

const STORAGE_KEY = 'admin-settings'

const DEFAULT_SETTINGS: AdminSettings = {
  platformName: 'Farmer App',
  supportEmail: 'support@farmerapp.com',
  supportPhone: '+91 98765 43210',
  commissionPercent: '5',
  maintenanceMode: false,
}

function ToggleSwitch({
  enabled,
  onToggle,
}: {
  enabled: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
        enabled ? 'bg-indigo-600' : 'bg-gray-200'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          enabled ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  )
}

export default function AdminSettingsPage() {
  const admin = useAdminStore((s) => s.admin)
  const isAuthenticated = useAdminStore((s) => s.isAuthenticated)
  const [settings, setSettings] = useState<AdminSettings>(DEFAULT_SETTINGS)
  const [loaded, setLoaded] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AdminSettings>
        setSettings({ ...DEFAULT_SETTINGS, ...parsed })
      }
    } catch {
      // ignore storage errors and use defaults
    }
    setLoaded(true)
  }, [])

  if (!isAuthenticated || !admin) {
    return <AccessDeniedScreen requiredRole="ADMIN" />
  }

  const handleSave = () => {
    setError(null)
    const commission = Number(settings.commissionPercent)
    if (settings.commissionPercent.trim() === '' || Number.isNaN(commission) || commission < 0 || commission > 100) {
      setError('Commission % must be a number between 0 and 100.')
      return
    }
    if (settings.supportEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.supportEmail.trim())) {
      setError('Please enter a valid support email.')
      return
    }
    if (!settings.platformName.trim()) {
      setError('Platform name is required.')
      return
    }

    setSaving(true)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch {
      setError('Could not save settings on this device.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Settings className="h-7 w-7 text-indigo-600" />
            Platform Settings
          </h1>
          <p className="text-muted-foreground">Manage global platform configuration</p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">General Information</CardTitle>
          <CardDescription>Basic details shown to users across the platform</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!loaded ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading settings...
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="platformName">Platform Name</Label>
                  <Input
                    id="platformName"
                    value={settings.platformName}
                    onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
                    placeholder="Farmer App"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="commissionPercent">Commission %</Label>
                  <Input
                    id="commissionPercent"
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    value={settings.commissionPercent}
                    onChange={(e) => setSettings({ ...settings, commissionPercent: e.target.value })}
                    placeholder="5"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="supportEmail">Support Email</Label>
                  <Input
                    id="supportEmail"
                    type="email"
                    value={settings.supportEmail}
                    onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                    placeholder="support@farmerapp.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="supportPhone">Support Phone</Label>
                  <Input
                    id="supportPhone"
                    value={settings.supportPhone}
                    onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })}
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50">
                <div>
                  <p className="font-medium text-gray-900">Maintenance Mode</p>
                  <p className="text-sm text-gray-500">
                    Temporarily pause access to the platform for all non-admin users
                  </p>
                </div>
                <ToggleSwitch
                  enabled={settings.maintenanceMode}
                  onToggle={() => setSettings({ ...settings, maintenanceMode: !settings.maintenanceMode })}
                />
              </div>

              <Separator />

              <div className="flex items-center justify-between gap-3 flex-wrap">
                {saved && (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span className="text-sm font-medium">Settings saved successfully!</span>
                  </div>
                )}
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white ml-auto"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Settings
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

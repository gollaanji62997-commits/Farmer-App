'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { useAuthStore } from '@/stores/auth-store'
import { useI18nStore } from '@/stores/i18n-store'
import { useLanguageStore } from '@/stores/useLanguageStore'
import { useTeluguSpeech } from '@/hooks/useTeluguSpeech'
import {
  User,
  Bell,
  Shield,
  Palette,
  Save,
  Phone,
  MapPin,
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  Sun,
  Moon,
  Monitor,
  MessageSquare,
  CloudSun,
  Leaf,
  ShoppingCart,
  CreditCard,
  Volume2,
  VolumeX,
  Globe,
  Smartphone,
  Volume2 as Volume2Icon,
} from 'lucide-react'

export default function FarmerSettingsPage() {
  const { user, updateProfile } = useAuthStore()
  const { lang } = useI18nStore()
  const language = useLanguageStore((s) => s.lang)
  const setLanguage = useLanguageStore((s) => s.setLang)
  const { speakTelugu } = useTeluguSpeech()

  // Account state
  const [accountForm, setAccountForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    location: user?.address || 'Nashik, Maharashtra',
    language: language,
  })

  // Notification state
  const [notifications, setNotifications] = useState({
    smsAlerts: true,
    weatherAlerts: true,
    advisoryUpdates: true,
    orderUpdates: true,
    paymentAlerts: true,
    marketingEmails: false,
    soundEnabled: true,
  })

  // Security state
  const [securityForm, setSecurityForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  })

  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('light')

  const [saveSuccess, setSaveSuccess] = useState<string | null>(null)

  const handleSaveAccount = () => {
    updateProfile({
      name: accountForm.name,
      phone: accountForm.phone,
      address: accountForm.location,
    })
    setSaveSuccess('account')
    setTimeout(() => setSaveSuccess(null), 3000)
  }

  const handleSaveNotifications = () => {
    setSaveSuccess('notifications')
    setTimeout(() => setSaveSuccess(null), 3000)
  }

  const handleSaveSecurity = () => {
    if (securityForm.newPassword !== securityForm.confirmPassword) {
      return
    }
    setSaveSuccess('security')
    setSecurityForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    setTimeout(() => setSaveSuccess(null), 3000)
  }

  const toggleNotification = (key: keyof typeof notifications) => {
    setNotifications({ ...notifications, [key]: !notifications[key] })
  }

  const ToggleSwitch = ({
    enabled,
    onToggle,
  }: {
    enabled: boolean
    onToggle: () => void
  }) => (
    <button
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
        enabled ? 'bg-farmer-500' : 'bg-gray-200'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          enabled ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          {lang === 'te' ? 'సెట్టింగ్స్' : 'Settings'}
          <button
            type="button"
            onClick={() => speakTelugu(
              lang === 'te'
                ? 'మీ ఖాతా ఆర్జన్లు మరియు కాన్ఫిగరేషన్‌ను నిర్వహించండి.'
                : 'Manage your account preferences and configuration.'
            )}
            className="p-1 rounded hover:bg-gray-100 transition-colors"
            aria-label="వినండి"
            title="వినండి"
          >
            <Volume2Icon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </button>
        </h1>
        <p className="text-gray-500">
          {lang === 'te' ? 'మీ ఖాతా ఆర్జన్లు మరియు కాన్ఫిగరేషన్‌ను నిర్వహించండి' : 'Manage your account preferences and configuration'}
        </p>
      </div>

      <Tabs defaultValue="account" className="space-y-6">
        <TabsList>
          <TabsTrigger value="account" className="flex items-center gap-2">
            <User className="h-4 w-4" />
            {lang === 'te' ? 'ఖాతా' : 'Account'}
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            {lang === 'te' ? 'హెచ్చరికలు' : 'Notifications'}
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            {lang === 'te' ? 'నిరోధకత' : 'Security'}
          </TabsTrigger>
          <TabsTrigger value="theme" className="flex items-center gap-2">
            <Palette className="h-4 w-4" />
            {lang === 'te' ? 'థీమ్' : 'Theme'}
          </TabsTrigger>
        </TabsList>

        {/* Account Tab */}
        <TabsContent value="account">
          <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-gray-900">
                {lang === 'te' ? 'ఖాతా ఆర్జన్లు' : 'Account Preferences'}
              </CardTitle>
              <CardDescription>
                {lang === 'te' ? 'మీ వ్యక్తిగత సమాచారం మరియు ప్రాంతీయ సెట్టింగ్స్‌ను అప్‌డేట్ చేయండి.' : 'Update your personal information and regional settings'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="name" className="flex items-center gap-2">
                    <User className="h-4 w-4 text-gray-400" />
                    {lang === 'te' ? 'పూర్తి పేరు' : 'Full Name'}
                  </Label>
                  <Input
                    id="name"
                    value={accountForm.name}
                    onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                    placeholder={lang === 'te' ? 'మీ పేరు రాయండి' : 'Enter your name'}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-gray-400" />
                    {lang === 'te' ? 'ఇమెయిల్ చిరునామా' : 'Email Address'}
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={accountForm.email}
                    disabled
                    className="bg-gray-50"
                  />
                  <p className="text-xs text-gray-400">{lang === 'te' ? 'ఇమెయిల్ మార్చలేము' : 'Email cannot be changed'}</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone" className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-gray-400" />
                    {lang === 'te' ? 'ఫోన్ నంబర్' : 'Phone Number'}
                  </Label>
                  <Input
                    id="phone"
                    value={accountForm.phone}
                    onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })}
                    placeholder={lang === 'te' ? '+91 98765 43210' : '+91 98765 43210'}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location" className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-gray-400" />
                    {lang === 'te' ? 'ప్రదేశం' : 'Location'}
                  </Label>
                  <Input
                    id="location"
                    value={accountForm.location}
                    onChange={(e) => setAccountForm({ ...accountForm, location: e.target.value })}
                    placeholder={lang === 'te' ? 'నగరం, రాష్ట్రం' : 'City, State'}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-gray-400" />
                  {lang === 'te' ? 'భాష' : 'Language'}
                </Label>
                <Select
                  value={accountForm.language}
                  onValueChange={(v) => {
                    setAccountForm({ ...accountForm, language: v } as any)
                    if (v === 'en' || v === 'hi' || v === 'kn' || v === 'mr' || v === 'te' || v === 'gu' || v === 'or' || v === 'pa' || v === 'bn' || v === 'ta') {
                      setLanguage(v)
                      useI18nStore.getState().setLang(v as any)
                    }
                  }}
                >
                  <SelectTrigger className="w-full sm:w-[300px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="hi">हिन्दी (Hindi)</SelectItem>
                    <SelectItem value="mr">मराठी (Marathi)</SelectItem>
                    <SelectItem value="ta">தமிழ் (Tamil)</SelectItem>
                    <SelectItem value="te">తెలుగు (Telugu)</SelectItem>
                    <SelectItem value="kn">ಕನ್ನಡ (Kannada)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                {saveSuccess === 'account' && (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span className="text-sm font-medium">
                      {lang === 'te' ? 'సెట్టింగ్స్ విజయవంతంగా సేవ్ అయ్యాయి!' : 'Settings saved successfully!'}
                    </span>
                  </div>
                )}
                <Button
                  onClick={handleSaveAccount}
                  className="bg-farmer-600 hover:bg-farmer-700 text-white ml-auto"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {lang === 'te' ? 'మార్పులు సేవ్ చేయండి' : 'Save Changes'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications">
          <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-gray-900">
                {lang === 'te' ? 'హెచ్చరిక సెట్టింగ్స్' : 'Notification Settings'}
              </CardTitle>
              <CardDescription>
                {lang === 'te' ? 'మీరు తీసుకోవాలనుకునే హెచ్చరికలను ఎంచుకోండి.' : 'Choose what notifications you want to receive'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">
                  {lang === 'te' ? 'హెచ్చరిక ఆర్జన్లు' : 'Alert Preferences'}
                </h4>

                <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50">
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-blue-50">
                      <CloudSun className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{lang === 'te' ? 'వాతావరణ హెచ్చరికలు' : 'Weather Alerts'}</p>
                      <p className="text-sm text-gray-500">
                        {lang === 'te' ? 'మీ పంటను ప్రభావితం చేసే వాతావరణ మార్పుల గురించి హెచ్చరిక పొందండి.' : 'Get notified about weather changes affecting your farm'}
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch
                    enabled={notifications.weatherAlerts}
                    onToggle={() => toggleNotification('weatherAlerts')}
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50">
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-green-50">
                      <Leaf className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{lang === 'te' ? 'సలహా నవీకరణలు' : 'Advisory Updates'}</p>
                      <p className="text-sm text-gray-500">
                        {lang === 'te' ? 'పంట సలహాలు మరియు పీడక హెచ్చరిక హెచ్చరికలను పొందండి.' : 'Receive crop advisory and pest warning notifications'}
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch
                    enabled={notifications.advisoryUpdates}
                    onToggle={() => toggleNotification('advisoryUpdates')}
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50">
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-orange-50">
                      <ShoppingCart className="h-5 w-5 text-orange-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{lang === 'te' ? 'ఆర్డర్ నవీకరణలు' : 'Order Updates'}</p>
                      <p className="text-sm text-gray-500">
                        {lang === 'te' ? 'కొత్త ఆర్డర్లు మరియు స్థితి మార్పుల కోసం హెచ్చరికలు.' : 'Notifications for new orders and status changes'}
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch
                    enabled={notifications.orderUpdates}
                    onToggle={() => toggleNotification('orderUpdates')}
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50">
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-purple-50">
                      <CreditCard className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{lang === 'te' ? 'చెల్లింపు హెచ్చరికలు' : 'Payment Alerts'}</p>
                      <p className="text-sm text-gray-500">
                        {lang === 'te' ? 'చెల్లింపులు మరియు వితింపుల గురించి హెచ్చరిక పొందండి.' : 'Get notified about payments and withdrawals'}
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch
                    enabled={notifications.paymentAlerts}
                    onToggle={() => toggleNotification('paymentAlerts')}
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">
                  {lang === 'te' ? 'డెలివరీ పద్ధతులు' : 'Delivery Methods'}
                </h4>

                <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50">
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-yellow-50">
                      <Smartphone className="h-5 w-5 text-yellow-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{lang === 'te' ? 'ఎస్ఎమ్ఎస్ హెచ్చరికలు' : 'SMS Alerts'}</p>
                      <p className="text-sm text-gray-500">
                        {lang === 'te' ? 'పాఠ్య సંదేశం ద్వారా ముఖ్యమైన హెచ్చరికలను పొందండి.' : 'Receive important alerts via text message'}
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch
                    enabled={notifications.smsAlerts}
                    onToggle={() => toggleNotification('smsAlerts')}
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50">
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-indigo-50">
                      <Mail className="h-5 w-5 text-indigo-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{lang === 'te' ? 'మార్కెటింగ్ ఇమెయిల్స్' : 'Marketing Emails'}</p>
                      <p className="text-sm text-gray-500">
                        {lang === 'te' ? 'సలహాలు, అవకాశాలు మరియు ఉత్పత్తి నవీకరణలను పొందండి.' : 'Receive tips, offers, and product updates'}
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch
                    enabled={notifications.marketingEmails}
                    onToggle={() => toggleNotification('marketingEmails')}
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50">
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-gray-100">
                      {notifications.soundEnabled ? (
                        <Volume2 className="h-5 w-5 text-gray-600" />
                      ) : (
                        <VolumeX className="h-5 w-5 text-gray-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{lang === 'te' ? 'హెచ్చరిక ధ్వనులు' : 'Notification Sounds'}</p>
                      <p className="text-sm text-gray-500">
                        {lang === 'te' ? 'వచ్చే హెచ్చరికలకు ధ్వనులు ప్లే చేయండి.' : 'Play sounds for incoming notifications'}
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch
                    enabled={notifications.soundEnabled}
                    onToggle={() => toggleNotification('soundEnabled')}
                  />
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                {saveSuccess === 'notifications' && (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span className="text-sm font-medium">
                      {lang === 'te' ? 'హెచ్చరిక సెట్టింగ్స్ సేవ్ అయ్యాయి!' : 'Notification settings saved!'}
                    </span>
                  </div>
                )}
                <Button
                  onClick={handleSaveNotifications}
                  className="bg-farmer-600 hover:bg-farmer-700 text-white ml-auto"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {lang === 'te' ? 'ఆర్జన్లు సేవ్ చేయండి' : 'Save Preferences'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security">
          <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-gray-900">
                {lang === 'te' ? 'నిరోధకత సెట్టింగ్స్' : 'Security Settings'}
              </CardTitle>
              <CardDescription>
                {lang === 'te' ? 'మీ సంకేత పదం మరియు ఖాతా నిరోధకతను నిర్వహించండి.' : 'Manage your password and account security'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">
                  {lang === 'te' ? 'సంకేత పదం మార్చండి' : 'Change Password'}
                </h4>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="currentPassword" className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-gray-400" />
                      {lang === 'te' ? 'ప్రస్తుత సంకేత పదం' : 'Current Password'}
                    </Label>
                    <div className="relative">
                      <Input
                        id="currentPassword"
                        type={showPasswords.current ? 'text' : 'password'}
                        value={securityForm.currentPassword}
                        onChange={(e) =>
                          setSecurityForm({ ...securityForm, currentPassword: e.target.value })
                        }
                        placeholder="Enter current password"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowPasswords({ ...showPasswords, current: !showPasswords.current })
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPasswords.current ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                                      <div className="space-y-2">
                      <Label htmlFor="newPassword" className="flex items-center gap-2">
                        <Lock className="h-4 w-4 text-gray-400" />
                        {lang === 'te' ? 'కొత్త సంకేత పదం' : 'New Password'}
                      </Label>
                    <div className="relative">
                      <Input
                        id="newPassword"
                        type={showPasswords.new ? 'text' : 'password'}
                        value={securityForm.newPassword}
                        onChange={(e) =>
                          setSecurityForm({ ...securityForm, newPassword: e.target.value })
                        }
                        placeholder="Enter new password"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowPasswords({ ...showPasswords, new: !showPasswords.new })
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPasswords.new ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                                      <div className="space-y-2">
                      <Label htmlFor="confirmPassword" className="flex items-center gap-2">
                        <Lock className="h-4 w-4 text-gray-400" />
                        {lang === 'te' ? 'కొత్త సంకేత పదాన్ని నిర్ధారించండి' : 'Confirm New Password'}
                      </Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        type={showPasswords.confirm ? 'text' : 'password'}
                        value={securityForm.confirmPassword}
                        onChange={(e) =>
                          setSecurityForm({ ...securityForm, confirmPassword: e.target.value })
                        }
                        placeholder="Confirm new password"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPasswords.confirm ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {securityForm.confirmPassword &&
                      securityForm.newPassword !== securityForm.confirmPassword && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertCircle className="h-4 w-4" />
                          {lang === 'te' ? 'సంకేత పదాలు సరిపోలవు' : 'Passwords do not match'}
                        </p>
                      )}
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">
                  {lang === 'te' ? 'ఖాతా నిరోధకత' : 'Account Security'}
                </h4>

                <div className="flex items-center justify-between p-4 rounded-xl bg-green-50 border border-green-100">
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-green-100">
                      <Shield className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{lang === 'te' ? 'రెండు-కారక నిరోధకత' : 'Two-Factor Authentication'}</p>
                      <p className="text-sm text-gray-500">
                        {lang === 'te' ? 'మీ ఖాతాకు అదనపు రక్షణ పొరను చేర్చండి.' : 'Add an extra layer of security to your account'}
                      </p>
                    </div>
                  </div>
                  <Badge variant="success">{lang === 'te' ? 'సక్రియంగా' : 'Enabled'}</Badge>
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50">
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-blue-50">
                      <Smartphone className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{lang === 'te' ? 'లాగిన్ హెచ్చరికలు' : 'Login Notifications'}</p>
                      <p className="text-sm text-gray-500">
                        {lang === 'te' ? 'కొత్త డివైస్ నుండి మీ ఖాతా యాక్సెస్ అయినప్పుడు హెచ్చరిక పొందండి.' : 'Get alerted when your account is accessed from a new device'}
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch enabled={true} onToggle={() => {}} />
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                {saveSuccess === 'security' && (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span className="text-sm font-medium">
                      {lang === 'te' ? 'సంకేత పదం విజయవంతంగా అప్‌డేట్ అయ్యింది!' : 'Password updated successfully!'}
                    </span>
                  </div>
                )}
                <Button
                  onClick={handleSaveSecurity}
                  disabled={
                    !securityForm.currentPassword ||
                    !securityForm.newPassword ||
                    securityForm.newPassword !== securityForm.confirmPassword
                  }
                  className="bg-farmer-600 hover:bg-farmer-700 text-white ml-auto"
                >
                  <Lock className="h-4 w-4 mr-2" />
                  {lang === 'te' ? 'సంకేత పదాన్ని అప్‌డేట్ చేయండి' : 'Update Password'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Theme Tab */}
        <TabsContent value="theme">
          <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-gray-900">Theme Settings</CardTitle>
              <CardDescription>
                Customize the appearance of your farmer portal
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">
                  Appearance
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <button
                    onClick={() => setTheme('light')}
                    className={`p-6 rounded-xl border-2 text-center transition-all ${
                      theme === 'light'
                        ? 'border-farmer-500 bg-farmer-50'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <Sun
                      className={`h-8 w-8 mx-auto mb-3 ${
                        theme === 'light' ? 'text-farmer-600' : 'text-gray-400'
                      }`}
                    />
                    <p
                      className={`font-semibold ${
                        theme === 'light' ? 'text-farmer-700' : 'text-gray-700'
                      }`}
                    >
                      Light Mode
                    </p>
                    <p className="text-sm text-gray-500 mt-1">Bright and clean interface</p>
                    {theme === 'light' && (
                      <Badge variant="success" className="mt-3">
                        Active
                      </Badge>
                    )}
                  </button>

                  <button
                    onClick={() => setTheme('dark')}
                    className={`p-6 rounded-xl border-2 text-center transition-all ${
                      theme === 'dark'
                        ? 'border-farmer-500 bg-gray-900'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <Moon
                      className={`h-8 w-8 mx-auto mb-3 ${
                        theme === 'dark' ? 'text-farmer-400' : 'text-gray-400'
                      }`}
                    />
                    <p
                      className={`font-semibold ${
                        theme === 'dark' ? 'text-white' : 'text-gray-700'
                      }`}
                    >
                      Dark Mode
                    </p>
                    <p
                      className={`text-sm mt-1 ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                      }`}
                    >
                      Easy on the eyes at night
                    </p>
                    {theme === 'dark' && (
                      <Badge variant="success" className="mt-3">
                        Active
                      </Badge>
                    )}
                  </button>

                  <button
                    onClick={() => setTheme('system')}
                    className={`p-6 rounded-xl border-2 text-center transition-all ${
                      theme === 'system'
                        ? 'border-farmer-500 bg-farmer-50'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <Monitor
                      className={`h-8 w-8 mx-auto mb-3 ${
                        theme === 'system' ? 'text-farmer-600' : 'text-gray-400'
                      }`}
                    />
                    <p
                      className={`font-semibold ${
                        theme === 'system' ? 'text-farmer-700' : 'text-gray-700'
                      }`}
                    >
                      System
                    </p>
                    <p className="text-sm text-gray-500 mt-1">Match your device settings</p>
                    {theme === 'system' && (
                      <Badge variant="success" className="mt-3">
                        Active
                      </Badge>
                    )}
                  </button>
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                {saveSuccess === 'theme' && (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span className="text-sm font-medium">Theme updated!</span>
                  </div>
                )}
                <Button
                  onClick={() => {
                    setSaveSuccess('theme')
                    setTimeout(() => setSaveSuccess(null), 3000)
                  }}
                  className="bg-farmer-600 hover:bg-farmer-700 text-white ml-auto"
                >
                  <Palette className="h-4 w-4 mr-2" />
                  Apply Theme
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/stores/auth-store'
import { AuthLoadingScreen, AuthErrorScreen, AccessDeniedScreen, ProfileWarningBanner } from '@/components/auth/AuthGuardScreens'
import { useI18nStore } from '@/stores/i18n-store'
import { useFarmerSettingsStore } from '@/stores/farmer-settings-store'
import { notify } from '@/lib/notify'
import NotificationBell from '@/components/common/NotificationBell'
import { Toaster } from '@/components/ui/toaster'
import FarmerAssistant from '@/components/modules/FarmerAssistant'
import FreshFarmAIAgent from '@/components/FreshFarmAIAgent'
import { useTeluguSpeech } from '@/hooks/useTeluguSpeech'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { 
  Sprout, 
  LayoutDashboard, 
  User, 
  Package, 
  ShoppingBag, 
  CreditCard,
  MessageSquare,
  FileText,
  Leaf,
  CloudSun,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronUp,
  Sparkles,
  Volume2,
  BadgeCheck,
  CheckCircle2,
  Crown
} from 'lucide-react'

export default function FarmerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, isAuthenticated, hydrated, initialized, initializing, authError, profileWarning, logout, initialize } = useAuthStore()
  const { lang, setLang, t } = useI18nStore()
  const { speakTelugu } = useTeluguSpeech()
  const kyc = useFarmerSettingsStore((s) => s.kyc)
  const premiumPlan = useFarmerSettingsStore((s) => s.premiumPlan)
  const activatePremium = useFarmerSettingsStore((s) => s.activatePremium)
  const cancelPremium = useFarmerSettingsStore((s) => s.cancelPremium)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isPremiumOpen, setIsPremiumOpen] = useState(false)
  const isPro = premiumPlan === 'pro'
  const handleActivatePremium = () => {
    activatePremium()
    notify(
      lang === 'te' ? 'Pro రైతు యాక్టివేట్ అయ్యింది!' : 'Pro Farmer activated!',
      lang === 'te'
        ? 'టెస్ట్ మోడ్‌లో Pro ప్లాన్ సేవ్ చేయబడింది: ప్రాధాన్యత లిస్టింగ్, జీరో కమిషన్, అడ్వాన్స్‌డ్ రిపోర్టులు.'
        : 'Pro plan saved in test mode: priority listings, zero commission and advanced reports.',
      'success',
    )
    setIsPremiumOpen(false)
  }
  const handleCancelPremium = () => {
    cancelPremium()
    notify(
      lang === 'te' ? 'Free ప్లాన్‌కు మార్చబడింది' : 'Switched to Free plan',
      lang === 'te' ? 'మీ ప్లాన్ ఇప్పుడు Free.' : 'Your plan is now Free.',
      'info',
    )
    setIsPremiumOpen(false)
  }

  const speakSidebarItem = useCallback(
    (description: string, e: React.MouseEvent) => {
      e.stopPropagation()
      e.preventDefault()
      speakTelugu(description)
    },
    [speakTelugu],
  )

  useEffect(() => {
    initialize()
  }, [initialize])

  useEffect(() => {
    if (!hydrated || !initialized || initializing || authError) return
    if (!isAuthenticated || !user) {
      router.replace('/login')
    }
  }, [hydrated, initialized, initializing, authError, isAuthenticated, user, router])

  if (!hydrated || !initialized || initializing) {
    return <AuthLoadingScreen message={lang === 'te' ? 'డాష్‌బోర్డ్ లోడ్ అవుతోంది...' : 'Loading dashboard...'} />
  }

  if (authError) {
    return <AuthErrorScreen message={authError} onRetry={() => initialize(true)} />
  }

  if (!isAuthenticated || !user) {
    return <AuthLoadingScreen message={lang === 'te' ? 'లాగిన్ పేజీకి వెళ్తోంది...' : 'Redirecting to login...'} />
  }

  if (user.role !== 'FARMER') {
    return <AccessDeniedScreen requiredRole="FARMER" />
  }

  const navigation = [
    { name: 'Dashboard', href: '/farmer/dashboard', icon: LayoutDashboard, teName: 'డాష్‌బోర్డ్', teDesc: 'మీ ఫార్మ్ డాష్‌బోర్డ్‌ను వీక్షించండి' },
    { name: 'My Profile', href: '/farmer/profile', icon: User, teName: 'నా ప్రొఫైల్', teDesc: 'మీ ప్రొఫైల్ సమాచారాన్ని సవరించండి' },
    { name: 'My Products', href: '/farmer/products', icon: Package, teName: 'నా పంటలు', teDesc: 'మీ ఉత్పత్తులను నిర్వహించండి' },
    { name: 'Crop Listings', href: '/farmer/crops', icon: Sprout, teName: 'పంట జాబితాలు', teDesc: 'మీ పంట జాబితాలను చూడండి మరియు జోడించండి' },
    { name: 'Orders', href: '/farmer/orders', icon: ShoppingBag, teName: 'ఆర్డర్లు', teDesc: 'కస్టమర్ ఆర్డర్లను చూడండి' },
    { name: 'Payments', href: '/farmer/payments', icon: CreditCard, teName: 'చెల్లింపులు', teDesc: 'మీ డిలివరీ రాబడిని చూడండి' },
    { name: 'Messages', href: '/farmer/messages', icon: MessageSquare, teName: 'సందేశాలు', teDesc: 'కస్టమర్లతో సంభాషించండి' },
    { name: 'Reports', href: '/farmer/reports', icon: FileText, teName: 'నివేదికలు', teDesc: 'మీ విశ్లేషణ నివేదికలను చూడండి' },
    { name: 'Crop Advisory', href: '/farmer/advisory', icon: Leaf, teName: 'పంట సలహాలు', teDesc: 'పంట సలహాలు మరియు హెచ్చరికలు' },
    { name: 'Weather', href: '/farmer/weather', icon: CloudSun, teName: 'వాతావరణం', teDesc: 'మీ ప్రాంత వాతావరణం చూడండి' },
    { name: 'Settings', href: '/farmer/settings', icon: Settings, teName: 'సెట్టింగ్స్', teDesc: 'మీ అమరిక సెట్టింగ్స్‌ను సవరించండి' },
  ]

  return (
    <div className="min-h-screen bg-[#f8fafc]" suppressHydrationWarning>
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside
          className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-gradient-to-b from-[#14532d] via-[#166534] to-[#15803d] text-white flex flex-col transition-transform duration-300 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          {/* Logo & Branding */}
          <div className="p-6 pb-4 relative">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden absolute top-4 right-4 p-2 rounded-lg hover:bg-white/10 text-white"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="bg-white/10 backdrop-blur-sm p-2.5 rounded-xl border border-white/20">
                <Sprout className="h-6 w-6 text-green-300" />
              </div>
              <div>
                <span className="text-xl font-bold tracking-tight">FreshFarm</span>
                <p className="text-green-300/60 text-xs">Farmer Portal</p>
              </div>
            </div>
          </div>

          {/* User Greeting */}
          <div className="px-6 pb-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10 border-2 border-green-400/50">
                  <AvatarFallback className="bg-green-600 text-white font-bold">
                    {user.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{user.name}</p>
                  <p className="text-green-300/60 text-xs">Farmer Account</p>
                  {kyc.verified && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-green-400/90 px-2 py-0.5 text-[10px] font-bold text-[#14532d]">
                      <BadgeCheck className="h-3 w-3" />
                      {lang === 'te' ? 'ధృవీకరించబడిన రైతు' : 'Verified Farmer'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
            {(Array.isArray(navigation) ? navigation : []).map((item) => {
              const isActive = pathname === item.href || pathname?.startsWith(item.href + '/')
              const displayName = lang === 'te' ? item.teName : item.name
              const subtitle = lang === 'te' ? item.name : null
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-white/15 text-white shadow-sm'
                      : 'text-green-100/70 hover:bg-white/10 hover:text-white'
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <item.icon className={`h-5 w-5 ${isActive ? 'text-green-300' : ''}`} />
                  <span className="flex-1 min-w-0">
                    <span className="block truncate">{displayName}</span>
                    {subtitle && (
                      <span className="block text-[10px] text-green-200/50 font-normal truncate">
                        {subtitle}
                      </span>
                    )
                  }</span>
                  <button
                    type="button"
                    onClick={(e) => speakSidebarItem(item.teDesc, e)}
                    className="shrink-0 p-1 rounded hover:bg-white/10 transition-colors"
                    aria-label="వినండి"
                    title="వినండి"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-green-200/60 hover:text-green-200" />
                  </button>
                </Link>
              )
            })}
          </nav>

          {/* Logout */}
          <div className="px-3 pb-2">
            <button
              onClick={async () => { await logout(); router.push('/login') }}
              className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-red-300/80 hover:bg-red-500/20 hover:text-red-200 transition-all duration-200"
            >
              <LogOut className="h-5 w-5" />
              <span className="flex items-center gap-1.5">
                <span className="block truncate">
                  {lang === 'te' ? 'లాగౌట్' : 'Logout'}
                </span>
                {lang === 'te' && (
                  <span className="block text-[10px] text-red-200/50 font-normal truncate">
                    {t('logout')}
                  </span>
                )}
              </span>
            </button>
          </div>

          {/* Upgrade CTA */}
          <div className="p-4">
            <div className="bg-gradient-to-br from-green-400/20 to-emerald-500/20 backdrop-blur-sm rounded-xl p-4 border border-green-400/20">
              <div className="flex items-center gap-2 mb-2">
                {isPro ? (
                  <Crown className="h-4 w-4 text-yellow-300" />
                ) : (
                  <Sparkles className="h-4 w-4 text-green-300" />
                )}
                <span className="text-sm font-semibold text-white">
                  {isPro ? (lang === 'te' ? 'Pro రైతు' : 'Pro Farmer') : 'Go Premium'}
                </span>
              </div>
              <p className="text-green-200/60 text-xs mb-3 leading-relaxed">
                {isPro
                  ? lang === 'te'
                    ? 'Pro ప్లాన్ యాక్టివ్‌లో ఉంది. ప్రాధాన్యత లిస్టింగ్ & అడ్వాన్స్‌డ్ రిపోర్టులు ఆన్.'
                    : 'Pro plan is active. Priority listings & advanced reports are on.'
                  : 'Unlock analytics, priority listings & more'}
              </p>
              <Button
                type="button"
                onClick={() => setIsPremiumOpen(true)}
                className="w-full bg-green-400 hover:bg-green-300 text-[#14532d] font-bold text-sm h-9 rounded-lg shadow-lg shadow-green-500/20 transition-all hover:shadow-xl hover:shadow-green-500/30"
                size="sm"
              >
                {isPro ? (lang === 'te' ? 'ప్లాన్ చూడండి' : 'Manage Plan') : 'Upgrade Now'}
              </Button>
            </div>
          </div>
        </aside>

        {/* Sidebar overlay for mobile */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-gray-100">
            <div className="flex items-center justify-between h-16 px-3 sm:px-4 lg:px-8 gap-2">
              <div className="flex items-center gap-2 sm:gap-4 min-w-0">
                <button
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="lg:hidden p-2 rounded-xl hover:bg-gray-100 transition-colors shrink-0"
                >
                  {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
                <div>
                  <h1 className="text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
                    {lang === 'te' ? 'మళ్లీ స్వాగతం' : 'Welcome back'}, {user.name.split(' ')[0]}! 🌱
                    <button
                      type="button"
                      onClick={() => {
                        const summary =
                          lang === 'te'
                            ? `${user.name}గారు, మీ ఫార్మ్ పోర్టల్‌కు స్వాగతం. ఈ రోజు మీ వ్యవసాయ కార్యకలాపాలను చూడండి.`
                            : `Welcome ${user.name.split(' ')[0]}, to your farm portal. Here's what's happening with your farm today.`;
                        speakTelugu(summary);
                      }}
                      className="shrink-0 p-1 rounded hover:bg-gray-100 transition-colors"
                      aria-label="వినండి"
                      title="వినండి"
                    >
                      <Volume2 className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                    </button>
                  </h1>
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    {lang === 'te' ? 'మీ ఫార్మ్ వ్యవసాయ కార్యకలాపాలు ఇవే' : "Here's what's happening with your farm today"}
                    <span className="text-[10px] text-gray-400 italic">({lang === 'te' ? 'EN' : 'తెలుగు'})</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* Notification Bell */}
                <NotificationBell role="farmer" userId={user.id} href="/farmer/dashboard" />

                {/* Profile Chip */}
                <div className="hidden md:flex items-center gap-3 pl-3 border-l border-gray-200">
                  <Avatar className="h-9 w-9 border-2 border-farmer-200">
                    <AvatarFallback className="bg-farmer-100 text-farmer-700 font-bold text-sm">
                      {user.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden sm:block">
                    <p className="text-sm font-semibold text-gray-900">{user.name}</p>
                    <p className="text-xs text-gray-500">Farmer</p>
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={async () => { await logout(); router.push('/login') }}
                  className="text-gray-500 hover:text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 min-w-0 p-3 sm:p-4 lg:p-8">
            {profileWarning && <ProfileWarningBanner message={profileWarning} onRetry={() => initialize(true)} />}
            {children}
          </main>
        </div>
      </div>

      <Toaster />
      <FarmerAssistant />
      <FreshFarmAIAgent />

      {/* Premium Plans Dialog */}
      <Dialog open={isPremiumOpen} onOpenChange={setIsPremiumOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-green-600" />
              {lang === 'te' ? 'ప్రీమియం ప్లాన్లు' : 'Premium Plans'}
            </DialogTitle>
            <DialogDescription>
              {lang === 'te'
                ? 'మీ పంట అమ్మకాలకు ఎక్కువ అవకాశాలు పొందండి. టెస్ట్ మోడ్ యాక్టివేషన్ స్థానికంగా సేవ్ అవుతుంది.'
                : 'Get more reach for your produce. Test-mode activation is saved locally.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
            {/* Free plan */}
            <div className={`rounded-2xl border p-5 space-y-3 ${!isPro ? 'border-green-500 bg-green-50/40' : 'border-gray-200'}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900">{lang === 'te' ? 'ఫ్రీ రైతు' : 'Free Farmer'}</h3>
                {!isPro && <Badge variant="success">{lang === 'te' ? 'ప్రస్తుత ప్లాన్' : 'Current Plan'}</Badge>}
              </div>
              <p className="text-3xl font-bold text-gray-900">₹0<span className="text-sm font-normal text-gray-500">/{lang === 'te' ? 'నెల' : 'mo'}</span></p>
              <ul className="space-y-2 text-sm text-gray-700">
                <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />{lang === 'te' ? 'ఉత్పత్తులు లిస్ట్ చేయండి' : 'List your products'}</li>
                <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />{lang === 'te' ? 'ఆర్డర్లు & చెల్లింపులు' : 'Orders & payments'}</li>
                <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />{lang === 'te' ? 'ప్రామాణిక మార్కెట్ లిస్టింగ్' : 'Standard marketplace listing'}</li>
              </ul>
              {isPro ? (
                <Button type="button" variant="outline" className="w-full" onClick={handleCancelPremium}>
                  {lang === 'te' ? 'ఫ్రీ ప్లాన్‌కు మారండి' : 'Switch to Free'}
                </Button>
              ) : (
                <Button type="button" variant="outline" className="w-full" disabled>
                  {lang === 'te' ? 'ప్రస్తుత ప్లాన్' : 'Current Plan'}
                </Button>
              )}
            </div>

            {/* Pro plan */}
            <div className={`rounded-2xl border p-5 space-y-3 relative overflow-hidden ${isPro ? 'border-green-500 bg-green-50/40' : 'border-amber-300 bg-amber-50/30'}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-1.5">
                  <Crown className="h-5 w-5 text-amber-500" />
                  {lang === 'te' ? 'ప్రో రైతు' : 'Pro Farmer'}
                </h3>
                {isPro && <Badge variant="success">{lang === 'te' ? 'యాక్టివ్' : 'Active'}</Badge>}
              </div>
              <p className="text-3xl font-bold text-gray-900">₹299<span className="text-sm font-normal text-gray-500">/{lang === 'te' ? 'నెల' : 'mo'}</span></p>
              <ul className="space-y-2 text-sm text-gray-700">
                <li className="flex items-start gap-2"><Sparkles className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />{lang === 'te' ? 'ప్రాధాన్యత లిస్టింగ్ (Priority Listings)' : 'Priority listings'}</li>
                <li className="flex items-start gap-2"><Sparkles className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />{lang === 'te' ? 'జీరో కమిషన్ (0%)' : 'Zero commission (0%)'}</li>
                <li className="flex items-start gap-2"><Sparkles className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />{lang === 'te' ? 'అడ్వాన్స్‌డ్ రిపోర్టులు & విశ్లేషణ' : 'Advanced reports & analytics'}</li>
              </ul>
              {isPro ? (
                <Button type="button" variant="outline" className="w-full" disabled>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  {lang === 'te' ? 'ప్రో యాక్టివ్‌లో ఉంది' : 'Pro Active'}
                </Button>
              ) : (
                <Button
                  type="button"
                  className="w-full bg-green-600 hover:bg-green-700 text-white"
                  onClick={handleActivatePremium}
                >
                  <Crown className="h-4 w-4 mr-2" />
                  {lang === 'te' ? 'అప్‌గ్రేడ్ చేయండి (టెస్ట్ మోడ్)' : 'Upgrade Now (Test Mode)'}
                </Button>
              )}
            </div>
          </div>
          <p className="text-xs text-gray-500">
            {lang === 'te'
              ? 'గమనిక: ఇది టెస్ట్ మోడ్ యాక్టివేషన్. మీ ప్లాన్ బ్రౌజర్‌లో సేవ్ అవుతుంది.'
              : 'Note: this is a test-mode activation. Your plan is saved in the browser.'}
          </p>
        </DialogContent>
      </Dialog>
    </div>
  )
}

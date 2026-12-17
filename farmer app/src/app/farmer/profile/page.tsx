'use client'

import { useState, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { useAuthStore } from '@/stores/auth-store'
import { useI18nStore } from '@/stores/i18n-store'
import { useFarmerSettingsStore } from '@/stores/farmer-settings-store'
import { notify } from '@/lib/notify'
import { useTeluguSpeech } from '@/hooks/useTeluguSpeech'
import {
  User,
  Phone,
  Mail,
  MapPin,
  Sprout,
  Wheat,
  Calendar,
  Edit3,
  Save,
  X,
  Star,
  Shield,
  Tractor,
  Volume2,
  BadgeCheck,
  Landmark,
  CheckCircle2
} from 'lucide-react'

const farmDetails = {
  farmName: 'Green Valley Farm',
  acresOwned: 25.5,
  primaryCrops: ['Tomato', 'Potato', 'Onion', 'Carrot'],
  farmLocation: 'Nashik, Maharashtra, India',
  establishedYear: 2018,
  certifications: ['Organic Certified', 'Good Agricultural Practices'],
  description:
    'A family-owned organic farm dedicated to sustainable agriculture and providing fresh, chemical-free produce to local communities.',
}

export default function FarmerProfilePage() {
  const { user, updateProfile } = useAuthStore()
  const { lang } = useI18nStore()
  const kyc = useFarmerSettingsStore((s) => s.kyc)
  const submitKyc = useFarmerSettingsStore((s) => s.submitKyc)
  const { speakTelugu } = useTeluguSpeech()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [kycForm, setKycForm] = useState({
    aadhaar: '',
    bankName: '',
    accountHolder: user?.name || '',
    accountNumber: '',
    ifsc: '',
  })
  const [kycError, setKycError] = useState<string | null>(null)

  const handleKycSubmit = () => {
    const aadhaarDigits = kycForm.aadhaar.replace(/\D/g, '')
    const accountDigits = kycForm.accountNumber.replace(/\D/g, '')
    if (aadhaarDigits.length !== 12) {
      setKycError(lang === 'te' ? 'ఆధార్ నంబర్ 12 అంకెలు ఉండాలి.' : 'Aadhaar number must be 12 digits.')
      return
    }
    if (!kycForm.bankName.trim() || !kycForm.accountHolder.trim() || accountDigits.length < 6 || !kycForm.ifsc.trim()) {
      setKycError(
        lang === 'te'
          ? 'బ్యాంకు పేరు, ఖాతాదారు పేరు, ఖాతా నంబర్ మరియు IFSC నింపండి.'
          : 'Please fill bank name, account holder, account number and IFSC.',
      )
      return
    }
    setKycError(null)
    submitKyc({
      aadhaar: aadhaarDigits,
      bankName: kycForm.bankName,
      accountHolder: kycForm.accountHolder,
      accountNumber: accountDigits,
      ifsc: kycForm.ifsc,
    })
    setKycForm({ aadhaar: '', bankName: '', accountHolder: user?.name || '', accountNumber: '', ifsc: '' })
    notify(
      lang === 'te' ? 'KYC ధృవీకరణ పూర్తయింది' : 'KYC verification complete',
      lang === 'te' ? 'మీరు ఇప్పుడు ధృవీకరించబడిన రైతు.' : 'You are now a Verified Farmer.',
      'success',
    )
  }
  const [editForm, setEditForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    farmName: farmDetails.farmName,
    acresOwned: farmDetails.acresOwned.toString(),
  })

  const handleSave = () => {
    updateProfile({
      name: editForm.name,
      phone: editForm.phone,
      address: editForm.address,
    })
    setIsEditOpen(false)
  }

  if (!user) return null

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          {lang === 'te' ? 'నా ప్రొఫైల్' : 'My Profile'}
          <button
            type="button"
            onClick={() => speakTelugu(
              lang === 'te'
                ? 'మీ ప్రొఫైల్ సమాచారాన్ని చూడండి మరియు సవరించండి.'
                : 'View and edit your profile information.'
            )}
            className="shrink-0 p-1 rounded hover:bg-gray-100 transition-colors"
            aria-label="వినండి"
            title="వినండి"
          >
            <Volume2 className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </button>
        </h1>
        <p className="text-gray-500">
          {lang === 'te' ? 'మీ పంట ప్రొఫైల్ మరియు సమాచారాన్ని నిర్వహించండి' : 'Manage your farm profile and information'}
        </p>
      </div>

      {/* Profile Header Card */}
      <Card className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-[#14532d] via-[#166534] to-[#15803d] relative">
          <div className="absolute inset-0 bg-[url('/images/farm-pattern.svg')] opacity-10" />
        </div>
        <CardContent className="relative px-6 pb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4 -mt-12">
            <Avatar className="h-24 w-24 border-4 border-white shadow-lg">
              <AvatarFallback className="bg-farmer-100 text-farmer-700 text-2xl font-bold">
                {user.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .substring(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 pt-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-2xl font-bold text-gray-900">{user.name}</h2>
                {kyc.verified ? (
                  <Badge className="bg-green-600 text-white hover:bg-green-600 flex items-center gap-1">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    {lang === 'te' ? 'ధృవీకరించబడిన రైతు' : 'Verified Farmer'}
                  </Badge>
                ) : (
                  <Shield className="h-5 w-5 text-gray-400" />
                )}
              </div>
              <p className="text-gray-500 text-sm mt-0.5">{farmDetails.farmName}</p>
            </div>
            <Button
              onClick={() => setIsEditOpen(true)}
              className="bg-farmer-600 hover:bg-farmer-700 text-white"
            >
              <Edit3 className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          </div>

          {/* Contact Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-50">
                <Mail className="h-4 w-4 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-gray-400">Email</p>
                <p className="text-sm font-medium text-gray-700">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-50">
                <Phone className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-gray-400">Phone</p>
                <p className="text-sm font-medium text-gray-700">{user.phone || 'Not provided'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-orange-50">
                <MapPin className="h-4 w-4 text-orange-600" />
              </div>
              <div>
                <p className="text-xs text-gray-400">Location</p>
                <p className="text-sm font-medium text-gray-700">
                  {user.address || farmDetails.farmLocation}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KYC Verification */}
      <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Shield className="h-5 w-5 text-green-600" />
            {lang === 'te' ? 'KYC ధృవీకరణ' : 'KYC Verification'}
            {kyc.verified && (
              <Badge className="bg-green-100 text-green-800 hover:bg-green-100 ml-auto flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {lang === 'te' ? 'ధృవీకరించబడింది' : 'Verified'}
              </Badge>
            )}
          </CardTitle>
          <p className="text-xs text-gray-500">
            {lang === 'te'
              ? 'టెస్ట్ మోడ్: వివరాలు మీ పరికరంలో మాత్రమే స్థానికంగా సేవ్ అవుతాయి.'
              : 'Test mode: details are stored locally on your device only.'}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {kyc.verified ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-green-50 border border-green-100">
                <BadgeCheck className="h-5 w-5 text-green-600 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-green-800">
                    {lang === 'te' ? 'ధృవీకరించబడిన రైతు / Verified Farmer' : 'Verified Farmer / ధృవీకరించబడిన రైతు'}
                  </p>
                  {kyc.submittedAt && (
                    <p className="text-xs text-green-700">
                      {lang === 'te' ? 'ధృవీకరించిన తేదీ:' : 'Verified on:'}{' '}
                      {new Date(kyc.submittedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="p-3 rounded-lg bg-gray-50">
                  <p className="text-xs text-gray-500">{lang === 'te' ? 'ఆధార్ (మాస్క్ చేసినది)' : 'Aadhaar (masked)'}</p>
                  <p className="font-mono font-semibold text-gray-800">{kyc.aadhaarMasked}</p>
                </div>
                <div className="p-3 rounded-lg bg-gray-50">
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <Landmark className="h-3 w-3" /> {lang === 'te' ? 'బ్యాంకు / పాస్‌బుక్' : 'Bank / Passbook'}
                  </p>
                  <p className="font-semibold text-gray-800">{kyc.bankName}</p>
                  <p className="text-xs text-gray-500">
                    {kyc.accountHolder} • ••••{kyc.accountLast4} • {kyc.ifsc}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="kycAadhaar">{lang === 'te' ? 'ఆధార్ నంబర్ (12 అంకెలు)' : 'Aadhaar Number (12 digits)'}</Label>
                <Input
                  id="kycAadhaar"
                  inputMode="numeric"
                  maxLength={12}
                  value={kycForm.aadhaar}
                  onChange={(e) => setKycForm({ ...kycForm, aadhaar: e.target.value.replace(/\D/g, '').slice(0, 12) })}
                  placeholder="1234 5678 9012"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="kycBank">{lang === 'te' ? 'బ్యాంకు పేరు' : 'Bank Name'}</Label>
                <Input
                  id="kycBank"
                  value={kycForm.bankName}
                  onChange={(e) => setKycForm({ ...kycForm, bankName: e.target.value })}
                  placeholder={lang === 'te' ? 'ఉదా: స్టేట్ బ్యాంక్ ఆఫ్ ఇండియా' : 'e.g. State Bank of India'}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="kycHolder">{lang === 'te' ? 'ఖాతాదారు పేరు' : 'Account Holder Name'}</Label>
                <Input
                  id="kycHolder"
                  value={kycForm.accountHolder}
                  onChange={(e) => setKycForm({ ...kycForm, accountHolder: e.target.value })}
                  placeholder={lang === 'te' ? 'పాస్‌బుక్ లో ఉన్న పేరు' : 'Name as per passbook'}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="kycAccount">{lang === 'te' ? 'ఖాతా నంబర్' : 'Account Number'}</Label>
                <Input
                  id="kycAccount"
                  inputMode="numeric"
                  value={kycForm.accountNumber}
                  onChange={(e) => setKycForm({ ...kycForm, accountNumber: e.target.value.replace(/\D/g, '') })}
                  placeholder={lang === 'te' ? 'బ్యాంకు ఖాతా నంబర్' : 'Bank account number'}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="kycIfsc">IFSC</Label>
                <Input
                  id="kycIfsc"
                  value={kycForm.ifsc}
                  onChange={(e) => setKycForm({ ...kycForm, ifsc: e.target.value.toUpperCase() })}
                  placeholder="SBIN0001234"
                />
              </div>
              {kycError && (
                <p className="sm:col-span-2 text-sm text-red-600">{kycError}</p>
              )}
              <div className="sm:col-span-2 flex justify-end">
                <Button onClick={handleKycSubmit} className="bg-farmer-600 hover:bg-farmer-700 text-white">
                  <Shield className="h-4 w-4 mr-2" />
                  {lang === 'te' ? 'KYC సమర్పించి ధృవీకరించండి' : 'Submit KYC & Verify'}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Farm Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Tractor className="h-5 w-5 text-farmer-600" />
              {lang === 'te' ? 'పంట వివరాలు' : 'Farm Details'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-gray-50">
                <div className="flex items-center gap-2 mb-2">
                  <Wheat className="h-4 w-4 text-amber-500" />
                  <span className="text-xs font-medium text-gray-500">Acres Owned</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">{farmDetails.acresOwned}</p>
              </div>
              <div className="p-4 rounded-xl bg-gray-50">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="h-4 w-4 text-blue-500" />
                  <span className="text-xs font-medium text-gray-500">Established</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">{farmDetails.establishedYear}</p>
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">Farm Location</p>
              <div className="flex items-center gap-2 text-gray-700">
                <MapPin className="h-4 w-4 text-orange-500" />
                <span className="text-sm">{farmDetails.farmLocation}</span>
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">Description</p>
              <p className="text-sm text-gray-600 leading-relaxed">{farmDetails.description}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Sprout className="h-5 w-5 text-green-600" />
              {lang === 'te' ? 'ప్రాథమిక పంటలు' : 'Primary Crops'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {farmDetails.primaryCrops.map((crop) => (
                <span
                  key={crop}
                  className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-green-50 text-green-700 border border-green-100"
                >
                  🌱 {crop}
                </span>
              ))}
            </div>

            <div className="pt-4 border-t border-gray-100">
              <p className="text-xs font-medium text-gray-500 mb-3">Certifications</p>
              <div className="space-y-2">
                {farmDetails.certifications.map((cert) => (
                  <div
                    key={cert}
                    className="flex items-center gap-2 p-3 rounded-lg bg-green-50 border border-green-100"
                  >
                    <Shield className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium text-green-700">{cert}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100">
              <p className="text-xs font-medium text-gray-500 mb-2">Account Rating</p>
              <div className="flex items-center gap-2">
                <div className="flex items-center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-5 w-5 ${
                        star <= 4 ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm font-medium text-gray-700">4.8 (128 reviews)</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Edit Profile Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{lang === 'te' ? 'ప్రొఫైల్ సవరించండి' : 'Edit Profile'}</DialogTitle>
            <DialogDescription>
              {lang === 'te' ? 'కింద మీ ప్రొఫైల్ సమాచారాన్ని అప్‌డేట్ చేయండి.' : 'Update your profile information below.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="name">{lang === 'te' ? 'పూర్తి పేరు' : 'Full Name'}</Label>
              <Input
                id="name"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                placeholder={lang === 'te' ? 'మీ పేరు రాయండి' : 'Enter your name'}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">{lang === 'te' ? 'ఫోన్ నంబర్' : 'Phone Number'}</Label>
              <Input
                id="phone"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                placeholder={lang === 'te' ? 'మీ ఫోన్ నంబర్ రాయండి' : 'Enter your phone number'}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">{lang === 'te' ? 'చిరునామా / ప్రదేశం' : 'Address / Location'}</Label>
              <Input
                id="address"
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                placeholder={lang === 'te' ? 'మీ చిరునామా రాయండి' : 'Enter your address'}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="farmName">{lang === 'te' ? 'పంట పేరు' : 'Farm Name'}</Label>
              <Input
                id="farmName"
                value={editForm.farmName}
                onChange={(e) => setEditForm({ ...editForm, farmName: e.target.value })}
                placeholder={lang === 'te' ? 'మీ పంట పేరు రాయండి' : 'Enter your farm name'}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="acres">{lang === 'te' ? 'కనీసం భూమి (ఎకరాలు)' : 'Acres Owned'}</Label>
              <Input
                id="acres"
                type="number"
                value={editForm.acresOwned}
                onChange={(e) => setEditForm({ ...editForm, acresOwned: e.target.value })}
                placeholder={lang === 'te' ? 'ఎకరాలు రాయండి' : 'Enter acres owned'}
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>
              <X className="h-4 w-4 mr-1" />
              {lang === 'te' ? 'రద్దు చేయండి' : 'Cancel'}
            </Button>
            <Button onClick={handleSave} className="bg-farmer-600 hover:bg-farmer-700 text-white">
              <Save className="h-4 w-4 mr-1" />
              {lang === 'te' ? 'మార్పులు సేవ్ చేయండి' : 'Save Changes'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

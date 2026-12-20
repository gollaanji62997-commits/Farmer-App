'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Camera, Check, Globe, MapPin, Phone, Sprout, User } from 'lucide-react'
import { ROLE_LABELS, useUserStore, type AppRole } from '@/stores/useUserStore'
import { mergeProfile, useProfileStore } from '@/stores/useProfileStore'
import { useAuthStore } from '@/stores/auth-store'
import { notify } from '@/lib/notify'

const MAX_PHOTO_EDGE = 320

/** Read a picked image and shrink it, so the data URL fits in localStorage. */
async function fileToAvatar(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read the image'))
    reader.readAsDataURL(file)
  })

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('Could not load the image'))
      img.src = dataUrl
    })
    const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(image.width, image.height))
    const width = Math.max(1, Math.round(image.width * scale))
    const height = Math.max(1, Math.round(image.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return dataUrl
    ctx.drawImage(image, 0, 0, width, height)
    return canvas.toDataURL('image/jpeg', 0.82)
  } catch {
    return dataUrl
  }
}

/** Save to Supabase for real login. Best effort: the local copy always works. */
async function saveToSupabase(
  name: string,
  place: string,
  phone: string,
  avatar: string | null,
): Promise<boolean> {
  try {
    const { supabase } = await import('@/lib/supabase')
    const { data } = await supabase.auth.getUser()
    const userId = data?.user?.id
    if (!userId) return false

    await supabase.auth.updateUser({ data: { full_name: name, phone, village: place } })
    const { error } = await supabase
      .from('profiles')
      .upsert({ id: userId, full_name: name, phone, village: place }, { onConflict: 'id' })
    if (error) {
      console.warn('Profile save to Supabase failed:', error.message)
      return false
    }
    if (avatar && avatar.startsWith('data:')) {
      // The profiles table may not have this column. Ignore the error when it does not.
      const { error: avatarError } = await supabase
        .from('profiles')
        .update({ avatar_url: avatar })
        .eq('id', userId)
      if (avatarError) {
        console.warn('Avatar save to Supabase skipped:', avatarError.message)
      }
    }
    return true
  } catch (error) {
    console.warn('Supabase profile save skipped:', error)
    return false
  }
}

export default function ProfilePage() {
  const router = useRouter()
  const role = useUserStore((s) => s.role)
  const edits = useProfileStore((s) => s.edits[role])
  const saveEdits = useProfileStore((s) => s.saveEdits)
  const resetEdits = useProfileStore((s) => s.resetEdits)
  const authUser = useAuthStore((s) => s.user)
  const updateAuthProfile = useAuthStore((s) => s.updateProfile)

  const profile = mergeProfile(role, edits)
  const fileRef = useRef<HTMLInputElement>(null)
  const [mounted, setMounted] = useState(false)
  const [name, setName] = useState(profile.name)
  const [place, setPlace] = useState(profile.place)
  const [phone, setPhone] = useState(edits?.phone ?? authUser?.phone ?? '')
  const [avatar, setAvatar] = useState<string | null>(edits?.avatar ?? null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Fill the form from the saved profile once localStorage is ready.
  useEffect(() => {
    if (!mounted) return
    setName(profile.name)
    setPlace(profile.place)
    setPhone(edits?.phone ?? authUser?.phone ?? '')
    setAvatar(edits?.avatar ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted])

  const handlePhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose an image file.')
      return
    }
    if (file.size > 12 * 1024 * 1024) {
      setPhotoError('This photo is too big. Choose a photo under 12 MB.')
      return
    }
    try {
      const dataUrl = await fileToAvatar(file)
      setAvatar(dataUrl)
      setPhotoError(null)
      setSaved(false)
    } catch {
      setPhotoError('Could not read this photo. Try another one.')
    }
  }

  const handleSave = async () => {
    const cleanName = name.trim()
    if (cleanName.length < 2) {
      notify('Name is too short', 'Please write your full name.', 'error')
      return
    }
    setSaving(true)
    saveEdits(role, {
      name: cleanName,
      place: place.trim(),
      phone: phone.trim(),
      avatar,
    })
    updateAuthProfile({ name: cleanName, phone: phone.trim(), address: place.trim() })
    const cloud = await saveToSupabase(cleanName, place.trim(), phone.trim(), avatar)
    setSaving(false)
    setSaved(true)
    notify(
      'Profile saved',
      cloud ? 'Your profile is saved on this device and in your account.' : 'Your profile is saved on this device.',
      'success',
    )
  }

  const previewName = name.trim() || profile.name
  const initials = previewName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  if (!mounted) {
    return <div className="min-h-screen bg-[#F2F7F4]" />
  }

  return (
    <div className="min-h-screen bg-[#F2F7F4] pb-10 text-gray-900">
      <div className="mx-auto w-full max-w-md px-4 pt-4">
        <div className="mb-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-emerald-100 bg-white text-gray-700 shadow-sm transition-colors hover:text-[#15803D]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg font-extrabold leading-tight tracking-tight">Edit Profile</h1>
            <p className="text-[11px] font-medium text-gray-500">
              {ROLE_LABELS[role as AppRole]} account · changes save on this device
            </p>
          </div>
        </div>

        <section className="rounded-3xl border border-emerald-100/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Upload profile photo"
              className="relative rounded-full ring-4 ring-emerald-50 transition-transform active:scale-95"
            >
              {avatar ? (
                <img
                  src={avatar}
                  alt="Profile photo preview"
                  width={112}
                  height={112}
                  className="h-28 w-28 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-emerald-100 text-2xl font-extrabold text-[#15803D]">
                  {initials || <Sprout className="h-8 w-8" />}
                </span>
              )}
              <span className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#15803D] text-white shadow-md">
                <Camera className="h-4 w-4" />
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="user"
              className="hidden"
              onChange={handlePhoto}
            />
            <p className="mt-3 text-sm font-bold text-gray-900">{previewName}</p>
            <p className="text-[11px] text-gray-500">{place.trim() || profile.place}</p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-[#15803D] transition-colors hover:bg-emerald-100"
              >
                <Camera className="h-3.5 w-3.5" />
                Change photo
              </button>
              {avatar && (
                <button
                  type="button"
                  onClick={() => {
                    setAvatar(null)
                    setSaved(false)
                  }}
                  className="rounded-full border border-gray-200 px-3 py-1.5 text-[11px] font-semibold text-gray-500 transition-colors hover:text-gray-800"
                >
                  Remove
                </button>
              )}
            </div>
            {photoError && (
              <p className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] text-rose-700">
                {photoError}
              </p>
            )}
          </div>

          <div className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-gray-700">
                <User className="h-3.5 w-3.5 text-[#15803D]" /> Full Name
              </span>
              <input
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  setSaved(false)
                }}
                placeholder="Write your full name"
                className="w-full rounded-xl border border-emerald-100 bg-[#F7FAF7] px-3.5 py-2.5 text-sm font-medium text-gray-900 outline-none transition-colors focus:border-[#15803D] focus:bg-white"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-gray-700">
                <MapPin className="h-3.5 w-3.5 text-[#15803D]" /> Village / District
              </span>
              <input
                value={place}
                onChange={(event) => {
                  setPlace(event.target.value)
                  setSaved(false)
                }}
                placeholder="e.g. Madanapalle, Annamayya"
                className="w-full rounded-xl border border-emerald-100 bg-[#F7FAF7] px-3.5 py-2.5 text-sm font-medium text-gray-900 outline-none transition-colors focus:border-[#15803D] focus:bg-white"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-gray-700">
                <Phone className="h-3.5 w-3.5 text-[#15803D]" /> Phone Number
              </span>
              <input
                value={phone}
                inputMode="tel"
                onChange={(event) => {
                  setPhone(event.target.value)
                  setSaved(false)
                }}
                placeholder="10 digit mobile number"
                className="w-full rounded-xl border border-emerald-100 bg-[#F7FAF7] px-3.5 py-2.5 text-sm font-medium text-gray-900 outline-none transition-colors focus:border-[#15803D] focus:bg-white"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#166534] disabled:opacity-60"
          >
            {saved ? <Check className="h-4 w-4" /> : null}
            {saving ? 'Saving...' : saved ? 'Saved' : 'Save Profile'}
          </button>

          <div className="mt-3 flex items-center justify-between">
            <Link
              href="/language?from=settings"
              className="text-[11px] font-bold text-[#15803D] underline-offset-2 hover:underline"
            >
              Change language
            </Link>
            <Link
              href="/"
              className="text-[11px] font-bold text-[#15803D] underline-offset-2 hover:underline"
            >
              Back to home
            </Link>
            <button
              type="button"
              onClick={() => {
                resetEdits(role)
                const base = mergeProfile(role, null)
                setName(base.name)
                setPlace(base.place)
                setPhone('')
                setAvatar(null)
                setSaved(false)
                notify('Profile reset', 'Your demo profile is back to default.', 'info')
              }}
              className="text-[11px] font-semibold text-gray-400 hover:text-gray-700"
            >
              Reset to default
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}

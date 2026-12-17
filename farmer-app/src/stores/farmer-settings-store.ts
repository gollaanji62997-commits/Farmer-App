import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface KycData {
  submitted: boolean
  verified: boolean
  aadhaarMasked: string
  aadhaarLast4: string
  bankName: string
  accountHolder: string
  accountLast4: string
  ifsc: string
  submittedAt: string | null
}

const emptyKyc: KycData = {
  submitted: false,
  verified: false,
  aadhaarMasked: '',
  aadhaarLast4: '',
  bankName: '',
  accountHolder: '',
  accountLast4: '',
  ifsc: '',
  submittedAt: null,
}

interface FarmerSettingsState {
  kyc: KycData
  premiumPlan: 'free' | 'pro'
  premiumActivatedAt: string | null
  submitKyc: (data: {
    aadhaar: string
    bankName: string
    accountHolder: string
    accountNumber: string
    ifsc: string
  }) => void
  resetKyc: () => void
  activatePremium: () => void
  cancelPremium: () => void
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}

export const useFarmerSettingsStore = create<FarmerSettingsState>()(
  persist(
    (set) => ({
      kyc: emptyKyc,
      premiumPlan: 'free',
      premiumActivatedAt: null,

      submitKyc: (data) => {
        const aadhaarDigits = digitsOnly(data.aadhaar)
        const accountDigits = digitsOnly(data.accountNumber)
        const last4 = aadhaarDigits.slice(-4)
        const accountLast4 = accountDigits.slice(-4)
        set({
          kyc: {
            submitted: true,
            verified: true,
            aadhaarMasked: last4 ? `XXXX XXXX ${last4}` : '',
            aadhaarLast4: last4,
            bankName: data.bankName.trim(),
            accountHolder: data.accountHolder.trim(),
            accountLast4,
            ifsc: data.ifsc.trim().toUpperCase(),
            submittedAt: new Date().toISOString(),
          },
        })
      },

      resetKyc: () => set({ kyc: emptyKyc }),

      activatePremium: () =>
        set({ premiumPlan: 'pro', premiumActivatedAt: new Date().toISOString() }),

      cancelPremium: () => set({ premiumPlan: 'free', premiumActivatedAt: null }),
    }),
    { name: 'farmer-settings-storage' },
  ),
)

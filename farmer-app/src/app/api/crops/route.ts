import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

const CROP_COLUMNS = 'id, farmer_name, crop_name, price_per_kg, quantity_kg, location, created_at'

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('crops')
      .select(CROP_COLUMNS)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('crops GET error:', error)
      return NextResponse.json({ error: error.message || 'Could not load crops' }, { status: 500 })
    }

    return NextResponse.json({ crops: data ?? [] })
  } catch (error) {
    console.error('crops GET error:', error)
    return NextResponse.json({ error: 'Could not load crops' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null)
    const farmerName = String(body?.farmer_name ?? '').trim()
    const cropName = String(body?.crop_name ?? '').trim()
    const location = String(body?.location ?? '').trim()
    const pricePerKg = Number(body?.price_per_kg)
    const quantityKg = Number(body?.quantity_kg)

    if (
      !farmerName ||
      !cropName ||
      !location ||
      !Number.isFinite(pricePerKg) ||
      pricePerKg <= 0 ||
      !Number.isFinite(quantityKg) ||
      quantityKg <= 0
    ) {
      return NextResponse.json(
        { error: 'Fill farmer name, crop name, location, price and quantity.' },
        { status: 400 },
      )
    }

    const { data, error } = await supabase
      .from('crops')
      .insert([
        {
          farmer_name: farmerName,
          crop_name: cropName,
          price_per_kg: pricePerKg,
          quantity_kg: quantityKg,
          location,
        },
      ])
      .select(CROP_COLUMNS)
      .single()

    if (error) {
      console.error('crops POST error:', error)
      return NextResponse.json({ error: error.message || 'Could not save the crop' }, { status: 500 })
    }

    return NextResponse.json({ crop: data }, { status: 201 })
  } catch (error) {
    console.error('crops POST error:', error)
    return NextResponse.json({ error: 'Could not save the crop' }, { status: 500 })
  }
}

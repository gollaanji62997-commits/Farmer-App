import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { isValidUuid } from '@/lib/utils'

const CROP_COLUMNS = '*'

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

    const newCrop: Record<string, unknown> = {
      farmer_name: farmerName,
      crop_name: cropName,
      price_per_kg: pricePerKg,
      quantity_kg: quantityKg,
      location,
    }
    if (body?.farmer_id && isValidUuid(String(body.farmer_id))) newCrop.farmer_id = String(body.farmer_id)
    if (body?.category) newCrop.category = String(body.category)
    if (body?.image_url) newCrop.image_url = String(body.image_url)

    // Insert, retrying without any column the database does not have.
    let result: { data: any; error: any } = { data: null, error: null }
    const currentCrop: Record<string, unknown> = { ...newCrop }
    for (let attempt = 0; attempt < 10; attempt++) {
      result = await supabase
        .from('crops')
        .insert([currentCrop])
        .select(CROP_COLUMNS)
        .single()
      if (!result.error) break
      const msg = result.error.message || ''
      const match =
        msg.match(/Could not find the '([^']+)' column/) ||
        msg.match(/column [^.]*\.(\w+) does not exist/)
      const missingCol = match?.[1]
      if (missingCol && Object.prototype.hasOwnProperty.call(currentCrop, missingCol)) {
        delete currentCrop[missingCol]
        // keep newCrop in sync
        delete newCrop[missingCol]
        continue
      }
      break
    }

    const { data, error } = result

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

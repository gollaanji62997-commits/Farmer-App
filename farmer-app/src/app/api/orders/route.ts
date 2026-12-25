import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  // Delegate to the create handler by forwarding.
  const { POST: createPost } = await import('./create/route')
  return createPost(req)
}

export async function GET() {
  return NextResponse.json({ ok: true })
}

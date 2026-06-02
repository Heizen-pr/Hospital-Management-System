import { NextRequest, NextResponse } from "next/server"

const DAILY_API_URL = "https://api.daily.co/v1"

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.DAILY_API_KEY

    if (!apiKey) {
      return NextResponse.json(
        { error: "Daily.co API key not configured. Add DAILY_API_KEY to .env.local" },
        { status: 500 }
      )
    }

    const body = await req.json()
    const { roomName, isOwner = false } = body as {
      roomName: string
      isOwner?: boolean
    }

    if (!roomName) {
      return NextResponse.json({ error: "roomName required" }, { status: 400 })
    }

    // 1. Create or get the room
    const roomRes = await fetch(`${DAILY_API_URL}/rooms/${roomName}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
    })

    let room
    if (roomRes.status === 404) {
      // Room doesn't exist – create it
      const createRes = await fetch(`${DAILY_API_URL}/rooms`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: roomName,
          privacy: "private",
          properties: {
            exp: Math.floor(Date.now() / 1000) + 3600, // 1h expiry
            enable_chat: true,
            enable_knocking: false,
          },
        }),
      })
      if (!createRes.ok) {
        const err = await createRes.text()
        console.error("Daily room create error:", err)
        return NextResponse.json({ error: "Could not create room" }, { status: 500 })
      }
      room = await createRes.json()
    } else if (roomRes.ok) {
      room = await roomRes.json()
    } else {
      return NextResponse.json({ error: "Failed to fetch room" }, { status: 500 })
    }

    // 2. Create a meeting token for this participant
    const tokenRes = await fetch(`${DAILY_API_URL}/meeting-tokens`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        properties: {
          room_name: roomName,
          is_owner: isOwner,
          exp: Math.floor(Date.now() / 1000) + 3600,
          enable_screenshare: isOwner,
          start_video_off: false,
          start_audio_off: false,
        },
      }),
    })

    if (!tokenRes.ok) {
      const err = await tokenRes.text()
      console.error("Daily token error:", err)
      return NextResponse.json({ error: "Could not create meeting token" }, { status: 500 })
    }

    const tokenData = await tokenRes.json()

    return NextResponse.json({
      url: room.url,
      token: tokenData.token,
      roomName,
    })
  } catch (err) {
    console.error("Daily room error:", err)
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}

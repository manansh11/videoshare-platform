import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  console.log("TEST POST endpoint called")
  return NextResponse.json({ message: "Test POST works" })
}

export async function GET() {
  console.log("TEST GET endpoint called")
  return NextResponse.json({ message: "Test GET works" })
}
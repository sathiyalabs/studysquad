import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  CAMPUS_SESSION_COOKIE,
  isLocalhostRequest,
  verifyCampusSessionToken,
} from '@/lib/campus-otp';

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(CAMPUS_SESSION_COOKIE)?.value;
  const session = await verifyCampusSessionToken(
    token,
    isLocalhostRequest(request)
  );

  if (!session) {
    // 200 with authenticated:false, so signed-out visitors don't see an error in the console.
    return NextResponse.json(
      { authenticated: false, session: null },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    { authenticated: true, session },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

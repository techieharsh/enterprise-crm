import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const response = NextResponse.json({ success: true, redirectUrl: '/login' });
  response.cookies.delete('auth_session');
  return response;
}

export async function GET(req: NextRequest) {
  const url = new URL('/login', req.url);
  const response = NextResponse.redirect(url);
  response.cookies.delete('auth_session');
  return response;
}

import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export default process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
process.env.CLERK_SECRET_KEY
  ? clerkMiddleware()
  : () => NextResponse.next();

export const config = {
  matcher: [
    "/projects/:path*",
    "/onboarding/:path*",
    "/workspace/:path*",
    "/sign-in/:path*",
    "/sign-up/:path*",
  ],
};

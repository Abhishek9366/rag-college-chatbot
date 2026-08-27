import { NextRequest, NextResponse } from "next/server";
import { appConfig } from "@/lib/config";
import { signAuthToken, AUTH_COOKIE_NAME } from "@/lib/auth";
import { UserSession } from "@/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { email, password, role } = await req.json();

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    // Admin authentication
    if (role === "admin") {
      const isEmailMatch = email.toLowerCase() === appConfig.auth.adminEmail.toLowerCase();
      const isPassMatch = password === appConfig.auth.adminDefaultPassword;

      if (!isEmailMatch || !isPassMatch) {
        return NextResponse.json(
          { error: "Invalid Admin email or password" },
          { status: 401 }
        );
      }

      const adminUser: UserSession = {
        id: "admin-1",
        email: appConfig.auth.adminEmail,
        name: "Campus Administrator",
        role: "admin",
      };

      const token = signAuthToken(adminUser);
      const response = NextResponse.json({
        success: true,
        user: adminUser,
      });

      response.cookies.set({
        name: AUTH_COOKIE_NAME,
        value: token,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 7 days
      });

      return response;
    }

    // Student guest / authenticated session
    const studentUser: UserSession = {
      id: `student-${Date.now()}`,
      email: email || "student@campus.edu",
      name: email.split("@")[0] || "Student",
      role: "student",
    };

    const token = signAuthToken(studentUser);
    const response = NextResponse.json({
      success: true,
      user: studentUser,
    });

    response.cookies.set({
      name: AUTH_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Login failed" },
      { status: 500 }
    );
  }
}

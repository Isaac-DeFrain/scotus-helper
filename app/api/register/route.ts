/**
 * Email/password registration for the Credentials Auth.js provider.
 */

import { NextResponse } from "next/server";
import { z } from "zod";

import {
  EmailAlreadyExistsError,
  createUserWithPassword,
} from "@/src/db/users";
import { userSchema } from "@/src/auth/schemas";

const registerSchema = userSchema.pick({
  email: true,
  password: true,
  name: true,
});

/**
 * `POST /api/register`
 *
 * Creates a local user account. Sign-in is a separate Auth.js credentials call.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: z.prettifyError(parsed.error),
        },
        { status: 400 },
      );
    }

    const { email, password, name } = parsed.data;
    const user = await createUserWithPassword({ email, password, name });
    return NextResponse.json(
      { id: user.id, email: user.email, name: user.name },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof EmailAlreadyExistsError) {
      return NextResponse.json(
        { error: "An account with that email already exists." },
        { status: 409 },
      );
    }

    console.error("Error in /api/register:", error);
    return NextResponse.json(
      { error: "Failed to create account" },
      { status: 500 },
    );
  }
}

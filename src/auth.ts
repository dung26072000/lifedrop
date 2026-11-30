import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { authConfig } from "@/auth.config";

class InvalidLogin extends CredentialsSignin {
  code = "invalid";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      id: "staff",
      credentials: { email: {}, password: {} },
      async authorize(creds) {
        const email = String(creds?.email ?? "").trim().toLowerCase();
        const password = String(creds?.password ?? "");
        const user = await db.staffUser.findUnique({ where: { email } });
        if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
          throw new InvalidLogin();
        }
        return { id: user.id, name: user.name, email: user.email, kind: "staff", role: user.role };
      },
    }),
    Credentials({
      id: "donor",
      credentials: { cccd: {}, password: {} },
      async authorize(creds) {
        const cccd = String(creds?.cccd ?? "").trim();
        const password = String(creds?.password ?? "");
        const donor = await db.donor.findUnique({ where: { cccd } });
        if (!donor?.passwordHash || !(await bcrypt.compare(password, donor.passwordHash))) {
          throw new InvalidLogin();
        }
        return { id: donor.id, name: donor.fullName, kind: "donor" };
      },
    }),
  ],
});

import type { NextAuthConfig } from "next-auth";

/** Cấu hình dùng được ở Edge (middleware): không import Prisma/bcrypt ở đây. */
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.kind = user.kind;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.kind = token.kind as "staff" | "donor";
      session.user.role = token.role as "ADMIN" | "STAFF" | undefined;
      return session;
    },
  },
} satisfies NextAuthConfig;

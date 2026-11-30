import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    kind?: "staff" | "donor";
    role?: "ADMIN" | "STAFF";
  }
  interface Session {
    user: {
      id: string;
      kind: "staff" | "donor";
      role?: "ADMIN" | "STAFF";
    } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    kind?: "staff" | "donor";
    role?: "ADMIN" | "STAFF";
  }
}

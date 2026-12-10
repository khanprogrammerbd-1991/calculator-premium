import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";

export const auth = betterAuth({
  database: mongodbAdapter(db),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  onAPIError: {
    errorURL: "/login",
  },
  trustedOrigins: [
    "http://localhost:3000",
    "https://premium-calculator-orpin.vercel.app",
    ...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : []),
  ],
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": {
        window: 60,
        max: 10,
      },
      "/sign-up/email": {
        window: 60,
        max: 5,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
    minPasswordLength: 8,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      disableSignUp: true,
      disableImplicitSignUp: true,
    },
  },
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
      requireLocalEmailVerified: false,
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "member",
        input: false,
      },
      approved: {
        type: "boolean",
        defaultValue: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          return {
            data: {
              ...user,
              emailVerified: true,
            },
          };
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const userFilter = ObjectId.isValid(session.userId)
            ? { _id: new ObjectId(session.userId) }
            : { _id: session.userId };

          const user = await db.collection("user").findOne(userFilter);

          if (!user || (user.role !== "admin" && user.approved !== true)) {
            throw new APIError("FORBIDDEN", {
              message:
                "আপনার একাউন্টটি এখনো অ্যাডমিন অনুমোদনের অপেক্ষায় আছে। অনুমোদনের পর লগইন করতে পারবেন।",
            });
          }

          return { data: session };
        },
      },
    },
  },
});

export async function revokeUserSessions(userId) {
  if (!userId) return;
  const idStr = String(userId);
  const filters = [{ userId: idStr }];

  if (ObjectId.isValid(idStr)) {
    filters.push({ userId: new ObjectId(idStr) });
  }

  await db.collection("session").deleteMany({ $or: filters });
}
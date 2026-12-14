import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";

const resolvedBaseURL =
  process.env.BETTER_AUTH_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000");

export function isPlanExpired(planExpiresAt) {
  if (!planExpiresAt) return false;
  const expiry = new Date(planExpiresAt);
  if (Number.isNaN(expiry.getTime())) return false;
  return expiry.getTime() < Date.now();
}

export function resolveUserTier(user) {
  if (!user) return "guest";
  if (user.role === "admin") return "premium";
  if (user.approved !== true) return "guest";
  if (isPlanExpired(user.planExpiresAt)) return "expired";

  const rawPlan = String(user.plan || "pro").toLowerCase();
  return rawPlan === "premium" ? "premium" : "pro";
}

export const auth = betterAuth({
  database: mongodbAdapter(db),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: resolvedBaseURL,
  onAPIError: {
    errorURL: "/login",
  },
  trustedOrigins: [
    "http://localhost:3000",
    "https://premium-calculator-orpin.vercel.app",
    ...(resolvedBaseURL ? [resolvedBaseURL] : []),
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
      plan: {
        type: "string",
        defaultValue: "pro", // "pro" | "premium"
        input: false,
      },
      planExpiresAt: {
        type: "string",
        required: false,
        defaultValue: "",
        input: false,
      },
      mobile: {
        type: "string",
        required: true,
        input: true,
      },
      designation: {
        type: "string",
        required: false,
        defaultValue: "",
        input: true,
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const rawEmail = String(ctx.body?.email || "").trim().toLowerCase();
        if (rawEmail) {
          const escaped = rawEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const existingUser = await db.collection("user").findOne({
            email: { $regex: `^${escaped}$`, $options: "i" },
          });

          if (existingUser) {
            throw new APIError("UNPROCESSABLE_ENTITY", {
              message:
                "এই ইমেইলটি আগে থেকেই নিবন্ধিত আছে। অনুগ্রহ করে লগইন করুন।",
            });
          }
        }
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const cleanMobile = String(user.mobile || "")
            .replace(/[\s-]+/g, "")
            .trim();
          const cleanDesignation = String(user.designation || "")
            .trim()
            .slice(0, 80);

          if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(cleanMobile)) {
            throw new APIError("BAD_REQUEST", {
              message:
                "সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।",
            });
          }

          return {
            data: {
              ...user,
              mobile: cleanMobile,
              designation: cleanDesignation,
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

          if (user.role !== "admin" && isPlanExpired(user.planExpiresAt)) {
            await revokeUserSessions(session.userId);
            throw new APIError("FORBIDDEN", {
              message:
                "SUBSCRIPTION_EXPIRED: আপনার সাবস্ক্রিপশনের মেয়াদ শেষ হয়ে গেছে। পুনরায় ব্যবহার করতে অনুগ্রহ করে সাবস্ক্রিপশন পরিশোধ করুন (Pay Subscription)।",
            });
          }

          // Enforce 1 active device per user:
          // Revoke all previous sessions before creating this new login session
          await revokeUserSessions(session.userId);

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
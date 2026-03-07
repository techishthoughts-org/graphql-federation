import { GraphQLResolverMap } from "@apollo/subgraph/dist/schema-helper/resolverMap.js";
import { z } from "zod";
import { eq, avg } from "drizzle-orm";
import { db } from "../database/index.js";
import { users, reviews } from "../database/schema.js";
import {
  hashPassword,
  verifyPassword,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  type TokenUser,
} from "../services/auth.js";

interface Context {
  userId?: string;
  userRole?: string;
}

const registerSchema = z.object({
  email: z.string().email().max(255),
  name: z.string().min(1).max(255),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const createReviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(1).max(500),
  body: z.string().min(1),
});

const updateReviewSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  title: z.string().min(1).max(500).optional(),
  body: z.string().min(1).optional(),
});

function requireAuth(ctx: Context): string {
  if (!ctx.userId) throw new Error("Authentication required");
  return ctx.userId;
}

export const resolvers: GraphQLResolverMap<Context> = {
  Query: {
    me: async (_parent, _args, ctx) => {
      const userId = requireAuth(ctx);
      const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      return result[0] ?? null;
    },

    user: async (_parent, args: { id: string }) => {
      const result = await db.select().from(users).where(eq(users.id, args.id)).limit(1);
      return result[0] ?? null;
    },

    users: async () => {
      return db.select().from(users);
    },

    review: async (_parent, args: { id: string }) => {
      const result = await db
        .select()
        .from(reviews)
        .where(eq(reviews.id, args.id))
        .limit(1);
      return result[0] ?? null;
    },

    reviewsByProduct: async (_parent, args: { productId: string }) => {
      return db.select().from(reviews).where(eq(reviews.productId, args.productId));
    },
  },

  Mutation: {
    register: async (_parent, args: { input: z.infer<typeof registerSchema> }) => {
      const input = registerSchema.parse(args.input);

      const existing = await db
        .select()
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);
      if (existing.length > 0) throw new Error("Email already registered");

      const passwordHash = await hashPassword(input.password);

      const [user] = await db
        .insert(users)
        .values({
          email: input.email,
          name: input.name,
          passwordHash,
        })
        .returning();

      const tokenUser: TokenUser = { id: user.id, email: user.email, role: user.role };
      const accessToken = generateAccessToken(tokenUser);

      return { accessToken, user };
    },

    login: async (_parent, args: { input: z.infer<typeof loginSchema> }) => {
      const input = loginSchema.parse(args.input);

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);
      if (!user) throw new Error("Invalid credentials");

      const valid = await verifyPassword(input.password, user.passwordHash);
      if (!valid) throw new Error("Invalid credentials");

      const tokenUser: TokenUser = { id: user.id, email: user.email, role: user.role };
      const accessToken = generateAccessToken(tokenUser);

      return { accessToken, user };
    },

    refreshToken: async (_parent, _args, ctx) => {
      // In a real app, refresh token comes from cookie or header.
      // Here we read from X-Refresh-Token header via context.
      throw new Error("Use the REST /auth/refresh endpoint for token refresh");
    },

    createReview: async (_parent, args: { input: z.infer<typeof createReviewSchema> }, ctx) => {
      const userId = requireAuth(ctx);
      const input = createReviewSchema.parse(args.input);

      const [review] = await db
        .insert(reviews)
        .values({
          userId,
          productId: input.productId,
          rating: input.rating,
          title: input.title,
          body: input.body,
        })
        .returning();

      return review;
    },

    updateReview: async (
      _parent,
      args: { id: string; input: z.infer<typeof updateReviewSchema> },
      ctx
    ) => {
      const userId = requireAuth(ctx);
      const input = updateReviewSchema.parse(args.input);

      const [existing] = await db
        .select()
        .from(reviews)
        .where(eq(reviews.id, args.id))
        .limit(1);
      if (!existing) throw new Error("Review not found");
      if (existing.userId !== userId && ctx.userRole !== "admin") {
        throw new Error("Not authorized to update this review");
      }

      const updateData: Record<string, unknown> = { updatedAt: new Date() };
      if (input.rating !== undefined) updateData.rating = input.rating;
      if (input.title !== undefined) updateData.title = input.title;
      if (input.body !== undefined) updateData.body = input.body;

      const [updated] = await db
        .update(reviews)
        .set(updateData)
        .where(eq(reviews.id, args.id))
        .returning();

      return updated;
    },

    deleteReview: async (_parent, args: { id: string }, ctx) => {
      const userId = requireAuth(ctx);

      const [existing] = await db
        .select()
        .from(reviews)
        .where(eq(reviews.id, args.id))
        .limit(1);
      if (!existing) throw new Error("Review not found");
      if (existing.userId !== userId && ctx.userRole !== "admin") {
        throw new Error("Not authorized to delete this review");
      }

      await db.delete(reviews).where(eq(reviews.id, args.id));
      return true;
    },
  },

  User: {
    __resolveReference: async (ref: { id: string }) => {
      const [user] = await db.select().from(users).where(eq(users.id, ref.id)).limit(1);
      return user ?? null;
    },

    reviews: async (parent: { id: string }) => {
      return db.select().from(reviews).where(eq(reviews.userId, parent.id));
    },

    createdAt: (parent: { createdAt: Date }) => {
      return parent.createdAt.toISOString();
    },
  },

  Review: {
    __resolveReference: async (ref: { id: string }) => {
      const [review] = await db
        .select()
        .from(reviews)
        .where(eq(reviews.id, ref.id))
        .limit(1);
      return review ?? null;
    },

    user: async (parent: { userId: string }) => {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, parent.userId))
        .limit(1);
      return user;
    },

    createdAt: (parent: { createdAt: Date }) => {
      return parent.createdAt.toISOString();
    },
  },

  Product: {
    __resolveReference: (ref: { id: string }) => {
      return { id: ref.id };
    },

    reviews: async (parent: { id: string }) => {
      return db.select().from(reviews).where(eq(reviews.productId, parent.id));
    },

    averageRating: async (parent: { id: string }) => {
      const result = await db
        .select({ avg: avg(reviews.rating) })
        .from(reviews)
        .where(eq(reviews.productId, parent.id));
      const value = result[0]?.avg;
      return value ? parseFloat(String(value)) : null;
    },
  },
};

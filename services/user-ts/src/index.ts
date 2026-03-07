import "./instrumentation.js";

import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@apollo/server/express4";
import { buildSubgraphSchema } from "@apollo/subgraph";
import express from "express";
import cors from "cors";
import { z } from "zod";
import { eq } from "drizzle-orm";

import { typeDefs } from "./schema/typeDefs.js";
import { resolvers } from "./schema/resolvers.js";
import { db } from "./database/index.js";
import { users } from "./database/schema.js";
import { pushSchema } from "./database/migrate.js";
import {
  hashPassword,
  verifyPassword,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  type TokenUser,
} from "./services/auth.js";

interface Context {
  userId?: string;
  userRole?: string;
}

async function main(): Promise<void> {
  // Push schema to DB
  await pushSchema();

  const app = express();
  app.use(cors());
  app.use(express.json());

  // Health check
  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "user-ts" });
  });

  // REST auth endpoints
  const registerBodySchema = z.object({
    email: z.string().email().max(255),
    name: z.string().min(1).max(255),
    password: z.string().min(8).max(128),
  });

  app.post("/auth/register", async (req, res) => {
    try {
      const input = registerBodySchema.parse(req.body);

      const existing = await db
        .select()
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);
      if (existing.length > 0) {
        res.status(409).json({ error: "Email already registered" });
        return;
      }

      const passwordHash = await hashPassword(input.password);
      const [user] = await db
        .insert(users)
        .values({ email: input.email, name: input.name, passwordHash })
        .returning();

      const tokenUser: TokenUser = { id: user.id, email: user.email, role: user.role };
      const accessToken = generateAccessToken(tokenUser);
      const refreshTkn = await generateRefreshToken(tokenUser);

      res.status(201).json({ accessToken, refreshToken: refreshTkn, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ error: "Validation failed", details: err.issues });
        return;
      }
      console.error("Register error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  const loginBodySchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
  });

  app.post("/auth/login", async (req, res) => {
    try {
      const input = loginBodySchema.parse(req.body);

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);
      if (!user) {
        res.status(401).json({ error: "Invalid credentials" });
        return;
      }

      const valid = await verifyPassword(input.password, user.passwordHash);
      if (!valid) {
        res.status(401).json({ error: "Invalid credentials" });
        return;
      }

      const tokenUser: TokenUser = { id: user.id, email: user.email, role: user.role };
      const accessToken = generateAccessToken(tokenUser);
      const refreshTkn = await generateRefreshToken(tokenUser);

      res.json({ accessToken, refreshToken: refreshTkn, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ error: "Validation failed", details: err.issues });
        return;
      }
      console.error("Login error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/auth/refresh", async (req, res) => {
    try {
      const token = req.body?.refreshToken as string | undefined;
      if (!token) {
        res.status(400).json({ error: "refreshToken is required" });
        return;
      }

      const result = await verifyRefreshToken(token);
      if (!result) {
        res.status(401).json({ error: "Invalid or expired refresh token" });
        return;
      }

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, result.userId))
        .limit(1);
      if (!user) {
        res.status(401).json({ error: "User not found" });
        return;
      }

      const tokenUser: TokenUser = { id: user.id, email: user.email, role: user.role };
      const accessToken = generateAccessToken(tokenUser);
      const refreshTkn = await generateRefreshToken(tokenUser);

      res.json({ accessToken, refreshToken: refreshTkn, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    } catch (err) {
      console.error("Refresh error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // GraphQL server
  const server = new ApolloServer<Context>({
    schema: buildSubgraphSchema([{ typeDefs, resolvers: resolvers as any }]),
  });

  await server.start();

  app.use(
    "/graphql",
    expressMiddleware(server, {
      context: async ({ req }) => ({
        userId: req.headers["x-user-id"] as string | undefined,
        userRole: req.headers["x-user-role"] as string | undefined,
      }),
    }) as any
  );

  const port = parseInt(process.env.PORT ?? "4003", 10);

  app.listen(port, () => {
    console.log(`User service running on port ${port}`);
    console.log(`  GraphQL: http://localhost:${port}/graphql`);
    console.log(`  Health:  http://localhost:${port}/health`);
  });
}

main().catch((err) => {
  console.error("Failed to start user service:", err);
  process.exit(1);
});

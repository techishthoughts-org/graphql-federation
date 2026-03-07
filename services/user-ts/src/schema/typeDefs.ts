import { parse } from "graphql";

export const typeDefs = parse(`
  extend schema
    @link(
      url: "https://specs.apollo.dev/federation/v2.9"
      import: ["@key", "@external", "@extends"]
    )

  type User @key(fields: "id") {
    id: ID!
    email: String!
    name: String!
    role: String!
    reviews: [Review!]!
    createdAt: String!
  }

  type Review @key(fields: "id") {
    id: ID!
    user: User!
    productId: String!
    rating: Int!
    title: String!
    body: String!
    createdAt: String!
  }

  type Product @key(fields: "id") {
    id: ID! @external
    reviews: [Review!]!
    averageRating: Float
  }

  type AuthPayload {
    accessToken: String!
    user: User!
  }

  type Query {
    me: User
    user(id: ID!): User
    users: [User!]!
    review(id: ID!): Review
    reviewsByProduct(productId: ID!): [Review!]!
  }

  type Mutation {
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!
    refreshToken: AuthPayload!
    createReview(input: CreateReviewInput!): Review!
    updateReview(id: ID!, input: UpdateReviewInput!): Review!
    deleteReview(id: ID!): Boolean!
  }

  input RegisterInput {
    email: String!
    name: String!
    password: String!
  }

  input LoginInput {
    email: String!
    password: String!
  }

  input CreateReviewInput {
    productId: ID!
    rating: Int!
    title: String!
    body: String!
  }

  input UpdateReviewInput {
    rating: Int
    title: String
    body: String
  }
`);

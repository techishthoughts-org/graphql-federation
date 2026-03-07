import { gql } from "@apollo/client";

export const GET_PRODUCTS = gql`
  query GetProducts($limit: Int, $offset: Int, $categoryId: ID) {
    products(limit: $limit, offset: $offset, categoryId: $categoryId) {
      id
      name
      slug
      description
      price
      imageUrl
      category {
        id
        name
        slug
      }
      inventory {
        available
        inStock
      }
      averageRating
    }
  }
`;

export const SEARCH_PRODUCTS = gql`
  query SearchProducts($query: String!, $limit: Int) {
    searchProducts(query: $query, limit: $limit) {
      id
      name
      slug
      description
      price
      imageUrl
      category {
        id
        name
        slug
      }
      averageRating
    }
  }
`;

export const GET_PRODUCT = gql`
  query GetProduct($slug: String!) {
    productBySlug(slug: $slug) {
      id
      name
      slug
      description
      price
      imageUrl
      category {
        id
        name
        slug
      }
      inventory {
        available
        inStock
      }
      reviews {
        id
        user {
          id
          name
        }
        rating
        title
        body
        createdAt
      }
      averageRating
    }
  }
`;

export const GET_MY_ORDERS = gql`
  query GetMyOrders {
    myOrders {
      id
      status
      totalAmount
      shippingAddress {
        street
        city
        state
        zipCode
        country
      }
      items {
        id
        product {
          id
          name
          imageUrl
          slug
        }
        quantity
        unitPrice
        totalPrice
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_ME = gql`
  query GetMe {
    me {
      id
      email
      name
      role
      createdAt
    }
  }
`;

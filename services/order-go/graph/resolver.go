package graph

import "github.com/example/graphql-federation/services/order-go/internal/service"

type Resolver struct {
	OrderService *service.OrderService
}

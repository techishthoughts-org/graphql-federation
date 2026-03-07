package graph

import (
	"context"
	"fmt"

	"github.com/example/graphql-federation/services/order-go/graph/model"
	"github.com/example/graphql-federation/services/order-go/internal/domain"
	"github.com/example/graphql-federation/services/order-go/internal/service"
)

// Query resolvers

func (r *queryResolver) Order(ctx context.Context, id string) (*model.Order, error) {
	order, err := r.OrderService.GetOrder(ctx, id)
	if err != nil {
		return nil, err
	}
	if order == nil {
		return nil, nil
	}
	return domainToModel(order), nil
}

func (r *queryResolver) Orders(ctx context.Context, userID *string, status *model.OrderStatus, limit *int, offset *int) ([]*model.Order, error) {
	params := service.ListOrdersParams{}
	if userID != nil {
		params.UserID = userID
	}
	if status != nil {
		s := status.String()
		params.Status = &s
	}
	if limit != nil {
		params.Limit = *limit
	}
	if offset != nil {
		params.Offset = *offset
	}

	orders, err := r.OrderService.ListOrders(ctx, params)
	if err != nil {
		return nil, err
	}

	return domainListToModel(orders), nil
}

func (r *queryResolver) MyOrders(ctx context.Context) ([]*model.Order, error) {
	userID, err := getUserIDFromContext(ctx)
	if err != nil {
		return nil, err
	}

	orders, err := r.OrderService.GetOrdersByUserID(ctx, userID)
	if err != nil {
		return nil, err
	}

	return domainListToModel(orders), nil
}

// Mutation resolvers

func (r *mutationResolver) CreateOrder(ctx context.Context, input model.CreateOrderInput) (*model.Order, error) {
	userID, err := getUserIDFromContext(ctx)
	if err != nil {
		return nil, err
	}

	items := make([]service.CreateOrderItemParams, len(input.Items))
	for i, item := range input.Items {
		items[i] = service.CreateOrderItemParams{
			ProductID: item.ProductID,
			Quantity:  item.Quantity,
			UnitPrice: item.UnitPrice,
		}
	}

	order, err := r.OrderService.CreateOrder(ctx, service.CreateOrderParams{
		UserID: userID,
		Items:  items,
		ShippingAddress: domain.Address{
			Street:  input.ShippingAddress.Street,
			City:    input.ShippingAddress.City,
			State:   input.ShippingAddress.State,
			ZipCode: input.ShippingAddress.ZipCode,
			Country: input.ShippingAddress.Country,
		},
		PaymentMethodID: input.PaymentMethodID,
	})
	if err != nil {
		return nil, err
	}

	return domainToModel(order), nil
}

func (r *mutationResolver) CancelOrder(ctx context.Context, id string) (*model.Order, error) {
	order, err := r.OrderService.CancelOrder(ctx, id)
	if err != nil {
		return nil, err
	}
	return domainToModel(order), nil
}

func (r *mutationResolver) UpdateOrderStatus(ctx context.Context, id string, status model.OrderStatus) (*model.Order, error) {
	order, err := r.OrderService.UpdateOrderStatus(ctx, id, status.String())
	if err != nil {
		return nil, err
	}
	return domainToModel(order), nil
}

// Entity resolvers

func (r *entityResolver) FindOrderByID(ctx context.Context, id string) (*model.Order, error) {
	order, err := r.OrderService.GetOrder(ctx, id)
	if err != nil {
		return nil, err
	}
	if order == nil {
		return nil, fmt.Errorf("order not found: %s", id)
	}
	return domainToModel(order), nil
}

func (r *entityResolver) FindUserByID(ctx context.Context, id string) (*model.User, error) {
	return &model.User{ID: id}, nil
}

func (r *entityResolver) FindProductByID(ctx context.Context, id string) (*model.Product, error) {
	return &model.Product{ID: id}, nil
}

// Order field resolvers

func (r *orderResolver) User(ctx context.Context, obj *model.Order) (*model.User, error) {
	return &model.User{ID: obj.UserID}, nil
}

func (r *orderResolver) Items(ctx context.Context, obj *model.Order) ([]*model.OrderItem, error) {
	return obj.Items, nil
}

func (r *orderResolver) ShippingAddress(ctx context.Context, obj *model.Order) (*model.Address, error) {
	return obj.ShippingAddress, nil
}

// User field resolvers

func (r *userResolver) Orders(ctx context.Context, obj *model.User) ([]*model.Order, error) {
	orders, err := r.OrderService.GetOrdersByUserID(ctx, obj.ID)
	if err != nil {
		return nil, err
	}
	return domainListToModel(orders), nil
}

// OrderItem field resolvers

func (r *orderItemResolver) Product(ctx context.Context, obj *model.OrderItem) (*model.Product, error) {
	return &model.Product{ID: obj.ProductID}, nil
}

// Resolver type bindings

type queryResolver struct{ *Resolver }
type mutationResolver struct{ *Resolver }
type entityResolver struct{ *Resolver }
type orderResolver struct{ *Resolver }
type userResolver struct{ *Resolver }
type orderItemResolver struct{ *Resolver }

func (r *Resolver) Query() QueryResolver         { return &queryResolver{r} }
func (r *Resolver) Mutation() MutationResolver   { return &mutationResolver{r} }
func (r *Resolver) Entity() EntityResolver       { return &entityResolver{r} }
func (r *Resolver) Order() OrderResolver         { return &orderResolver{r} }
func (r *Resolver) User() UserResolver           { return &userResolver{r} }
func (r *Resolver) OrderItem() OrderItemResolver { return &orderItemResolver{r} }

// Helpers

type contextKey string

const UserIDContextKey contextKey = "userID"
const UserRoleContextKey contextKey = "userRole"

func getUserIDFromContext(ctx context.Context) (string, error) {
	userID, ok := ctx.Value(UserIDContextKey).(string)
	if !ok || userID == "" {
		return "", fmt.Errorf("unauthorized: no user ID in context")
	}
	return userID, nil
}

func domainToModel(o *domain.Order) *model.Order {
	items := make([]*model.OrderItem, len(o.Items))
	for i, item := range o.Items {
		items[i] = &model.OrderItem{
			ID:         item.ID,
			ProductID:  item.ProductID,
			Quantity:   item.Quantity,
			UnitPrice:  item.UnitPrice,
			TotalPrice: item.TotalPrice,
		}
	}

	return &model.Order{
		ID:              o.ID,
		UserID:          o.UserID,
		Items:           items,
		Status:          model.OrderStatus(o.Status),
		TotalAmount:     o.TotalAmount,
		PaymentIntentID: o.PaymentIntentID,
		ShippingAddress: &model.Address{
			Street:  o.Street,
			City:    o.City,
			State:   o.State,
			ZipCode: o.ZipCode,
			Country: o.Country,
		},
		CreatedAt: o.CreatedAt.Format("2006-01-02T15:04:05Z07:00"),
		UpdatedAt: o.UpdatedAt.Format("2006-01-02T15:04:05Z07:00"),
	}
}

func domainListToModel(orders []*domain.Order) []*model.Order {
	result := make([]*model.Order, len(orders))
	for i, o := range orders {
		result[i] = domainToModel(o)
	}
	return result
}

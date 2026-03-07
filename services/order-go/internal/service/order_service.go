package service

import (
	"context"
	"fmt"
	"math"
	"time"

	"github.com/example/graphql-federation/services/order-go/internal/domain"
	stripeClient "github.com/example/graphql-federation/services/order-go/internal/stripe"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type OrderService struct {
	db     *pgxpool.Pool
	stripe *stripeClient.Client
}

func NewOrderService(db *pgxpool.Pool, stripe *stripeClient.Client) *OrderService {
	return &OrderService{db: db, stripe: stripe}
}

type CreateOrderParams struct {
	UserID          string
	Items           []CreateOrderItemParams
	ShippingAddress domain.Address
	PaymentMethodID string
}

type CreateOrderItemParams struct {
	ProductID string
	Quantity  int
	UnitPrice float64
}

type ListOrdersParams struct {
	UserID *string
	Status *string
	Limit  int
	Offset int
}

func (s *OrderService) CreateOrder(ctx context.Context, params CreateOrderParams) (*domain.Order, error) {
	orderID := uuid.New().String()
	now := time.Now().UTC()

	var totalAmount float64
	items := make([]domain.OrderItem, len(params.Items))
	for i, item := range params.Items {
		itemTotal := float64(item.Quantity) * item.UnitPrice
		itemTotal = math.Round(itemTotal*100) / 100
		totalAmount += itemTotal
		items[i] = domain.OrderItem{
			ID:         uuid.New().String(),
			OrderID:    orderID,
			ProductID:  item.ProductID,
			Quantity:   item.Quantity,
			UnitPrice:  item.UnitPrice,
			TotalPrice: itemTotal,
		}
	}
	totalAmount = math.Round(totalAmount*100) / 100

	amountCents := int64(math.Round(totalAmount * 100))
	pi, err := s.stripe.CreatePaymentIntent(amountCents, "usd", map[string]string{
		"order_id": orderID,
		"user_id":  params.UserID,
	})
	if err != nil {
		return nil, fmt.Errorf("creating payment intent: %w", err)
	}

	tx, err := s.db.Begin(ctx)
	if err != nil {
		return nil, fmt.Errorf("beginning transaction: %w", err)
	}
	defer tx.Rollback(ctx)

	paymentIntentID := pi.ID
	_, err = tx.Exec(ctx, `
		INSERT INTO orders (id, user_id, status, total_amount, payment_intent_id,
			shipping_street, shipping_city, shipping_state, shipping_zip_code, shipping_country,
			created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
		orderID, params.UserID, "PENDING", totalAmount, paymentIntentID,
		params.ShippingAddress.Street, params.ShippingAddress.City,
		params.ShippingAddress.State, params.ShippingAddress.ZipCode,
		params.ShippingAddress.Country, now, now,
	)
	if err != nil {
		return nil, fmt.Errorf("inserting order: %w", err)
	}

	for _, item := range items {
		_, err = tx.Exec(ctx, `
			INSERT INTO order_items (id, order_id, product_id, quantity, unit_price, total_price)
			VALUES ($1, $2, $3, $4, $5, $6)`,
			item.ID, item.OrderID, item.ProductID, item.Quantity, item.UnitPrice, item.TotalPrice,
		)
		if err != nil {
			return nil, fmt.Errorf("inserting order item: %w", err)
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, fmt.Errorf("committing transaction: %w", err)
	}

	order := &domain.Order{
		ID:              orderID,
		UserID:          params.UserID,
		Status:          "PENDING",
		TotalAmount:     totalAmount,
		PaymentIntentID: &paymentIntentID,
		Street:          params.ShippingAddress.Street,
		City:            params.ShippingAddress.City,
		State:           params.ShippingAddress.State,
		ZipCode:         params.ShippingAddress.ZipCode,
		Country:         params.ShippingAddress.Country,
		CreatedAt:       now,
		UpdatedAt:       now,
		Items:           items,
	}

	return order, nil
}

func (s *OrderService) GetOrder(ctx context.Context, id string) (*domain.Order, error) {
	order := &domain.Order{}
	err := s.db.QueryRow(ctx, `
		SELECT id, user_id, status, total_amount, payment_intent_id,
			shipping_street, shipping_city, shipping_state, shipping_zip_code, shipping_country,
			created_at, updated_at
		FROM orders WHERE id = $1`, id,
	).Scan(
		&order.ID, &order.UserID, &order.Status, &order.TotalAmount, &order.PaymentIntentID,
		&order.Street, &order.City, &order.State, &order.ZipCode, &order.Country,
		&order.CreatedAt, &order.UpdatedAt,
	)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, fmt.Errorf("querying order: %w", err)
	}

	items, err := s.getOrderItems(ctx, id)
	if err != nil {
		return nil, err
	}
	order.Items = items

	return order, nil
}

func (s *OrderService) ListOrders(ctx context.Context, params ListOrdersParams) ([]*domain.Order, error) {
	query := `
		SELECT id, user_id, status, total_amount, payment_intent_id,
			shipping_street, shipping_city, shipping_state, shipping_zip_code, shipping_country,
			created_at, updated_at
		FROM orders WHERE 1=1`
	args := []any{}
	argIdx := 1

	if params.UserID != nil {
		query += fmt.Sprintf(" AND user_id = $%d", argIdx)
		args = append(args, *params.UserID)
		argIdx++
	}

	if params.Status != nil {
		query += fmt.Sprintf(" AND status = $%d", argIdx)
		args = append(args, *params.Status)
		argIdx++
	}

	query += " ORDER BY created_at DESC"

	if params.Limit > 0 {
		query += fmt.Sprintf(" LIMIT $%d", argIdx)
		args = append(args, params.Limit)
		argIdx++
	}

	if params.Offset > 0 {
		query += fmt.Sprintf(" OFFSET $%d", argIdx)
		args = append(args, params.Offset)
		argIdx++
	}

	rows, err := s.db.Query(ctx, query, args...)
	if err != nil {
		return nil, fmt.Errorf("querying orders: %w", err)
	}
	defer rows.Close()

	var orders []*domain.Order
	for rows.Next() {
		order := &domain.Order{}
		if err := rows.Scan(
			&order.ID, &order.UserID, &order.Status, &order.TotalAmount, &order.PaymentIntentID,
			&order.Street, &order.City, &order.State, &order.ZipCode, &order.Country,
			&order.CreatedAt, &order.UpdatedAt,
		); err != nil {
			return nil, fmt.Errorf("scanning order row: %w", err)
		}
		orders = append(orders, order)
	}

	for _, order := range orders {
		items, err := s.getOrderItems(ctx, order.ID)
		if err != nil {
			return nil, err
		}
		order.Items = items
	}

	return orders, nil
}

func (s *OrderService) CancelOrder(ctx context.Context, id string) (*domain.Order, error) {
	order, err := s.GetOrder(ctx, id)
	if err != nil {
		return nil, err
	}
	if order == nil {
		return nil, fmt.Errorf("order not found: %s", id)
	}

	if order.Status == "CANCELLED" {
		return nil, fmt.Errorf("order is already cancelled")
	}
	if order.Status == "DELIVERED" {
		return nil, fmt.Errorf("cannot cancel a delivered order")
	}

	if order.PaymentIntentID != nil && *order.PaymentIntentID != "" {
		if _, err := s.stripe.CancelPaymentIntent(*order.PaymentIntentID); err != nil {
			return nil, fmt.Errorf("cancelling payment: %w", err)
		}
	}

	now := time.Now().UTC()
	_, err = s.db.Exec(ctx,
		`UPDATE orders SET status = 'CANCELLED', updated_at = $1 WHERE id = $2`,
		now, id,
	)
	if err != nil {
		return nil, fmt.Errorf("updating order status: %w", err)
	}

	order.Status = "CANCELLED"
	order.UpdatedAt = now
	return order, nil
}

func (s *OrderService) UpdateOrderStatus(ctx context.Context, id string, status string) (*domain.Order, error) {
	order, err := s.GetOrder(ctx, id)
	if err != nil {
		return nil, err
	}
	if order == nil {
		return nil, fmt.Errorf("order not found: %s", id)
	}

	now := time.Now().UTC()
	_, err = s.db.Exec(ctx,
		`UPDATE orders SET status = $1, updated_at = $2 WHERE id = $3`,
		status, now, id,
	)
	if err != nil {
		return nil, fmt.Errorf("updating order status: %w", err)
	}

	order.Status = status
	order.UpdatedAt = now
	return order, nil
}

func (s *OrderService) GetOrdersByUserID(ctx context.Context, userID string) ([]*domain.Order, error) {
	return s.ListOrders(ctx, ListOrdersParams{UserID: &userID})
}

func (s *OrderService) getOrderItems(ctx context.Context, orderID string) ([]domain.OrderItem, error) {
	rows, err := s.db.Query(ctx, `
		SELECT id, order_id, product_id, quantity, unit_price, total_price
		FROM order_items WHERE order_id = $1`, orderID,
	)
	if err != nil {
		return nil, fmt.Errorf("querying order items: %w", err)
	}
	defer rows.Close()

	var items []domain.OrderItem
	for rows.Next() {
		var item domain.OrderItem
		if err := rows.Scan(
			&item.ID, &item.OrderID, &item.ProductID,
			&item.Quantity, &item.UnitPrice, &item.TotalPrice,
		); err != nil {
			return nil, fmt.Errorf("scanning order item: %w", err)
		}
		items = append(items, item)
	}

	return items, nil
}

package domain

import "time"

type Order struct {
	ID              string    `db:"id"`
	UserID          string    `db:"user_id"`
	Status          string    `db:"status"`
	TotalAmount     float64   `db:"total_amount"`
	PaymentIntentID *string   `db:"payment_intent_id"`
	Street          string    `db:"shipping_street"`
	City            string    `db:"shipping_city"`
	State           string    `db:"shipping_state"`
	ZipCode         string    `db:"shipping_zip_code"`
	Country         string    `db:"shipping_country"`
	CreatedAt       time.Time `db:"created_at"`
	UpdatedAt       time.Time `db:"updated_at"`
	Items           []OrderItem
}

type OrderItem struct {
	ID         string  `db:"id"`
	OrderID    string  `db:"order_id"`
	ProductID  string  `db:"product_id"`
	Quantity   int     `db:"quantity"`
	UnitPrice  float64 `db:"unit_price"`
	TotalPrice float64 `db:"total_price"`
}

type Address struct {
	Street  string
	City    string
	State   string
	ZipCode string
	Country string
}

package stripe

import (
	"fmt"
	"os"

	gostripe "github.com/stripe/stripe-go/v82"
	"github.com/stripe/stripe-go/v82/paymentintent"
)

type Client struct{}

func NewClient() *Client {
	key := os.Getenv("STRIPE_SECRET_KEY")
	if key != "" {
		gostripe.Key = key
	}
	return &Client{}
}

func (c *Client) CreatePaymentIntent(amount int64, currency string, metadata map[string]string) (*gostripe.PaymentIntent, error) {
	params := &gostripe.PaymentIntentParams{
		Amount:   gostripe.Int64(amount),
		Currency: gostripe.String(currency),
	}

	for k, v := range metadata {
		params.AddMetadata(k, v)
	}

	pi, err := paymentintent.New(params)
	if err != nil {
		return nil, fmt.Errorf("creating payment intent: %w", err)
	}

	return pi, nil
}

func (c *Client) CancelPaymentIntent(paymentIntentID string) (*gostripe.PaymentIntent, error) {
	pi, err := paymentintent.Cancel(paymentIntentID, nil)
	if err != nil {
		return nil, fmt.Errorf("cancelling payment intent: %w", err)
	}

	return pi, nil
}

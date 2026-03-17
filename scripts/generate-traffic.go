package main

import (
	"flag"
	"fmt"
	"io"
	"math/rand"
	"net/http"
	"net/url"
	"strings"
	"time"
)

func postForm(client *http.Client, endpoint string, vals url.Values) error {
	req, err := http.NewRequest(http.MethodPost, endpoint, strings.NewReader(vals.Encode()))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	resp, err := client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	_, _ = io.Copy(io.Discard, resp.Body)
	return nil
}

func main() {
	baseURL := flag.String("base-url", "", "Frontend base URL")
	iterations := flag.Int("iterations", 50, "Number of checkout flows")
	sleepMs := flag.Int("sleep-ms", 500, "Sleep in ms between iterations")
	flag.Parse()

	if *baseURL == "" {
		panic("missing -base-url")
	}

	client := &http.Client{Timeout: 8 * time.Second}
	rand.Seed(time.Now().UnixNano())
	base := strings.TrimRight(*baseURL, "/")

	for i := 0; i < *iterations; i++ {
		userID := fmt.Sprintf("user-%d", 1000+rand.Intn(9000))
		_, _ = client.Get(base + "/")
		_ = postForm(client, base+"/cart", url.Values{
			"product_id": {"66VCHSJNUP"},
			"quantity":   {"1"},
		})
		err := postForm(client, base+"/cart/checkout", url.Values{
			"email":                        {"otel@example.com"},
			"street_address":               {"123 OTel Street"},
			"zip_code":                     {"10001"},
			"city":                         {"New York"},
			"state":                        {"NY"},
			"country":                      {"US"},
			"credit_card_number":           {"4111111111111111"},
			"credit_card_expiration_month": {"12"},
			"credit_card_expiration_year":  {"2030"},
			"credit_card_cvv":              {"123"},
			"user_id":                      {userID},
		})
		if err != nil {
			fmt.Printf("[%d/%d] failed: %v\n", i+1, *iterations, err)
		} else {
			fmt.Printf("[%d/%d] checkout flow sent for %s\n", i+1, *iterations, userID)
		}
		time.Sleep(time.Duration(*sleepMs) * time.Millisecond)
	}
}

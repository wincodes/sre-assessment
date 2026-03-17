#!/usr/bin/env python3
import argparse
import random
import time

import requests


def run(base_url: str, iterations: int, sleep_seconds: float) -> None:
    session = requests.Session()

    for i in range(iterations):
        user_id = f"user-{random.randint(1000, 9999)}"
        try:
            session.get(f"{base_url}/", timeout=5)
            session.post(
                f"{base_url}/cart",
                data={"product_id": "66VCHSJNUP", "quantity": "1"},
                timeout=5,
            )
            session.post(
                f"{base_url}/cart/checkout",
                data={
                    "email": "otel@example.com",
                    "street_address": "123 OTel Street",
                    "zip_code": "10001",
                    "city": "New York",
                    "state": "NY",
                    "country": "US",
                    "credit_card_number": "4111111111111111",
                    "credit_card_expiration_month": "12",
                    "credit_card_expiration_year": "2030",
                    "credit_card_cvv": "123",
                    "user_id": user_id,
                },
                timeout=8,
            )
            print(f"[{i+1}/{iterations}] checkout flow sent for {user_id}")
        except Exception as err:
            print(f"[{i+1}/{iterations}] failed: {err}")
        time.sleep(sleep_seconds)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Generate Online Boutique checkout traffic")
    parser.add_argument("--base-url", required=True, help="Frontend base URL")
    parser.add_argument("--iterations", type=int, default=50)
    parser.add_argument("--sleep-seconds", type=float, default=0.5)
    args = parser.parse_args()
    run(args.base_url.rstrip("/"), args.iterations, args.sleep_seconds)

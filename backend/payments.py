import uuid

from models import Payment, now_utc


class SimulatedPaymentProvider:
    """Swap with a Stripe provider later; same interface."""

    name = "simulated"

    def charge(self, amount: float, method: str) -> Payment:
        return Payment(provider=self.name, method=method, status="paid", amount=amount,
                       transaction_id=f"SIM-{uuid.uuid4().hex[:10].upper()}", paid_at=now_utc())

    def refund(self, payment: Payment) -> Payment:
        return payment.model_copy(update={"status": "refunded", "refunded_at": now_utc()})


provider = SimulatedPaymentProvider()

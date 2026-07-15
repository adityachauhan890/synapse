class CostTracker:
    """Tracks API token costs. Groq free tier = $0.00."""

    # Groq free tier pricing (all zeros — free!)
    _PRICING: dict[str, tuple[float, float]] = {}

    def calculate_cost(self, model: str, input_tokens: int, output_tokens: int) -> float:
        """Groq is free — always returns 0.0."""
        return 0.0

    def format_cost(self, cost: float) -> str:
        return "$0.00 (Groq free tier)"

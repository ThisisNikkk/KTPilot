"""Synthetic checkout endpoint, used only as static input."""
from fastapi import FastAPI

from .service import checkout as total_for_cart

app = FastAPI()


@app.post("/checkout/total")
def quote_total():
    return {"total": total_for_cart()}

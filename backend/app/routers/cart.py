from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..dependencies import get_current_user
from ..models import CartItem, Product, User
from ..schemas import CartItemCreate, CartItemRead, CartItemUpdate

router = APIRouter(prefix="/api/cart", tags=["cart"])


@router.get("/", response_model=list[CartItemRead])
def get_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(CartItem)
        .filter(CartItem.user_id == current_user.id)
        .all()
    )


@router.post(
    "/items",
    response_model=CartItemRead,
    status_code=status.HTTP_201_CREATED,
)
def add_to_cart(
    payload: CartItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = db.get(Product, payload.product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Товар не найден")

    existing = (
        db.query(CartItem)
        .filter(
            CartItem.user_id == current_user.id,
            CartItem.product_id == product.id,
        )
        .first()
    )
    new_quantity = payload.quantity + (existing.quantity if existing else 0)
    if new_quantity > product.stock:
        raise HTTPException(
            status_code=400,
            detail=f"Недостаточно товара на складе (в наличии: {product.stock})",
        )

    if existing:
        existing.quantity = new_quantity
        db.commit()
        db.refresh(existing)
        return existing

    item = CartItem(
        user_id=current_user.id,
        product_id=product.id,
        quantity=payload.quantity,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.put("/items/{item_id}", response_model=CartItemRead)
def update_cart_item(
    item_id: int,
    payload: CartItemUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(CartItem)
        .filter(
            CartItem.id == item_id,
            CartItem.user_id == current_user.id,
        )
        .first()
    )
    if item is None:
        raise HTTPException(
            status_code=404, detail="Позиция корзины не найдена"
        )
    if payload.quantity > item.product.stock:
        raise HTTPException(
            status_code=400,
            detail=f"Недостаточно товара на складе (в наличии: {item.product.stock})",
        )
    item.quantity = payload.quantity
    db.commit()
    db.refresh(item)
    return item


@router.delete("/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_cart_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(CartItem)
        .filter(
            CartItem.id == item_id,
            CartItem.user_id == current_user.id,
        )
        .first()
    )
    if item is None:
        raise HTTPException(
            status_code=404, detail="Позиция корзины не найдена"
        )
    db.delete(item)
    db.commit()

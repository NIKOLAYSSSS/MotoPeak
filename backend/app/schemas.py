from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)
    full_name: str | None = Field(default=None, max_length=100)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.lower()

    @field_validator("password")
    @classmethod
    def check_password_size(cls, value: str) -> str:
        # bcrypt учитывает только первые 72 байта пароля
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Пароль не должен быть длиннее 72 байт")
        return value


class UserRead(BaseModel):
    id: int
    email: EmailStr
    full_name: str | None

    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class ProductRead(BaseModel):
    id: int
    name: str
    slug: str
    category: str
    engine_volume: float
    price: float
    stock: int
    image_url: str | None
    description: str | None

    model_config = ConfigDict(from_attributes=True)


class CartItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(default=1, ge=1, le=100)


class CartItemUpdate(BaseModel):
    quantity: int = Field(ge=1, le=100)


class CartItemRead(BaseModel):
    id: int
    product_id: int
    quantity: int
    product: ProductRead

    model_config = ConfigDict(from_attributes=True)


class OrderItemRead(BaseModel):
    id: int
    product_id: int
    quantity: int
    price_at_purchase: float
    product: ProductRead

    model_config = ConfigDict(from_attributes=True)


class OrderRead(BaseModel):
    id: int
    created_at: datetime
    total: float
    status: str
    items: list[OrderItemRead]

    model_config = ConfigDict(from_attributes=True)

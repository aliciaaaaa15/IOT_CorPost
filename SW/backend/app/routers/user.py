from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.security import get_current_user

from app.schemas.user import (
    UserUpdateInput,
    DeviceDataInput,
    UserDataResponse,
    UserUpdateResponse,
)

from app.services import user as user_service

from app.models.user import User


router = APIRouter(
    prefix="/me",
    tags=["User"],
)

@router.get("", response_model=UserDataResponse)
def get_profile(
    current_user: User = Depends(get_current_user),
):
    return user_service.get_profile(current_user)


@router.patch("", response_model=UserUpdateResponse)
def update_profile(
    data: UserUpdateInput,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return user_service.update_profile(db, current_user, data)


@router.put("/device", 
    status_code=status.HTTP_200_OK, 
    response_model=UserDataResponse
)
def link_device(
    device_data: DeviceDataInput,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return user_service.link_device(device_data, db, current_user)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    user_service.delete_account(db, current_user)


@router.delete("/data", status_code=status.HTTP_204_NO_CONTENT)
def delete_my_data(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    user_service.delete_my_data(db, current_user)

@router.delete("/device", status_code=status.HTTP_204_NO_CONTENT)
def unlink_device(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> None:
    
    user_service.unlink_device(db, current_user)
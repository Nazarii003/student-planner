from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from firebase_admin import auth
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.database import get_db
from app.models import User

security = HTTPBearer()

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db)
):
    
    # Validating the Firebase token and returning the user object from the PostgreSQL database
    
    token = credentials.credentials
    try:
        # Token verification via Firebase
        decoded_token = auth.verify_id_token(token)
        uid = decoded_token.get("uid")
        email = decoded_token.get("email")
    except Exception as e:
        print(f"ПОМИЛКА FIREBASE: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Невалідний або прострочений токен доступу",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Search for a user in the PostgreSQL database by firebase_uid
    result = await db.execute(select(User).where(User.firebase_uid == uid))
    user = result.scalars().first()

    # If the user is not in the database (first login), it will be created
    if not user:
        user = User(firebase_uid=uid, email=email)
        db.add(user)
        await db.commit()
        await db.refresh(user)

    # Returning the user object from the database (where its internal id is: 1, 2, 3...)
    return user
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import date, timedelta
from app.database import get_db
from app.models import Task, User, Subject
from app.schemas import TaskCreate, TaskResponse, TaskUpdate
from typing import List
from app.dependencies import get_current_user

router = APIRouter(prefix="/tasks", tags=["Tasks"])

@router.post("/", response_model=TaskResponse)
async def create_task(
    data: TaskCreate, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user) #  Захист
):
    new_task = Task(**data.model_dump(), user_id=current_user.id)
    db.add(new_task)
    await db.commit()
    await db.refresh(new_task)
    return new_task


@router.get("/subject/{subject_id}", response_model=List[TaskResponse])
async def get_tasks_by_subject(
    subject_id: int, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user) #  Захист
):
    # Перевірка для того, щоб користувач міг бачити завдання лише своїх предметів
    result = await db.execute(
        select(Task)
        .join(Subject, Task.subject_id == Subject.id)
        .where(Task.subject_id == subject_id, Subject.user_id == current_user.id)
        .order_by(Task.deadline.asc())
    )
    return result.scalars().all()


@router.patch("/{task_id}/toggle", response_model=TaskResponse)
async def toggle_task_status(
    task_id: int, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user) #  Захист
):
    # Перевірка того, чи існує завдання і чи належить воно поточному користувачу
    query = select(Task).where(Task.id == task_id, Task.user_id == current_user.id)
    result = await db.execute(query)
    task = result.scalar_one_or_none()

    if not task:
        raise HTTPException(status_code=404, detail="Завдання не знайдено або доступ заборонено")

    # Зміна статус на протилежний
    task.is_completed = not task.is_completed
    
    # Логіка для DAILY STREAK
    if task.is_completed:
        today = date.today()
        # current_user вже є, тому не потрібео робити зайвий запит у БД
        if current_user.last_activity_date != today:
            if current_user.last_activity_date == today - timedelta(days=1):
                current_user.current_streak += 1
            else:
                current_user.current_streak = 1
                
            current_user.last_activity_date = today
            db.add(current_user) # Зберігання оновленого стріку

    await db.commit()
    await db.refresh(task)
    return task


@router.get("/all")
async def get_all_user_tasks(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user) #  Захист
):
    # Отримання всіх завдань поточного користувача з усіх предметів
    
    query = (
        select(Task, Subject.name)
        .join(Subject, Task.subject_id == Subject.id)
        .where(Task.user_id == current_user.id) # Отримання ID з Firebase токена
        .where(Task.deadline.is_not(None))
    )
    
    result = await db.execute(query)
    
    calendar_tasks = []
    for task, subject_name in result:
        calendar_tasks.append({
            "id": task.id,
            "title": task.title,
            "task_type": task.task_type,
            "priority": task.priority,
            "deadline": task.deadline.isoformat() if task.deadline else None,
            "is_completed": task.is_completed,
            "subject_id": task.subject_id,
            "subject_name": subject_name
        })
        
    return calendar_tasks




@router.put("/{task_id}", response_model=TaskResponse)
async def update_task(
    task_id: int, 
    data: TaskUpdate, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Оновлення деталей завдання (назва, дедлайн, опис, пріоритет тощо)
    query = select(Task).where(Task.id == task_id, Task.user_id == current_user.id)
    result = await db.execute(query)
    task = result.scalar_one_or_none()

    if not task:
        raise HTTPException(status_code=404, detail="Завдання не знайдено")

    # exclude_unset=True ігнорує поля, які не передавалися в JSON
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(task, key, value)

    await db.commit()
    await db.refresh(task)
    return task


@router.delete("/{task_id}")
async def delete_task(
    task_id: int, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Видалення завдання
    query = select(Task).where(Task.id == task_id, Task.user_id == current_user.id)
    result = await db.execute(query)
    task = result.scalar_one_or_none()

    if not task:
        raise HTTPException(status_code=404, detail="Завдання не знайдено")

    await db.delete(task)
    await db.commit()
    return {"message": "Завдання успішно видалено"}
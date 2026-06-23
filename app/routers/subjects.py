import os
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, delete
from app.database import get_db
from app.models import Subject, Task, Note, User 
from app.schemas import SubjectCreate, SubjectResponse, SubjectUpdate
from typing import List
from pydantic import BaseModel
from app.dependencies import get_current_user
from groq import AsyncGroq

router = APIRouter(prefix="/subjects", tags=["Subjects"])

@router.post("/", response_model=SubjectResponse)
async def create_subject(
    data: SubjectCreate, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user) #  Захист
):
    new_subject = Subject(**data.model_dump(), user_id=current_user.id)
    db.add(new_subject)
    await db.commit()
    await db.refresh(new_subject)
    return new_subject


@router.get("/", response_model=List[SubjectResponse])
async def get_subjects(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user) #  Захист
):
    # Отримання всіх курсів разом із кількістю завдань та найближчим дедлайном
    
    tasks_subquery = (
        select(
            Task.subject_id, 
            func.count(Task.id).label("t_count"),
            func.min(Task.deadline).label("min_deadline")
        )
        .group_by(Task.subject_id)
        .subquery()
    )

    query = (
        select(
            Subject, 
            func.coalesce(tasks_subquery.c.t_count, 0),
            tasks_subquery.c.min_deadline
        )
        .outerjoin(tasks_subquery, Subject.id == tasks_subquery.c.subject_id)
        .where(Subject.user_id == current_user.id)
    )

    result = await db.execute(query)
    
    subjects_with_data = []
    for row in result:
        subject_obj = row[0]
        count = row[1]
        deadline = row[2] 
        
        subject_obj.tasks_count = count
        subject_obj.nearest_deadline = deadline
        
        subjects_with_data.append(subject_obj)

    return subjects_with_data


@router.get("/{subject_id}", response_model=SubjectResponse)
async def get_subject(
    subject_id: int, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user) #  Захист
):
    # Отримання детальної інформації про один конкретний курс за його ID
    
    query = select(Subject).where(Subject.id == subject_id, Subject.user_id == current_user.id)
    result = await db.execute(query)
    subject = result.scalar_one_or_none() 

    if subject is None:
        raise HTTPException(status_code=404, detail="Курс не знайдено")

    return subject


# Схема для прийому даних від React
class NoteUpdate(BaseModel):
    content: str
    
    
@router.post("/{subject_id}/notes")
async def save_notes(
    subject_id: int, 
    note_data: NoteUpdate, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user) #  Захист
):
    # Зберігання або оновлення нотаток для конкретного предмета
    
    query = select(Note).where(Note.subject_id == subject_id)
    result = await db.execute(query)
    existing_note = result.scalar_one_or_none()

    if existing_note:
        existing_note.content = note_data.content
    else:
        new_note = Note(content=note_data.content, subject_id=subject_id, user_id=current_user.id)
        db.add(new_note)

    await db.commit()
    return {"message": "Нотатки збережено!"}


@router.get("/{subject_id}/notes")
async def get_notes(
    subject_id: int, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user) #  Захист
):
    # Отримання нотаток для предмета
    query = select(Note).where(Note.subject_id == subject_id)
    result = await db.execute(query)
    note = result.scalar_one_or_none()
    
    if note:
        return {"content": note.content}
    return {"content": None}



load_dotenv()


# Ініціалізація клієнта Groq
groq_client = AsyncGroq(api_key=os.getenv("GROQ_API_KEY"))

# Схема для прийому тексту від клієнта
class SummarizeRequest(BaseModel):
    text: str

@router.post("/{subject_id}/summarize")
async def summarize_text(
    subject_id: int, 
    req: SummarizeRequest, 
    current_user: User = Depends(get_current_user)
):
    # Відправлення виділеного тексту до Groq (Llama 3) і повернення підсумку
    try:
        # Запит до швидкісної моделі Llama 3
        chat_completion = await groq_client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "Ти помічник студента. Твоя задача — зробити дуже короткий, чіткий підсумок (вижимку) наступного тексту українською мовою. Виділяй головне. Використовуй пронумеровані списки за потреби."
                },
                {
                    "role": "user",
                    "content": req.text,
                }
            ],
            model="llama-3.1-8b-instant",
            temperature=0.5,
            max_tokens=1024
        )
        
        summary = chat_completion.choices[0].message.content
        return {"summary": summary}
        
    except Exception as e:
        print(f" ДЕТАЛЬНА ПОМИЛКА GROQ: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Помилка ШІ: {str(e)}")
    
   
   
 
    
@router.put("/{subject_id}", response_model=SubjectResponse)
async def update_subject(
    subject_id: int, 
    data: SubjectUpdate, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Оновлення інформацію про курс
    query = select(Subject).where(Subject.id == subject_id, Subject.user_id == current_user.id)
    result = await db.execute(query)
    subject = result.scalar_one_or_none()

    if not subject:
        raise HTTPException(status_code=404, detail="Курс не знайдено або доступ заборонено")

    # Оновлення лише тих полів, які були передані клієнтом
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(subject, key, value)

    await db.commit()
    await db.refresh(subject)
    
    # Додаавання значень за замовчуванням для Pydantic схеми, щоб вона не видавала помилок
    subject.tasks_count = getattr(subject, 'tasks_count', 0)
    subject.nearest_deadline = getattr(subject, 'nearest_deadline', None)
    
    return subject


@router.delete("/{subject_id}")
async def delete_subject(
    subject_id: int, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Видалення курсу та всіх його завдань і нотаток
    query = select(Subject).where(Subject.id == subject_id, Subject.user_id == current_user.id)
    result = await db.execute(query)
    subject = result.scalar_one_or_none()

    if not subject:
        raise HTTPException(status_code=404, detail="Курс не знайдено")

    # 1. Видалення всіх нотаток цього курсу
    await db.execute(delete(Note).where(Note.subject_id == subject_id))
    # 2. Видалення всіх завдання цього курсу
    await db.execute(delete(Task).where(Task.subject_id == subject_id))
    # 3. Видалення самого курсу
    await db.delete(subject)
    
    await db.commit()
    return {"message": "Курс успішно видалено"}


# === Ендпоінт для генерації карток посилань у Editor.js ===
@router.get("/link-meta")
async def get_link_meta(url: str = Query(...)):
    return {
        "success": 1,
        "meta": {
            "title": url,
            "description": "Натисніть, щоб відкрити посилання",
            "image": {"url": ""}
        }
    }
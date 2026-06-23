from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional
from datetime import datetime, date

# --- User Schema ---
class UserBase(BaseModel):
    email: EmailStr
    firebase_uid: str
    
class UserCreate(UserBase):
    pass

class UserResponse(UserBase):
    id: int
    email: str
    firebase_uid: str
    current_streak: int = 0
    last_activity_date: Optional[date] = None
    
    model_config = ConfigDict(from_attributes=True)
    
# --- Subject Schema ---
class SubjectBase(BaseModel):
    name: str
    description: Optional[str] = None
    category: Optional[str] = None
    academic_year: Optional[str] = None
    teacher_name: Optional[str] = None
    teacher_info: Optional[str] = None
    
class SubjectCreate(SubjectBase):
    pass

class SubjectResponse(SubjectBase):
    id: int
    user_id: int
    tasks_count: int = 0
    nearest_deadline: Optional[datetime] = None 
    
    model_config = ConfigDict(from_attributes=True)
    
    
class SubjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    academic_year: Optional[str] = None
    teacher_name: Optional[str] = None
    teacher_info: Optional[str] = None
    
    
# --- Task Schema ---  
class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    task_type: str = "task" # "task", "lab", "exam"
    priority: str = "medium" # "low", "medium", "high"
    deadline: Optional[datetime] = None

class TaskCreate(TaskBase):
    subject_id: int # Linking to the subject

class TaskResponse(TaskBase):
    id: int
    is_completed: bool
    user_id: int
    subject_id: int

    model_config = ConfigDict(from_attributes=True)
    
class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    task_type: Optional[str] = None
    priority: Optional[str] = None
    deadline: Optional[datetime] = None
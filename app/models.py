from sqlalchemy import Column, Integer, String, Text, Date, DateTime, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from .database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    
    # Firebase External ID
    firebase_uid = Column(String, unique=True, index=True, nullable=False)
    username = Column(String, nullable=True)
    
    # Daily Streak
    current_streak = Column(Integer, default=0)
    last_activity_date = Column(Date, nullable=True)
    
    # Setting up database relationships
    subjects = relationship("Subject", back_populates="owner")
    tasks = relationship("Task", back_populates="owner")
    notes = relationship("Note", back_populates="owner")
    
    

class Subject(Base):
    __tablename__ = "subjects"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    
    # Additional attributes
    category = Column(String, nullable=True)
    academic_year = Column(String, nullable=True)
    teacher_name = Column(String, nullable=True)
    teacher_info = Column(String, nullable=True)
    
    # Relationship to the user entity
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    owner = relationship("User", back_populates="subjects")
    
    # Relationship to child entities
    tasks = relationship("Task", back_populates="subject")
    notes = relationship("Note", back_populates="subject")
    
    
class Task(Base):
    __tablename__ = "tasks"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    
    # Planning and execution attributes
    task_type = Column(String, default="task")
    priority = Column(String, default="medium")
    deadline = Column(DateTime(timezone=True), nullable=True)
    is_completed = Column(Boolean, default=False)
    
    # Relationship to the user entity
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    owner = relationship("User", back_populates="tasks")
    
    # Relationship to the subject entity
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    subject = relationship("Subject", back_populates="tasks")
    
    # Relationship to the note entity
    notes = relationship("Note", back_populates="task")
    
    
class Note(Base):
    __tablename__ = "notes"
    
    id = Column(Integer, primary_key=True, index=True)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    
    # Relationship to the user entity
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    owner = relationship("User", back_populates="notes")
    
    # Relationship to the subject entity
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=True)
    subject = relationship("Subject", back_populates="notes")
                        
    # Relationship to the task entity
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=True)
    task = relationship("Task", back_populates="notes")
    
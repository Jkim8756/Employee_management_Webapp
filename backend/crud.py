import math
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from sqlalchemy import or_
from models import Employee
from schemas import EmployeeCreate, EmployeeUpdate


def _now():
    return datetime.now(timezone.utc)


def get_employees(
    db: Session,
    search: str = None,
    department: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    query = db.query(Employee)

    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                Employee.name.ilike(pattern),
                Employee.email.ilike(pattern),
            )
        )

    if department:
        query = query.filter(Employee.department == department)

    if status:
        query = query.filter(Employee.status == status)

    total = query.count()

    # Clamp page to valid range so the frontend never gets an empty page
    # when records are deleted mid-session
    if total > 0:
        max_page = math.ceil(total / page_size)
        page = min(page, max_page)

    offset = (page - 1) * page_size
    employees = query.offset(offset).limit(page_size).all()

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "data": employees,
    }


def get_employee(db: Session, employee_id: int):
    return db.query(Employee).filter(Employee.id == employee_id).first()


def create_employee(db: Session, employee: EmployeeCreate):
    db_employee = Employee(**employee.model_dump())
    db.add(db_employee)
    db.commit()
    db.refresh(db_employee)
    return db_employee


def update_employee(db: Session, employee_id: int, employee: EmployeeCreate):
    db_employee = get_employee(db, employee_id)
    if not db_employee:
        return None
    for key, value in employee.model_dump().items():
        setattr(db_employee, key, value)
    db_employee.updated_at = _now()
    db.commit()
    db.refresh(db_employee)
    return db_employee


def patch_employee(db: Session, employee_id: int, employee: EmployeeUpdate):
    db_employee = get_employee(db, employee_id)
    if not db_employee:
        return None
    for key, value in employee.model_dump(exclude_unset=True).items():
        setattr(db_employee, key, value)
    db_employee.updated_at = _now()
    db.commit()
    db.refresh(db_employee)
    return db_employee


def delete_employee(db: Session, employee_id: int) -> bool:
    db_employee = get_employee(db, employee_id)
    if not db_employee:
        return False
    db.delete(db_employee)
    db.commit()
    return True


def get_departments(db: Session):
    rows = db.query(Employee.department).distinct().all()
    return [r[0] for r in rows if r[0]]

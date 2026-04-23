import datetime
import random
from database import SessionLocal
from models import Identity, User

def insert_dummy_data():
    db = SessionLocal()
    
    # Ensure there is at least one user to link the identities to
    user = db.query(User).first()
    if not user:
        user = User(username="admin_dummy", password_hash="dummy", role="admin", full_name="Admin")
        db.add(user)
        db.commit()
        db.refresh(user)

    user_id = user.id

    identities = [
        {"full_name": "John Doe", "date_of_birth": datetime.date(1990, 5, 15), "id_number": "ID-1001-XYZ"},
        {"full_name": "Jane Smith", "date_of_birth": datetime.date(1985, 8, 22), "id_number": "ID-1002-ABC"},
        {"full_name": "Robert Brown", "date_of_birth": datetime.date(1992, 1, 10), "id_number": "ID-1003-DEF"},
        {"full_name": "Emily Davis", "date_of_birth": datetime.date(1988, 11, 30), "id_number": "ID-1004-LMN"},
        {"full_name": "Michael Wilson", "date_of_birth": datetime.date(1995, 7, 5), "id_number": "ID-1005-PQR"},
    ]

    count = 0
    for data in identities:
        # Check if already exists to avoid duplicates
        if not db.query(Identity).filter_by(id_number=data["id_number"]).first():
            new_identity = Identity(
                full_name=data["full_name"],
                date_of_birth=data["date_of_birth"],
                id_number=data["id_number"],
                user_id=user_id,
                face_embedding=[random.uniform(-1, 1) for _ in range(128)]  # Dummy 128-d vector for face embeddings
            )
            db.add(new_identity)
            count += 1

    db.commit()
    db.close()
    print(f"Successfully inserted {count} dummy identities.")

if __name__ == "__main__":
    insert_dummy_data()

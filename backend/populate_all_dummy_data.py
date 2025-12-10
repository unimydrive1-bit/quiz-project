
# Run with:
#   python manage.py shell < populate_all_dummy_data.py

import random
from django.contrib.auth import get_user_model
from quizzes.models import Section, Quiz, Question, Choice, QuizAssignment

User = get_user_model()

PASSWORD = "Stu12345"

print("=== Starting FULL dummy data population ===")

# 1) STUDENTS & TEACHERS

students_data = [
    {"username": "ahmed.alhazmi", "email": "ahmed.alhazmi@example.com", "university_id": "202431501"},
    {"username": "salem.alshamri", "email": "salem.alshamri@example.com", "university_id": "202431502"},
    {"username": "yaser.alomari", "email": "yaser.alomari@example.com", "university_id": "202431503"},
    {"username": "abdulrahman.qasim", "email": "abdulrahman.qasim@example.com", "university_id": "202431504"},
    {"username": "ibrahim.faraj", "email": "ibrahim.faraj@example.com", "university_id": "202431505"},
    {"username": "talal.habib", "email": "talal.habib@example.com", "university_id": "202431506"},
    {"username": "majed.almutairi", "email": "majed.almutairi@example.com", "university_id": "202431507"},
    {"username": "nawaf.albakri", "email": "nawaf.albakri@example.com", "university_id": "202431508"},
    {"username": "faisal.rabee", "email": "faisal.rabee@example.com", "university_id": "202431509"},
    {"username": "omar.sabri", "email": "omar.sabri@example.com", "university_id": "202431510"},
    {"username": "hani.aljamali", "email": "hani.aljamali@example.com", "university_id": "202431511"},
    {"username": "rakan.saeed", "email": "rakan.saeed@example.com", "university_id": "202431512"},
    {"username": "saad.hanash", "email": "saad.hanash@example.com", "university_id": "202431513"},
    {"username": "jamal.alharbi", "email": "jamal.alharbi@example.com", "university_id": "202431514"},
    {"username": "ziad.mansour", "email": "ziad.mansour@example.com", "university_id": "202431515"},
]

teachers_data = [
    {"username": "khalid.alotaibi", "email": "khalid.alotaibi@example.com"},
    {"username": "sami.alghamdi", "email": "sami.alghamdi@example.com"},
    {"username": "fahad.alsubaie", "email": "fahad.alsubaie@example.com"},
    {"username": "nasser.alqahtani", "email": "nasser.alqahtani@example.com"},
    {"username": "turki.alenezi", "email": "turki.alenezi@example.com"},
    {"username": "youssef.alharithy", "email": "youssef.alharithy@example.com"},
    {"username": "rashed.alshahrani", "email": "rashed.alshahrani@example.com"},
    {"username": "sultan.almandeel", "email": "sultan.almandeel@example.com"},
    {"username": "bandar.alzahrani", "email": "bandar.alzahrani@example.com"},
    {"username": "hamad.alruwais", "email": "hamad.alruwais@example.com"},
    {"username": "adel.almalki", "email": "adel.almalki@example.com"},
    {"username": "hussein.almazrou", "email": "hussein.almazrou@example.com"},
    {"username": "mazen.alajmi", "email": "mazen.alajmi@example.com"},
    {"username": "tariq.alharthi", "email": "tariq.alharthi@example.com"},
    {"username": "ibrahim.aljohani", "email": "ibrahim.aljohani@example.com"},
]

user_by_username = {}

print("Creating students...")
for s in students_data:
    user, created = User.objects.get_or_create(
        username=s["username"],
        defaults={
            "email": s["email"],
            "role": "student",
            "university_id": s["university_id"],
        },
    )
    if created:
        user.set_password(PASSWORD)
        user.save()
    user_by_username[user.username] = user

print("Creating teachers...")
for t in teachers_data:
    user, created = User.objects.get_or_create(
        username=t["username"],
        defaults={
            "email": t["email"],
            "role": "teacher",
            "university_id": None,
        },
    )
    if created:
        user.set_password(PASSWORD)
        user.save()
    user_by_username[user.username] = user

print(f"Total users in mapping: {len(user_by_username)}")

# 2) SECTIONS

section_codes = [
    "1-CS58341",
    "2-IS77420",
    "3-CN93512",
    "4-CE61234",
    "5-CS24987",
    "6-IS50892",
    "7-CN77104",
    "8-CE99021",
    "9-CS44172",
    "10-IS30059",
]

sections_by_code = {}
print("Creating sections...")
for code in section_codes:
    sec, _ = Section.objects.get_or_create(code=code)
    sections_by_code[code] = sec

print(f"Total sections: {len(sections_by_code)}")

# 3) ASSIGN USERS → SECTIONS

student_sections_map = {
    "ahmed.alhazmi": ["1-CS58341", "3-CN93512", "7-CN77104"],
    "salem.alshamri": ["2-IS77420", "5-CS24987"],
    "yaser.alomari": ["4-CE61234", "6-IS50892", "9-CS44172"],
    "abdulrahman.qasim": ["1-CS58341", "8-CE99021"],
    "ibrahim.faraj": ["3-CN93512", "6-IS50892"],
    "talal.habib": ["5-CS24987", "10-IS30059", "2-IS77420"],
    "majed.almutairi": ["7-CN77104", "9-CS44172"],
    "nawaf.albakri": ["4-CE61234", "1-CS58341"],
    "faisal.rabee": ["3-CN93512", "10-IS30059", "8-CE99021"],
    "omar.sabri": ["6-IS50892", "9-CS44172"],
    "hani.aljamali": ["2-IS77420", "4-CE61234"],
    "rakan.saeed": ["7-CN77104", "1-CS58341", "5-CS24987"],
    "saad.hanash": ["10-IS30059", "3-CN93512"],
    "jamal.alharbi": ["4-CE61234", "8-CE99021", "2-IS77420"],
    "ziad.mansour": ["5-CS24987", "9-CS44172"],
}

teacher_sections_map = {
    "khalid.alotaibi": ["1-CS58341", "2-IS77420"],
    "sami.alghamdi": ["3-CN93512", "7-CN77104", "9-CS44172"],
    "fahad.alsubaie": ["4-CE61234", "5-CS24987"],
    "nasser.alqahtani": ["6-IS50892", "10-IS30059"],
    "turki.alenezi": ["3-CN93512", "8-CE99021"],
    "youssef.alharithy": ["1-CS58341", "4-CE61234", "7-CN77104"],
    "rashed.alshahrani": ["2-IS77420", "5-CS24987"],
    "sultan.almandeel": ["9-CS44172", "10-IS30059"],
    "bandar.alzahrani": ["8-CE99021", "6-IS50892"],
    "hamad.alruwais": ["5-CS24987", "3-CN93512"],
    "adel.almalki": ["7-CN77104", "1-CS58341"],
    "hussein.almazrou": ["4-CE61234", "6-IS50892", "8-CE99021"],
    "mazen.alajmi": ["2-IS77420", "9-CS44172"],
    "tariq.alharthi": ["10-IS30059", "3-CN93512"],
    "ibrahim.aljohani": ["1-CS58341", "5-CS24987"],
}

print("Assigning sections to students...")
for uname, codes in student_sections_map.items():
    user = user_by_username.get(uname)
    if not user:
        print(f"WARNING: student {uname} not found, skipping")
        continue
    sec_objs = [sections_by_code[c] for c in codes if c in sections_by_code]
    user.sections.set(sec_objs)
    user.save()

print("Assigning sections to teachers...")
for uname, codes in teacher_sections_map.items():
    user = user_by_username.get(uname)
    if not user:
        print(f"WARNING: teacher {uname} not found, skipping")
        continue
    sec_objs = [sections_by_code[c] for c in codes if c in sections_by_code]
    user.sections.set(sec_objs)
    user.save()

# 4) QUIZZES (Balanced creators)

# 15 quizzes, each created by a different teacher (balanced)
quizzes_data = [
    {
        "title": "Introduction to Programming",
        "description": "First-year quiz on basic programming concepts.",
        "creator_username": "khalid.alotaibi",
    },
    {
        "title": "Computer Fundamentals",
        "description": "Quiz on fundamental computer hardware and software.",
        "creator_username": "sami.alghamdi",
    },
    {
        "title": "Research Skills",
        "description": "Quiz on basic academic research skills.",
        "creator_username": "fahad.alsubaie",
    },
    {
        "title": "Communication Skills",
        "description": "Quiz on effective communication.",
        "creator_username": "nasser.alqahtani",
    },
    {
        "title": "Mathematics I",
        "description": "Quiz on first-year math concepts.",
        "creator_username": "turki.alenezi",
    },
    {
        "title": "Networking Basics",
        "description": "Quiz on basic computer networking concepts.",
        "creator_username": "youssef.alharithy",
    },
    {
        "title": "Critical Thinking",
        "description": "Quiz on critical and creative thinking.",
        "creator_username": "rashed.alshahrani",
    },
    {
        "title": "Economics Basics",
        "description": "Quiz on basic economic concepts.",
        "creator_username": "sultan.almandeel",
    },
    {
        "title": "Management Principles",
        "description": "Quiz on basic management functions.",
        "creator_username": "bandar.alzahrani",
    },
    {
        "title": "Study Skills",
        "description": "Quiz on effective study habits.",
        "creator_username": "hamad.alruwais",
    },
    {
        "title": "Islamic Culture",
        "description": "Quiz on basic Islamic concepts.",
        "creator_username": "adel.almalki",
    },
    {
        "title": "General Physics",
        "description": "Quiz on basic physics concepts.",
        "creator_username": "hussein.almazrou",
    },
    {
        "title": "General Chemistry",
        "description": "Quiz on basic chemistry concepts.",
        "creator_username": "mazen.alajmi",
    },
    {
        "title": "English Language I",
        "description": "Quiz on basic English vocabulary and grammar.",
        "creator_username": "tariq.alharthi",
    },
    {
        "title": "Computer Skills I",
        "description": "Quiz on basic computer usage skills.",
        "creator_username": "ibrahim.aljohani",
    },
]

quiz_by_title = {}

print("Creating quizzes...")
for qd in quizzes_data:
    creator = user_by_username.get(qd["creator_username"])
    if not creator:
        print(f"WARNING: creator {qd['creator_username']} not found, skipping quiz {qd['title']}")
        continue

    # NEW: randomize time limit and max attempts
    time_minutes = random.randint(5, 15)   # between 5 and 15 minutes
    max_attempts = random.randint(1, 3)    # between 1 and 3 attempts

    quiz, created = Quiz.objects.get_or_create(
        title=qd["title"],
        creator=creator,
        defaults={
            "description": qd["description"],
            "time_limit_seconds": time_minutes * 60,
            "max_attempts": max_attempts,
            "shuffle_questions": False,
        },
    )

    # If quiz already exists, update the randomized fields
    if not created:
        quiz.description = qd["description"]
        quiz.time_limit_seconds = time_minutes * 60
        quiz.max_attempts = max_attempts
        quiz.shuffle_questions = False
        quiz.save()

    quiz_by_title[quiz.title] = quiz

print(f"Total quizzes created/updated: {len(quiz_by_title)}")

# 5) QUESTIONS & CHOICES

questions_data = {
    "Introduction to Programming": [
        {
            "order": 1,
            "text": "What is the purpose of a variable?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "To print text", "is_correct": False},
                {"text": "To store data", "is_correct": True},
                {"text": "To draw shapes", "is_correct": False},
            ],
        },
        {
            "order": 2,
            "text": "Python is an object-oriented language.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
        {
            "order": 3,
            "text": "Which data type represents whole numbers?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "float", "is_correct": False},
                {"text": "int", "is_correct": True},
                {"text": "string", "is_correct": False},
            ],
        },
        {
            "order": 4,
            "text": "Define an algorithm.",
            "qtype": "short",
            "points": 2,
            "reference_answer": "Steps solving problem",
            "choices": [],
        },
        {
            "order": 5,
            "text": "A for loop is used for repetition.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
    ],

    "Computer Fundamentals": [
        {
            "order": 1,
            "text": "The CPU is the brain of the computer.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
        {
            "order": 2,
            "text": "Which of the following is a storage device?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "CPU", "is_correct": False},
                {"text": "HDD", "is_correct": True},
                {"text": "GPU", "is_correct": False},
            ],
        },
        {
            "order": 3,
            "text": "What is an operating system?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "A control panel", "is_correct": False},
                {"text": "Software managing hardware", "is_correct": True},
                {"text": "A programming language", "is_correct": False},
            ],
        },
        {
            "order": 4,
            "text": "What does RAM do?",
            "qtype": "short",
            "points": 2,
            "reference_answer": "Stores active programs",
            "choices": [],
        },
        {
            "order": 5,
            "text": "Hard drives are faster than RAM.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": False},
                {"text": "False", "is_correct": True},
            ],
        },
    ],

    "Research Skills": [
        {
            "order": 1,
            "text": "What is the first step in research?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Write results", "is_correct": False},
                {"text": "Identify problem", "is_correct": True},
                {"text": "Cite sources", "is_correct": False},
            ],
        },
        {
            "order": 2,
            "text": "All sources must be documented.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
        {
            "order": 3,
            "text": "Which study uses numerical data?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Qualitative", "is_correct": False},
                {"text": "Experimental", "is_correct": False},
                {"text": "Quantitative", "is_correct": True},
            ],
        },
        {
            "order": 4,
            "text": "Purpose of research?",
            "qtype": "short",
            "points": 2,
            "reference_answer": "Solve knowledge gap",
            "choices": [],
        },
        {
            "order": 5,
            "text": "A questionnaire is a data collection tool.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
    ],

    "Communication Skills": [
        {
            "order": 1,
            "text": "Which is a communication skill?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Time wasting", "is_correct": False},
                {"text": "Active listening", "is_correct": True},
                {"text": "Hesitation", "is_correct": False},
            ],
        },
        {
            "order": 2,
            "text": "Body language is unimportant.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": False},
                {"text": "False", "is_correct": True},
            ],
        },
        {
            "order": 3,
            "text": "Key element of presentation?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Clarity", "is_correct": True},
                {"text": "Randomness", "is_correct": False},
                {"text": "Fear", "is_correct": False},
            ],
        },
        {
            "order": 4,
            "text": "Goal of communication?",
            "qtype": "short",
            "points": 2,
            "reference_answer": "Deliver ideas clearly",
            "choices": [],
        },
        {
            "order": 5,
            "text": "Communication includes only speaking.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": False},
                {"text": "False", "is_correct": True},
            ],
        },
    ],

    "Mathematics I": [
        {
            "order": 1,
            "text": "Result of 2 + 2 × 3?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "12", "is_correct": False},
                {"text": "8", "is_correct": True},
                {"text": "10", "is_correct": False},
            ],
        },
        {
            "order": 2,
            "text": "Zero is a natural number.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": False},
                {"text": "False", "is_correct": True},
            ],
        },
        {
            "order": 3,
            "text": "What is a prime number?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Divisible by 1 and itself", "is_correct": True},
                {"text": "Divisible by 4", "is_correct": False},
                {"text": "Divisible by 10", "is_correct": False},
            ],
        },
        {
            "order": 4,
            "text": "Value of π?",
            "qtype": "short",
            "points": 2,
            "reference_answer": "Three point one",
            "choices": [],
        },
        {
            "order": 5,
            "text": "Matrices are used in statistics.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
    ],

    "Networking Basics": [
        {
            "order": 1,
            "text": "A protocol is a communication rule set.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
        {
            "order": 2,
            "text": "Which is an internet protocol?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "JPG", "is_correct": False},
                {"text": "PDF", "is_correct": False},
                {"text": "HTTP", "is_correct": True},
            ],
        },
        {
            "order": 3,
            "text": "Function of a router?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Store files", "is_correct": False},
                {"text": "Route packets", "is_correct": True},
                {"text": "Display images", "is_correct": False},
            ],
        },
        {
            "order": 4,
            "text": "Define a network.",
            "qtype": "short",
            "points": 2,
            "reference_answer": "Connected computer systems",
            "choices": [],
        },
        {
            "order": 5,
            "text": "An IP identifies a device.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
    ],

    "Critical Thinking": [
        {
            "order": 1,
            "text": "Which is part of critical thinking?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Guessing", "is_correct": False},
                {"text": "Speed", "is_correct": False},
                {"text": "Analysis", "is_correct": True},
            ],
        },
        {
            "order": 2,
            "text": "Creative thinking depends on randomness.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": False},
                {"text": "False", "is_correct": True},
            ],
        },
        {
            "order": 3,
            "text": "Problem-solving depends on?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Repetition", "is_correct": False},
                {"text": "Experience", "is_correct": True},
                {"text": "Memorization", "is_correct": False},
            ],
        },
        {
            "order": 4,
            "text": "Define critical thinking.",
            "qtype": "short",
            "points": 2,
            "reference_answer": "Evaluate ideas logically",
            "choices": [],
        },
        {
            "order": 5,
            "text": "Every problem has one solution.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": False},
                {"text": "False", "is_correct": True},
            ],
        },
    ],

    "Economics Basics": [
        {
            "order": 1,
            "text": "What is supply?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Consumer desire", "is_correct": False},
                {"text": "Quantity offered", "is_correct": True},
                {"text": "Total income", "is_correct": False},
            ],
        },
        {
            "order": 2,
            "text": "Demand increases when price drops.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
        {
            "order": 3,
            "text": "Which is an economic resource?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Air", "is_correct": False},
                {"text": "Time", "is_correct": True},
                {"text": "Light", "is_correct": False},
            ],
        },
        {
            "order": 4,
            "text": "Goal of economics?",
            "qtype": "short",
            "points": 2,
            "reference_answer": "Manage resources efficiently",
            "choices": [],
        },
        {
            "order": 5,
            "text": "Scarcity is an economic issue.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
    ],

    "Management Principles": [
        {
            "order": 1,
            "text": "First management function?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Organizing", "is_correct": False},
                {"text": "Planning", "is_correct": True},
                {"text": "Controlling", "is_correct": False},
            ],
        },
        {
            "order": 2,
            "text": "Leadership is part of management.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
        {
            "order": 3,
            "text": "A manager must have?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Isolation", "is_correct": False},
                {"text": "Communication skills", "is_correct": True},
                {"text": "Hesitation", "is_correct": False},
            ],
        },
        {
            "order": 4,
            "text": "Purpose of planning?",
            "qtype": "short",
            "points": 2,
            "reference_answer": "Achieve future goals",
            "choices": [],
        },
        {
            "order": 5,
            "text": "Controlling happens after execution.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
    ],

    "Study Skills": [
        {
            "order": 1,
            "text": "Best memorization strategy?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Ignoring", "is_correct": False},
                {"text": "Guessing", "is_correct": False},
                {"text": "Repetition", "is_correct": True},
            ],
        },
        {
            "order": 2,
            "text": "Note-taking improves understanding.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
        {
            "order": 3,
            "text": "What reduces focus?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Noise", "is_correct": True},
                {"text": "Reading", "is_correct": False},
                {"text": "Water", "is_correct": False},
            ],
        },
        {
            "order": 4,
            "text": "Key to excellence?",
            "qtype": "short",
            "points": 2,
            "reference_answer": "Effective time management",
            "choices": [],
        },
        {
            "order": 5,
            "text": "Reviewing before exams is important.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
    ],

    "Islamic Culture": [
        {
            "order": 1,
            "text": "Meaning of Tawheed?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Many gods", "is_correct": False},
                {"text": "Worship Allah alone", "is_correct": True},
                {"text": "No prayer", "is_correct": False},
            ],
        },
        {
            "order": 2,
            "text": "The Qur’an is the word of Allah.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
        {
            "order": 3,
            "text": "First pillar of Islam?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Prayer", "is_correct": False},
                {"text": "Zakat", "is_correct": False},
                {"text": "Shahada", "is_correct": True},
            ],
        },
        {
            "order": 4,
            "text": "Meaning of faith?",
            "qtype": "short",
            "points": 2,
            "reference_answer": "Belief heart action",
            "choices": [],
        },
        {
            "order": 5,
            "text": "Honesty is a believer’s trait.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
    ],

    "General Physics": [
        {
            "order": 1,
            "text": "Speed = distance ÷ time.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
        {
            "order": 2,
            "text": "Unit of force?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Meter", "is_correct": False},
                {"text": "Watt", "is_correct": False},
                {"text": "Newton", "is_correct": True},
            ],
        },
        {
            "order": 3,
            "text": "Friction is?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Stored energy", "is_correct": False},
                {"text": "Resistance to motion", "is_correct": True},
                {"text": "Air pressure", "is_correct": False},
            ],
        },
        {
            "order": 4,
            "text": "Define speed.",
            "qtype": "short",
            "points": 2,
            "reference_answer": "Rate of motion",
            "choices": [],
        },
        {
            "order": 5,
            "text": "Gravity pulls objects downward.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
    ],

    "General Chemistry": [
        {
            "order": 1,
            "text": "Water is composed of?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "H + H + C", "is_correct": False},
                {"text": "H + O", "is_correct": False},
                {"text": "H2O", "is_correct": True},
            ],
        },
        {
            "order": 2,
            "text": "The atom is the smallest unit of matter.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
        {
            "order": 3,
            "text": "Type of bond in water?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Ionic", "is_correct": False},
                {"text": "Metallic", "is_correct": False},
                {"text": "Covalent", "is_correct": True},
            ],
        },
        {
            "order": 4,
            "text": "Define atom.",
            "qtype": "short",
            "points": 2,
            "reference_answer": "Smallest matter unit",
            "choices": [],
        },
        {
            "order": 5,
            "text": "Salt is a chemical compound.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
    ],

    "English Language I": [
        {
            "order": 1,
            "text": "Meaning of 'Book'?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Pen", "is_correct": False},
                {"text": "Paper", "is_correct": False},
                {"text": "Book", "is_correct": True},
            ],
        },
        {
            "order": 2,
            "text": "'To Be' is a basic verb.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
        {
            "order": 3,
            "text": "Plural of 'Child'?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Childs", "is_correct": False},
                {"text": "Children", "is_correct": True},
                {"text": "Childes", "is_correct": False},
            ],
        },
        {
            "order": 4,
            "text": "Meaning of Hello?",
            "qtype": "short",
            "points": 2,
            "reference_answer": "Greeting for people",
            "choices": [],
        },
        {
            "order": 5,
            "text": "English depends on tenses.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
    ],

    "Computer Skills I": [
        {
            "order": 1,
            "text": "Purpose of a mouse?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Enter text", "is_correct": False},
                {"text": "Control pointer", "is_correct": True},
                {"text": "Display images", "is_correct": False},
            ],
        },
        {
            "order": 2,
            "text": "Keyboard is an input device.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
        {
            "order": 3,
            "text": "What is a PDF?",
            "qtype": "mcq",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "Video", "is_correct": False},
                {"text": "Image", "is_correct": False},
                {"text": "Document", "is_correct": True},
            ],
        },
        {
            "order": 4,
            "text": "Define a computer.",
            "qtype": "short",
            "points": 2,
            "reference_answer": "Device processes data",
            "choices": [],
        },
        {
            "order": 5,
            "text": "Cloud storage requires internet.",
            "qtype": "tf",
            "points": 1,
            "reference_answer": None,
            "choices": [
                {"text": "True", "is_correct": True},
                {"text": "False", "is_correct": False},
            ],
        },
    ],
}

print("Creating questions and choices...")
total_questions = 0
total_choices = 0

for quiz_title, q_list in questions_data.items():
    quiz = quiz_by_title.get(quiz_title)
    if not quiz:
        print(f"WARNING: Quiz '{quiz_title}' not found, skipping its questions")
        continue

    # Clear old questions for idempotency
    quiz.questions.all().delete()

    for qd in q_list:
        question = Question.objects.create(
            quiz=quiz,
            text=qd["text"],
            qtype=qd["qtype"],
            points=qd["points"],
            order=qd["order"],
            reference_answer=qd.get("reference_answer"),
        )
        total_questions += 1

        choices = qd.get("choices", [])
        for idx, ch in enumerate(choices, start=1):
            Choice.objects.create(
                question=question,
                text=ch["text"],
                is_correct=ch["is_correct"],
                order=idx,
            )
            total_choices += 1

print(f"Questions created: {total_questions}")
print(f"Choices created: {total_choices}")

# 6) ASSIGN QUIZZES → STUDENTS

print("Assigning quizzes to students via QuizAssignment...")

students = list(User.objects.filter(role="student"))
quizzes = list(quiz_by_title.values())

if not students or not quizzes:
    print("WARNING: Missing students or quizzes, skipping QuizAssignment.")
else:
    random.seed(42)
    total_assignments_created = 0

    # For each quiz, assign it to 5–10 random students (or all if fewer)
    for quiz in quizzes:
        already_assigned_ids = set(
            QuizAssignment.objects.filter(quiz=quiz).values_list("student_id", flat=True)
        )
        available_students = [s for s in students if s.id not in already_assigned_ids]

        if not available_students:
            continue

        min_per_quiz = 5
        max_per_quiz = 10
        upper_bound = min(max_per_quiz, len(available_students))
        lower_bound = min(min_per_quiz, upper_bound)
        if upper_bound == 0:
            continue

        num_to_assign = random.randint(lower_bound, upper_bound)
        chosen_students = random.sample(available_students, num_to_assign)

        for student in chosen_students:
            obj, created = QuizAssignment.objects.get_or_create(
                quiz=quiz,
                student=student,
                defaults={"assigned_by": quiz.creator},
            )
            if created:
                total_assignments_created += 1

    # Ensure each student has at least 1 quiz
    for student in students:
        has_any = QuizAssignment.objects.filter(student=student).exists()
        if not has_any:
            quiz = random.choice(quizzes)
            obj, created = QuizAssignment.objects.get_or_create(
                quiz=quiz,
                student=student,
                defaults={"assigned_by": quiz.creator},
            )
            if created:
                total_assignments_created += 1

    print(f"QuizAssignment rows created: {total_assignments_created}")

print("=== DONE: full dummy data seeded ===")

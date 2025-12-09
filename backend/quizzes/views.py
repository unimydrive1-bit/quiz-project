from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.db import transaction

from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response

from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .models import (
    Quiz,
    Question,
    Choice,
    QuizAssignment,
    Attempt,
    AttemptAnswer,
    Section,
)

from .serializers import (
    QuizSerializer,
    QuizCreateUpdateSerializer,
    QuestionSerializer,
    QuestionTeacherSerializer,
    QuizAssignmentSerializer,
    AttemptSerializer,
    AttemptAnswerSerializer,
    RegisterSerializer,
    CustomTokenObtainPairSerializer,
    ChoiceCreateSerializer,
    UserSerializer,
    StudentQuizListSerializer,
    SectionSerializer,
)
from .permissions import IsTeacher, IsStudent


# ===================
# SIMPLE SHORT ANSWER CHECK
# ===================

def simple_short_answer_correct(student_answer, reference):
    """Very simple exact matching with cleanup."""
    if not student_answer or not reference:
        return False

    # Normalize
    s = student_answer.strip().lower()
    r = reference.strip().lower()

    # Remove punctuation
    import re
    s = re.sub(r"[^\w\s]", "", s)
    r = re.sub(r"[^\w\s]", "", r)

    # Remove extra spaces
    s = " ".join(s.split())
    r = " ".join(r.split())

    return s == r


# ===================
# AUTH
# ===================

class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
    permission_classes = [AllowAny]


class CustomTokenRefreshView(TokenRefreshView):
    permission_classes = [AllowAny]


# ===================
# QUIZ CRUD
# ===================

class QuizViewSet(viewsets.ModelViewSet):
    queryset = Quiz.objects.all().select_related("creator")
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.is_authenticated and user.is_teacher():
            return Quiz.objects.filter(creator=user).select_related("creator")

        return Quiz.objects.all().select_related("creator")

    def get_serializer_class(self):
        user = self.request.user

        if user.is_authenticated and user.is_teacher():

            if self.action == "create":
                return QuizSerializer

            if self.action in ["update", "partial_update"]:
                return QuizCreateUpdateSerializer

            return QuizSerializer

        return QuizSerializer

    def perform_create(self, serializer):
        serializer.save(creator=self.request.user)

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy", "assign"]:
            return [IsAuthenticated(), IsTeacher()]
        return [IsAuthenticated()]

    @action(detail=True, methods=["post"], permission_classes=[IsAuthenticated, IsTeacher])
    def assign(self, request, pk=None):
        quiz = self.get_object()
        student_ids = request.data.get("students", [])
        if not isinstance(student_ids, list):
            return Response({"detail": "students must be a list of ids"}, status=400)

        created = []
        for sid in student_ids:
            assignment, was_created = QuizAssignment.objects.get_or_create(
                quiz=quiz,
                student_id=sid,
                defaults={"assigned_by": request.user},
            )
            if was_created:
                created.append(assignment.id)

        return Response({"created_assignments": created}, status=200)


# ===================
# QUESTIONS
# ===================

class QuestionViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Question.objects.all().select_related("quiz")
        quiz_id = self.request.query_params.get("quiz")
        if quiz_id:
            queryset = queryset.filter(quiz_id=quiz_id)
        return queryset

    def get_serializer_class(self):
        if self.request.user.is_authenticated and self.request.user.is_teacher():
            return QuestionTeacherSerializer
        return QuestionSerializer

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [IsAuthenticated(), IsTeacher()]
        return [IsAuthenticated()]


# ===================
# CHOICES
# ===================

class ChoiceViewSet(viewsets.ModelViewSet):
    queryset = Choice.objects.all().select_related("question", "question__quiz")
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        return ChoiceCreateSerializer

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [IsAuthenticated(), IsTeacher()]
        return [IsAuthenticated()]


# ===================
# SCORING
# ===================

def _calculate_attempt_score(attempt: Attempt):
    answers = attempt.answers.select_related("question", "selected_choice")
    total_points = sum(q.points for q in attempt.quiz.questions.all())
    earned_points = 0
    total_correct = 0
    total_wrong = 0

    for ans in answers:
        q = ans.question

        # MCQ + TRUE/FALSE
        if q.qtype in ("mcq", "tf"):
            if ans.selected_choice and ans.selected_choice.is_correct:
                ans.is_correct = True
                total_correct += 1
                earned_points += q.points
            else:
                ans.is_correct = False
                total_wrong += 1
            ans.save()
            continue

        # SHORT ANSWER
        if q.qtype == "short":
            student = ans.short_answer_text or ""
            ref = q.reference_answer or ""

            ans.is_correct = simple_short_answer_correct(student, ref)

            if ans.is_correct:
                total_correct += 1
                earned_points += q.points
            else:
                total_wrong += 1

            ans.save()
            continue

    percent = (earned_points / total_points * 100) if total_points > 0 else 0
    attempt.total_correct = total_correct
    attempt.total_wrong = total_wrong
    attempt.score = round(percent, 2)
    attempt.status = "finished"
    attempt.finish_time = timezone.now()
    attempt.save()

    return attempt


# ===================
# STUDENT ASSIGNED QUIZZES
# ===================

class StudentAssignedQuizzesView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        assignments = (
            QuizAssignment.objects
            .filter(student=request.user, is_active=True)
            .select_related("quiz")
            .order_by("-assigned_at")
        )

        result = []
        for assignment in assignments:
            quiz = assignment.quiz
            quiz_data = QuizSerializer(quiz).data

            attempts_qs = Attempt.objects.filter(
                quiz=quiz,
                student=request.user
            )

            attempts_taken = attempts_qs.count()
            finished_attempts = attempts_qs.filter(
                status="finished"
            ).exclude(score__isnull=True)

            last_attempt = finished_attempts.order_by("-finish_time").first()
            best_attempt = finished_attempts.order_by("-score").first()

            last_score = last_attempt.score if last_attempt else None
            best_score = best_attempt.score if best_attempt else None

            can_attempt = (
                quiz.max_attempts is None or
                attempts_taken < quiz.max_attempts
            )

            is_completed = finished_attempts.exists()

            quiz_data.update(
                {
                    "attempts_taken": attempts_taken,
                    "last_score": last_score,
                    "best_score": best_score,
                    "can_attempt": can_attempt,
                    "is_completed": is_completed,
                }
            )

            result.append(quiz_data)

        return Response(result)


# ===================
# START ATTEMPT
# ===================

class StartAttemptView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def post(self, request, quiz_pk):
        quiz = get_object_or_404(Quiz, pk=quiz_pk)

        assigned = QuizAssignment.objects.filter(
            quiz=quiz, student=request.user, is_active=True
        )
        if not assigned.exists():
            return Response({"detail": "Quiz not assigned to you"}, status=403)

        existing_attempts = Attempt.objects.filter(
            quiz=quiz, student=request.user
        ).count()

        if quiz.max_attempts is not None and existing_attempts >= quiz.max_attempts:
            return Response(
                {"detail": "Maximum attempt limit reached."},
                status=403
            )

        attempt = Attempt.objects.create(
            quiz=quiz,
            student=request.user,
            start_time=timezone.now(),
            status="in_progress",
            time_limit_seconds=quiz.time_limit_seconds,
        )

        serializer = AttemptSerializer(attempt)
        return Response(serializer.data, status=201)


# ===================
# ATTEMPT DETAIL
# ===================

class AttemptDetailView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request, attempt_pk):
        attempt = get_object_or_404(Attempt, pk=attempt_pk, student=request.user)
        serializer = AttemptSerializer(attempt)
        return Response(serializer.data)


# ===================
# SUBMIT ANSWER
# ===================

class SubmitAnswerView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def post(self, request, attempt_pk):
        attempt = get_object_or_404(Attempt, pk=attempt_pk, student=request.user)
        if attempt.status != "in_progress":
            return Response({"detail": "Attempt already finished"}, status=400)

        if attempt.time_limit_seconds and attempt.time_left_seconds() == 0:
            return Response({"detail": "Time is up"}, status=400)

        question_id = request.data.get("question")
        selected_choice_id = request.data.get("selected_choice")
        short_answer = request.data.get("short_answer_text")

        if not question_id:
            return Response({"detail": "question is required"}, status=400)

        question = get_object_or_404(Question, pk=question_id, quiz=attempt.quiz)
        aa, _ = AttemptAnswer.objects.get_or_create(attempt=attempt, question=question)
        aa.selected_choice_id = selected_choice_id if selected_choice_id else None
        aa.short_answer_text = short_answer or None

        if question.qtype in ("mcq", "tf") and aa.selected_choice_id:
            choice = get_object_or_404(Choice, pk=aa.selected_choice_id, question=question)
            aa.is_correct = bool(choice.is_correct)

        aa.save()
        return Response(AttemptAnswerSerializer(aa).data, status=200)


# ===================
# FINISH ATTEMPT
# ===================

class FinishAttemptView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    @transaction.atomic
    def post(self, request, attempt_pk):
        attempt = get_object_or_404(Attempt, pk=attempt_pk, student=request.user)

        if attempt.status == "finished":
            return Response({"detail": "Already finished"}, status=400)

        attempt = _calculate_attempt_score(attempt)

        return Response(
            {
                "score": attempt.score,
                "total_correct": attempt.total_correct,
                "total_wrong": attempt.total_wrong,
            }
        )


# ===================
# REVIEW WRONG ANSWERS
# ===================

class ReviewWrongAnswersView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request, attempt_pk):
        attempt = get_object_or_404(Attempt, pk=attempt_pk, student=request.user)
        wrongs = attempt.answers.filter(is_correct=False).select_related(
            "question", "selected_choice"
        )
        wrong_list = list(wrongs)
        import random
        random.shuffle(wrong_list)

        serializer = AttemptAnswerSerializer(wrong_list, many=True)
        return Response(serializer.data)


# ===================
# TEACHER STUDENT LIST
# ===================

from django.contrib.auth import get_user_model
User = get_user_model()


class StudentListForTeacherView(APIView):
    permission_classes = [IsAuthenticated, IsTeacher]

    def get(self, request):
        teacher = request.user
        teacher_section_ids = teacher.sections.values_list("id", flat=True)

        students = User.objects.filter(
            role="student",
            sections__in=teacher_section_ids
        ).distinct()

        data = [
            {
                "id": s.id,
                "username": s.username,
                "email": s.email,
                "university_id": s.university_id,
                "sections": list(s.sections.values("id", "code")),
            }
            for s in students
        ]

        return Response(data)


# ===================
# TEACHER QUIZ SUMMARY
# ===================

class TeacherQuizSummaryView(APIView):
    permission_classes = [IsAuthenticated, IsTeacher]

    def get(self, request):
        quizzes = Quiz.objects.filter(creator=request.user)
        data = []
        for quiz in quizzes:
            attempts_count = quiz.attempts.count()
            data.append(
                {
                    "quiz_id": quiz.id,
                    "title": quiz.title,
                    "attempts": attempts_count,
                }
            )
        return Response(data)


class TeacherQuizAttemptsView(APIView):
    permission_classes = [IsAuthenticated, IsTeacher]

    def get(self, request, quiz_pk):
        quiz = get_object_or_404(Quiz, pk=quiz_pk, creator=request.user)

        # PRELOAD student + sections
        attempts = quiz.attempts.select_related("student").prefetch_related(
            "student__sections"
        )

        data = []
        for a in attempts:
            data.append({
                "id": a.id,
                "quiz": {
                    "id": a.quiz.id,
                    "title": a.quiz.title,
                },
                "student": {
                    "id": a.student.id,
                    "username": a.student.username,
                    "university_id": a.student.university_id,
                    "sections": list(a.student.sections.values("id", "code")),
                },
                "student_name": a.student.username,
                "student_university_id": a.student.university_id,
                "score": a.score,
                "status": a.status,
                "finish_time": a.finish_time,
            })

        return Response(data)



# ===================
# SUPER ADMIN API
# ===================

from rest_framework.permissions import AllowAny
from rest_framework.views import APIView


class SuperAdminUserListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        teachers = User.objects.filter(role="teacher")
        students = User.objects.filter(role="student")

        def serialize_user(u):
            return {
                "id": u.id,
                "username": u.username,
                "email": u.email,
                "university_id": getattr(u, "university_id", None),
                "sections": list(u.sections.values("id", "code")),
            }

        return Response({
            "teachers": [serialize_user(t) for t in teachers],
            "students": [serialize_user(s) for s in students],
        })


class SuperAdminDeleteUserView(APIView):
    permission_classes = [AllowAny]

    def delete(self, request, user_id):
        try:
            user = User.objects.get(id=user_id)
            user.delete()
            return Response({"message": "User deleted successfully"})
        except User.DoesNotExist:
            return Response({"error": "User not found"}, status=404)


# ===================
# SECTION MANAGEMENT
# ===================

class SectionListCreateView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        sections = Section.objects.all().order_by("code")
        return Response(SectionSerializer(sections, many=True).data)

    def post(self, request):
        code = request.data.get("code", "").strip()

        import re
        pattern = r"^\d{1,2}-[A-Za-z]{2}\d{5}$"
        if not re.match(pattern, code):
            return Response({"error": "Invalid section format"}, status=400)

        section = Section.objects.create(code=code)
        return Response(SectionSerializer(section).data, status=201)


class SectionDeleteView(APIView):
    permission_classes = [AllowAny]

    def delete(self, request, section_id):
        try:
            section = Section.objects.get(id=section_id)
            section.delete()
            return Response({"message": "Section deleted"})
        except Section.DoesNotExist:
            return Response({"error": "Not found"}, status=404)


class AssignSectionsToUserView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        user_id = request.data.get("user_id")
        section_ids = request.data.get("section_ids", [])

        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"error": "User not found"}, status=404)

        user.sections.set(section_ids)
        user.save()

        return Response({"message": "Sections assigned"})

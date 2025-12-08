from django.contrib.auth import get_user_model
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer


from .models import (
    Quiz,
    Question,
    Choice,
    QuizAssignment,
    Attempt,
    AttemptAnswer,
    Section,
)

User = get_user_model()


# ===============================
#        AUTH SERIALIZERS
# ===============================


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    university_id = serializers.CharField(
        required=False,
        allow_blank=True,
        allow_null=True,
    )

    class Meta:
        model = User
        fields = ["id", "username", "email", "password", "role", "university_id"]

    def validate(self, data):
        role = data.get("role")
        university_id = data.get("university_id")

        if role == "student":
            if not university_id:
                raise serializers.ValidationError(
                    {
                        "university_id": "University ID is required for students."
                    }
                )
            if not (university_id.isdigit() and len(university_id) == 9):
                raise serializers.ValidationError(
                    {
                        "university_id": "University ID must be exactly 9 digits."
                    }
                )

        if role == "teacher":
            data["university_id"] = None

        return data

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = user.role
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = {
            "id": self.user.id,
            "username": self.user.username,
            "email": self.user.email,
            "role": self.user.role,
        }
        return data


# ===============================
#       BASIC MODEL SERIALIZERS
# ===============================


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email", "role", "university_id"]


class ChoiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Choice
        fields = ["id", "text", "order"]


class ChoiceTeacherSerializer(serializers.ModelSerializer):
    class Meta:
        model = Choice
        fields = ["id", "text", "order", "is_correct"]


class ChoiceCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Choice
        fields = ["id", "question", "text", "is_correct", "order"]

    def validate(self, data):
        """
        For MCQ questions, only allow a single correct choice.
        """
        # Existing instance (update) or new question (create)
        question = data.get("question") or getattr(self.instance, "question", None)
        if question is None:
            return data

        # What will is_correct be after save?
        new_is_correct = data.get(
            "is_correct",
            getattr(self.instance, "is_correct", False),
        )

        if question.qtype == "mcq" and new_is_correct:
            qs = Choice.objects.filter(question=question, is_correct=True)
            if self.instance is not None:
                qs = qs.exclude(pk=self.instance.pk)

            if qs.exists():
                raise serializers.ValidationError(
                    {
                        "is_correct": "Only one correct choice is allowed for this question."
                    }
                )

        return data


class QuestionSerializer(serializers.ModelSerializer):
    choices = ChoiceSerializer(many=True, read_only=True)

    class Meta:
        model = Question
        fields = ["id", "text", "qtype", "points", "order", "reference_answer", "choices"]


class QuestionTeacherSerializer(serializers.ModelSerializer):
    choices = ChoiceTeacherSerializer(many=True, read_only=True)

    class Meta:
        model = Question
        fields = [
            "id",
            "quiz",
            "text",
            "qtype",
            "points",
            "order",
            "reference_answer",
            "choices",
        ]


# ===============================
#         QUIZ SERIALIZERS
# ===============================


class QuizSerializer(serializers.ModelSerializer):
    creator = UserSerializer(read_only=True)
    questions = QuestionSerializer(many=True, read_only=True)

    class Meta:
        model = Quiz
        fields = [
            "id",
            "title",
            "description",
            "time_limit_seconds",
            "max_attempts",
            "shuffle_questions",
            "created_at",
            "creator",
            "questions",
        ]


class QuizCreateUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Quiz
        fields = [
            "id",
            "title",
            "description",
            "time_limit_seconds",
            "max_attempts",
            "shuffle_questions",
        ]


# ===============================
#       ASSIGNMENT SERIALIZER
# ===============================


class QuizAssignmentSerializer(serializers.ModelSerializer):
    quiz = serializers.PrimaryKeyRelatedField(queryset=Quiz.objects.all())
    student = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role="student")
    )

    class Meta:
        model = QuizAssignment
        fields = [
            "id",
            "quiz",
            "student",
            "assigned_by",
            "assigned_at",
            "available_from",
            "available_until",
            "is_active",
        ]
        read_only_fields = ["assigned_by", "assigned_at"]


# ===============================
#        ATTEMPT SERIALIZERS
# ===============================


class AttemptAnswerSerializer(serializers.ModelSerializer):
    question_text = serializers.CharField(source="question.text", read_only=True)
    selected_choice_text = serializers.CharField(
        source="selected_choice.text",
        read_only=True,
    )
    # ⭐ NEW: include correct answer text for review/summary
    correct_answer_text = serializers.SerializerMethodField()

    class Meta:
        model = AttemptAnswer
        fields = [
            "id",
            "attempt",
            "question",
            "selected_choice",
            "short_answer_text",
            "is_correct",
            "answered_at",
            "question_text",
            "selected_choice_text",
            "correct_answer_text",  # ⭐ NEW
        ]
        read_only_fields = ["is_correct", "answered_at"]

    def get_correct_answer_text(self, obj):
        q = obj.question

        # MCQ / True-False: take the correct choice
        if q.qtype in ("mcq", "tf"):
            correct = q.choices.filter(is_correct=True).first()
            return correct.text if correct else None

        # Short answer: use reference_answer on question
        if q.qtype == "short":
            return getattr(q, "reference_answer", None)

        return None


class AttemptSerializer(serializers.ModelSerializer):
    quiz = QuizSerializer(read_only=True)
    answers = AttemptAnswerSerializer(many=True, read_only=True)
    student_name = serializers.CharField(source="student.username", read_only=True)
    student_university_id = serializers.CharField(
        source="student.university_id",
        read_only=True,
    )

    class Meta:
        model = Attempt
        fields = [
            "id",
            "quiz",
            "student",
            "student_name",
            "student_university_id",
            "start_time",
            "finish_time",
            "status",
            "score",
            "total_correct",
            "total_wrong",
            "time_limit_seconds",
            "answers",
        ]
        read_only_fields = [
            "student",
            "start_time",
            "finish_time",
            "status",
            "score",
            "total_correct",
            "total_wrong",
        ]


# ===============================
#   STUDENT QUIZ LIST SERIALIZER
# ===============================


class StudentQuizListSerializer(serializers.ModelSerializer):
    """
    Serializer used for the student dashboard:
    - includes questions (so frontend can check count)
    - includes attempts_taken, last_score, can_attempt, is_completed.
    """

    questions = QuestionSerializer(many=True, read_only=True)
    attempts_taken = serializers.SerializerMethodField()
    last_score = serializers.SerializerMethodField()
    can_attempt = serializers.SerializerMethodField()
    is_completed = serializers.SerializerMethodField()

    class Meta:
        model = Quiz
        fields = [
            "id",
            "title",
            "description",
            "time_limit_seconds",
            "max_attempts",
            "created_at",
            "questions",
            "attempts_taken",
            "last_score",
            "can_attempt",
            "is_completed",
        ]

    def get_attempts_taken(self, obj):
        user = self.context["request"].user
        return Attempt.objects.filter(student=user, quiz=obj).count()

    def get_last_score(self, obj):
        user = self.context["request"].user
        attempts = Attempt.objects.filter(
            student=user,
            quiz=obj,
            status="finished",
        ).exclude(score__isnull=True)
        best = attempts.order_by("-score").first()
        return best.score if best else None

    def get_can_attempt(self, obj):
        user = self.context["request"].user
        taken = Attempt.objects.filter(student=user, quiz=obj).count()
        if obj.max_attempts is None:
            return True
        return taken < obj.max_attempts

    def get_is_completed(self, obj):
        user = self.context["request"].user
        return Attempt.objects.filter(
            student=user,
            quiz=obj,
            status="finished",
        ).exists()


class SectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Section
        fields = ["id", "code"]

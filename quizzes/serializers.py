from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Quiz, Question, Choice, Assignment, Attempt, AttemptAnswer

class ChoiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Choice
        fields = ["id", "text"]

class QuestionSerializer(serializers.ModelSerializer):
    choices = ChoiceSerializer(many=True, read_only=True)

    class Meta:
        model = Question
        fields = ["id", "text", "question_type", "choices"]

class QuizSerializer(serializers.ModelSerializer):
    questions = QuestionSerializer(many=True, read_only=True)

    class Meta:
        model = Quiz
        fields = ["id", "title", "description", "questions"]

class AttemptSerializer(serializers.ModelSerializer):
    quiz = QuizSerializer(read_only=True)

    class Meta:
        model = Attempt
        fields = ["id", "quiz", "score", "is_finished"]

from rest_framework import serializers
from .models import Quiz, Question, Choice, Attempt, AttemptAnswer


class ChoiceReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Choice
        # We don't expose is_correct here, only in AttemptAnswer
        fields = ["id", "text"]


class QuestionReviewSerializer(serializers.ModelSerializer):
    choices = ChoiceReviewSerializer(many=True, read_only=True)

    class Meta:
        model = Question
        fields = ["id", "text", "question_type", "choices"]


class AttemptAnswerReviewSerializer(serializers.ModelSerializer):
    question = QuestionReviewSerializer(read_only=True)
    selected_choice = ChoiceReviewSerializer(read_only=True)

    class Meta:
        model = AttemptAnswer
        fields = ["id", "question", "selected_choice", "is_correct"]


class AttemptReviewSerializer(serializers.ModelSerializer):
    quiz = serializers.CharField(source="quiz.title", read_only=True)
    answers = AttemptAnswerReviewSerializer(many=True, read_only=True)

    class Meta:
        model = Attempt
        fields = ["id", "quiz", "score", "is_finished", "created_at", "answers"]

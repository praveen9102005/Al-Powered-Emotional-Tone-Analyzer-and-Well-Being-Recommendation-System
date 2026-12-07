
from app.recommendation_engine import get_recommendations

emotions = {
    "sadness": 0.80,
    "anger": 0.10,
    "joy": 0.05,
    "fear": 0.03,
    "love": 0.01,
    "surprise": 0.01
}

result = get_recommendations(emotions)

print("\nMOODMENTOR RECOMMENDATION RESULT")
print("--------------------------------")

print("Dominant Emotion:", result["dominant_emotion"])
print("Confidence:", result["confidence"])
print("Detected:", result["emotion_detected"])

for index, item in enumerate(result["recommendations"], start=1):
    print(f"\n{index}. {item['title']}")
    print("Category:", item["category"])
    print("Suggestion:", item["suggestion"])

print("\nMessage:", result["message"])
print("Disclaimer:", result["disclaimer"])
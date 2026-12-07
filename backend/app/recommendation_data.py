
# Milestone 3 - Curated Wellness Recommendation Dataset

recommendation_data = {
    "joy": [
        {
            "category": "Gratitude",
            "title": "Gratitude Journaling",
            "suggestion": "Write down three things you appreciate today."
        },
        {
            "category": "Social Connection",
            "title": "Share Your Happiness",
            "suggestion": "Share a positive moment with a friend or family member."
        },
        {
            "category": "Personal Growth",
            "title": "Celebrate Your Progress",
            "suggestion": "Take a moment to recognize something you have achieved."
        },
        {
            "category": "Mindfulness",
            "title": "Enjoy the Present",
            "suggestion": "Spend a few minutes appreciating what is going well."
        }
    ],

    "sadness": [
        {
            "category": "Social Support",
            "title": "Talk to Someone",
            "suggestion": "Consider talking with someone you trust about how you feel."
        },
        {
            "category": "Music",
            "title": "Comforting Music",
            "suggestion": "Listen to music that helps you feel calm and supported."
        },
        {
            "category": "Journaling",
            "title": "Express Your Thoughts",
            "suggestion": "Write down your thoughts without judging yourself."
        },
        {
            "category": "Physical Activity",
            "title": "Gentle Outdoor Walk",
            "suggestion": "If you feel comfortable, take a short walk outdoors."
        }
    ],

    "anger": [
        {
            "category": "Breathing",
            "title": "Slow Breathing",
            "suggestion": "Breathe in gently and breathe out slowly for a few minutes."
        },
        {
            "category": "Relaxation",
            "title": "Take a Short Break",
            "suggestion": "Step away from the situation briefly before responding."
        },
        {
            "category": "Physical Activity",
            "title": "Gentle Movement",
            "suggestion": "Try a gentle walk or light stretching."
        },
        {
            "category": "Mindfulness",
            "title": "Pause and Reflect",
            "suggestion": "Notice what you are feeling and give yourself time to respond."
        }
    ],

    "fear": [
        {
            "category": "Breathing",
            "title": "Grounding Breaths",
            "suggestion": "Try slow, comfortable breathing and focus on the present moment."
        },
        {
            "category": "Social Support",
            "title": "Reach Out",
            "suggestion": "Consider sharing your concerns with someone you trust."
        },
        {
            "category": "Task Management",
            "title": "Small Steps",
            "suggestion": "Break a challenging task into smaller, manageable steps."
        },
        {
            "category": "Grounding",
            "title": "Five Senses Exercise",
            "suggestion": "Notice five things you see, four things you feel, and three things you hear."
        }
    ],

    "surprise": [
        {
            "category": "Mindfulness",
            "title": "Pause and Process",
            "suggestion": "Take a moment to understand what happened and how you feel."
        },
        {
            "category": "Breathing",
            "title": "Calm Breathing",
            "suggestion": "Take a few slow, comfortable breaths."
        },
        {
            "category": "Reflection",
            "title": "Write It Down",
            "suggestion": "Write down what surprised you and what you would like to do next."
        },
        {
            "category": "Decision Making",
            "title": "Take Your Time",
            "suggestion": "Give yourself time to think before making an important decision."
        }
    ],

    "love": [
        {
            "category": "Social Connection",
            "title": "Quality Time",
            "suggestion": "Spend meaningful time with someone important to you."
        },
        {
            "category": "Gratitude",
            "title": "Express Appreciation",
            "suggestion": "Let someone know that you appreciate them."
        },
        {
            "category": "Kindness",
            "title": "Small Act of Kindness",
            "suggestion": "Do something thoughtful for someone today."
        },
        {
            "category": "Journaling",
            "title": "Positive Memories",
            "suggestion": "Write about a meaningful moment or relationship in your life."
        }
    ]
}


# Default fallback suggestions when confidence is low.
fallback_recommendations = [
    {
        "category": "Mindfulness",
        "title": "Take a Moment",
        "suggestion": "Pause for a moment and notice how you are feeling."
    },
    {
        "category": "Physical Activity",
        "title": "Gentle Movement",
        "suggestion": "Consider a short walk or some comfortable stretching."
    },
    {
        "category": "Self Care",
        "title": "Personal Time",
        "suggestion": "Take a short break and do something you enjoy."
    }
]

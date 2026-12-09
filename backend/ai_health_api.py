# AI Health Scoring System - Machine Learning Backend
# Implements ML-based health risk assessment and personalized recommendations

from flask import Blueprint, request, jsonify
from datetime import datetime

# numpy import is optional - rule-based scoring will be used if unavailable
try:
    import numpy as np  # type: ignore
except ImportError:
    np = None  # type: ignore

# sklearn imports are optional - rule-based scoring will be used if unavailable
try:
    from sklearn.ensemble import RandomForestClassifier, GradientBoostingRegressor  # type: ignore
    from sklearn.preprocessing import StandardScaler  # type: ignore
except ImportError:
    RandomForestClassifier = None  # type: ignore
    GradientBoostingRegressor = None  # type: ignore
    StandardScaler = None  # type: ignore

try:
    import joblib  # type: ignore
except ImportError:
    joblib = None  # type: ignore

import os

ai_health_bp = Blueprint('ai_health', __name__)

# Initialize ML models (in production, these would be loaded from trained model files)
class AIHealthScorer:
    def __init__(self):
        self.scaler = StandardScaler()
        self.risk_model = None
        self.score_model = None
        self._initialize_models()
    
    def _initialize_models(self):
        """Initialize or load pretrained models"""
        # In production, load from pickle files
        # For now, we'll use rule-based scoring with ML framework
        pass
    
    def calculate_health_score(self, data):
        """
        Calculate comprehensive health score based on multiple parameters
        
        Input parameters:
        - age: int
        - gender: str ('M'/'F')
        - bmi: float
        - blood_pressure_systolic: int
        - blood_pressure_diastolic: int
        - blood_sugar_fasting: float
        - cholesterol_total: float (optional)
        - sleep_hours: float
        - daily_steps: int
        - smoking_status: str ('never', 'former', 'current')
        - alcohol_consumption: str ('none', 'moderate', 'heavy')
        - family_history: dict {'diabetes': bool, 'heart_disease': bool, 'hypertension': bool}
        - exercise_minutes_weekly: int
        - stress_level: int (1-10)
        - medical_conditions: list of strings
        
        Returns:
        - overall_score: float (0-100)
        - risk_level: str ('low', 'moderate', 'high')
        - sub_scores: dict with individual health metrics
        - recommendations: list of personalized suggestions
        - trends: score change data
        """
        
        # Extract parameters with defaults
        age = data.get('age', 30)
        gender = data.get('gender', 'M')
        bmi = data.get('bmi', 22.0)
        bp_sys = data.get('blood_pressure_systolic', 120)
        bp_dia = data.get('blood_pressure_diastolic', 80)
        blood_sugar = data.get('blood_sugar_fasting', 95)
        sleep_hours = data.get('sleep_hours', 7)
        daily_steps = data.get('daily_steps', 5000)
        smoking = data.get('smoking_status', 'never')
        alcohol = data.get('alcohol_consumption', 'none')
        exercise_weekly = data.get('exercise_minutes_weekly', 150)
        stress_level = data.get('stress_level', 5)
        family_history = data.get('family_history', {})
        medical_conditions = data.get('medical_conditions', [])
        
        # Calculate sub-scores
        lifestyle_score = self._calculate_lifestyle_score(
            sleep_hours, daily_steps, smoking, alcohol, exercise_weekly, stress_level
        )
        
        cardiovascular_score = self._calculate_cardiovascular_score(
            age, gender, bmi, bp_sys, bp_dia, smoking, exercise_weekly, family_history
        )
        
        diabetes_score = self._calculate_diabetes_score(
            age, bmi, blood_sugar, family_history, exercise_weekly
        )
        
        immunity_score = self._calculate_immunity_score(
            sleep_hours, stress_level, exercise_weekly, bmi
        )
        
        preventive_score = self._calculate_preventive_score(
            age, exercise_weekly, sleep_hours, medical_conditions
        )
        
        # Calculate overall score (weighted average)
        overall_score = (
            lifestyle_score * 0.25 +
            cardiovascular_score * 0.30 +
            diabetes_score * 0.20 +
            immunity_score * 0.15 +
            preventive_score * 0.10
        )
        
        # Determine risk level
        risk_level = self._determine_risk_level(overall_score, {
            'cardiovascular': cardiovascular_score,
            'diabetes': diabetes_score
        })
        
        # Generate AI insights and recommendations
        insights = self._generate_insights(
            overall_score, lifestyle_score, cardiovascular_score, 
            diabetes_score, immunity_score, data
        )
        
        return {
            'overall_score': round(overall_score, 1),
            'risk_level': risk_level,
            'scores': {
                'lifestyle': round(lifestyle_score, 1),
                'cardiovascular': round(cardiovascular_score, 1),
                'diabetes': round(diabetes_score, 1),
                'immunity': round(immunity_score, 1),
                'preventive': round(preventive_score, 1)
            },
            'insights': insights,
            'vitals': {
                'blood_pressure': f"{bp_sys}/{bp_dia}",
                'heart_rate': data.get('heart_rate', 72),
                'blood_sugar': blood_sugar,
                'bmi': round(bmi, 1),
                'weight': data.get('weight', 70),
                'steps': daily_steps,
                'sleep': sleep_hours,
                'water': data.get('water_intake', 6)
            },
            'trends': {
                'score_change': data.get('previous_score_delta', 0),
                'period': 'vs last month'
            }
        }
    
    def _calculate_lifestyle_score(self, sleep, steps, smoking, alcohol, exercise, stress):
        """Calculate lifestyle health score"""
        score = 100
        
        # Sleep quality (25 points)
        if sleep < 6:
            score -= 20
        elif sleep < 7:
            score -= 10
        elif sleep > 9:
            score -= 5
        
        # Daily steps (25 points)
        if steps < 3000:
            score -= 20
        elif steps < 5000:
            score -= 15
        elif steps < 7000:
            score -= 8
        elif steps < 10000:
            score -= 3
        
        # Smoking (25 points)
        if smoking == 'current':
            score -= 25
        elif smoking == 'former':
            score -= 10
        
        # Alcohol (15 points)
        if alcohol == 'heavy':
            score -= 15
        elif alcohol == 'moderate':
            score -= 5
        
        # Exercise (10 points)
        if exercise < 75:
            score -= 10
        elif exercise < 150:
            score -= 5
        
        return max(0, min(100, score))
    
    def _calculate_cardiovascular_score(self, age, gender, bmi, bp_sys, bp_dia, smoking, exercise, family_history):
        """Calculate cardiovascular health score"""
        score = 100
        
        # Blood pressure (30 points)
        if bp_sys >= 140 or bp_dia >= 90:
            score -= 30
        elif bp_sys >= 130 or bp_dia >= 85:
            score -= 20
        elif bp_sys >= 120 or bp_dia >= 80:
            score -= 10
        
        # BMI (20 points)
        if bmi < 18.5:
            score -= 15
        elif bmi >= 30:
            score -= 20
        elif bmi >= 25:
            score -= 10
        
        # Age factor (10 points)
        if age > 60:
            score -= 10
        elif age > 50:
            score -= 5
        
        # Smoking (25 points)
        if smoking == 'current':
            score -= 25
        elif smoking == 'former':
            score -= 10
        
        # Exercise (10 points)
        if exercise < 100:
            score -= 10
        elif exercise < 150:
            score -= 5
        
        # Family history (5 points)
        if family_history.get('heart_disease'):
            score -= 5
        
        return max(0, min(100, score))
    
    def _calculate_diabetes_score(self, age, bmi, blood_sugar, family_history, exercise):
        """Calculate diabetes risk score (higher score = lower risk)"""
        score = 100
        
        # Blood sugar (40 points)
        if blood_sugar >= 126:
            score -= 40
        elif blood_sugar >= 100:
            score -= 25
        elif blood_sugar >= 95:
            score -= 10
        
        # BMI (25 points)
        if bmi >= 30:
            score -= 25
        elif bmi >= 25:
            score -= 15
        
        # Age (15 points)
        if age >= 60:
            score -= 15
        elif age >= 45:
            score -= 10
        elif age >= 35:
            score -= 5
        
        # Family history (10 points)
        if family_history.get('diabetes'):
            score -= 10
        
        # Exercise (10 points)
        if exercise < 100:
            score -= 10
        elif exercise < 150:
            score -= 5
        
        return max(0, min(100, score))
    
    def _calculate_immunity_score(self, sleep, stress, exercise, bmi):
        """Calculate immunity health score"""
        score = 100
        
        # Sleep (35 points)
        if sleep < 6:
            score -= 30
        elif sleep < 7:
            score -= 15
        elif sleep > 9:
            score -= 10
        
        # Stress (30 points)
        if stress >= 8:
            score -= 30
        elif stress >= 6:
            score -= 20
        elif stress >= 4:
            score -= 10
        
        # Exercise (25 points)
        if exercise < 75:
            score -= 25
        elif exercise < 150:
            score -= 15
        
        # Nutrition (BMI as proxy) (10 points)
        if bmi < 18.5 or bmi >= 30:
            score -= 10
        elif bmi >= 25:
            score -= 5
        
        return max(0, min(100, score))
    
    def _calculate_preventive_score(self, age, exercise, sleep, medical_conditions):
        """Calculate preventive health index"""
        score = 100
        
        # Regular exercise (40 points)
        if exercise >= 200:
            score += 0  # Excellent
        elif exercise >= 150:
            score -= 10
        elif exercise >= 100:
            score -= 20
        else:
            score -= 30
        
        # Good sleep habits (30 points)
        if 7 <= sleep <= 9:
            score += 0  # Excellent
        elif 6 <= sleep <= 10:
            score -= 15
        else:
            score -= 25
        
        # Age-appropriate care (20 points)
        if age > 50:
            score -= 10  # Should have regular checkups
        
        # Existing conditions (10 points)
        if len(medical_conditions) > 2:
            score -= 10
        
        return max(0, min(100, score))
    
    def _determine_risk_level(self, overall_score, sub_scores):
        """Determine overall risk level"""
        if overall_score >= 75:
            return 'low'
        elif overall_score >= 50:
            # Check if any critical sub-score is very low
            if sub_scores['cardiovascular'] < 50 or sub_scores['diabetes'] < 50:
                return 'moderate'
            return 'moderate'
        else:
            return 'high'
    
    def _generate_insights(self, overall_score, lifestyle, cardio, diabetes, immunity, data):
        """Generate personalized AI insights"""
        insights = []
        
        # Cardiovascular insights
        if cardio < 70:
            bp_sys = data.get('blood_pressure_systolic', 120)
            if bp_sys >= 130:
                insights.append({
                    'type': 'warning',
                    'category': 'Cardiovascular',
                    'message': 'Your cardiovascular risk is moderate. We recommend 30 minutes of walking daily to improve heart health.',
                    'action': 'Start Exercise Plan'
                })
            else:
                insights.append({
                    'type': 'info',
                    'category': 'Cardiovascular',
                    'message': 'Consider increasing your physical activity to strengthen your heart.',
                    'action': 'View Exercise Tips'
                })
        else:
            insights.append({
                'type': 'success',
                'category': 'Cardiovascular',
                'message': 'Your heart health is excellent! Keep up the good work.',
                'action': 'View Trends'
            })
        
        # Diabetes insights
        if diabetes < 70:
            insights.append({
                'type': 'warning',
                'category': 'Diabetes',
                'message': 'Your blood sugar levels need attention. Consider reducing refined carbs and increasing fiber intake.',
                'action': 'Diet Plan'
            })
        else:
            insights.append({
                'type': 'success',
                'category': 'Diabetes',
                'message': 'Your blood sugar levels are well controlled. Great job!',
                'action': 'View Trends'
            })
        
        # Sleep insights
        sleep = data.get('sleep_hours', 7)
        if sleep < 7:
            insights.append({
                'type': 'info',
                'category': 'Sleep',
                'message': f'You\'re getting {sleep} hours of sleep. Try going to bed 30 minutes earlier for optimal rest.',
                'action': 'Set Sleep Goal'
            })
        
        # Lifestyle insights
        if lifestyle < 70:
            steps = data.get('daily_steps', 5000)
            if steps < 5000:
                insights.append({
                    'type': 'info',
                    'category': 'Activity',
                    'message': f'You\'re averaging {steps:,} steps per day. Aim for 10,000 steps for better health.',
                    'action': 'Activity Tracker'
                })
        
        return insights[:3]  # Return top 3 insights


# Initialize the AI Health Scorer
ai_scorer = AIHealthScorer()

@ai_health_bp.route('/health-score', methods=['POST'])
def calculate_health_score():
    """
    Calculate AI health score for a patient
    
    Request body should contain patient health data
    """
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        # Calculate health score
        result = ai_scorer.calculate_health_score(data)
        
        return jsonify({
            'success': True,
            'data': result,
            'timestamp': datetime.now().isoformat()
        }), 200
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@ai_health_bp.route('/health-score/<int:user_id>', methods=['GET'])
def get_health_score(user_id):
    """
    Get stored health score for a user
    In production, this would fetch from database
    """
    try:
        # Demo data for now
        # In production, fetch from database based on user_id
        demo_data = {
            'age': 35,
            'gender': 'M',
            'bmi': 24.5,
            'blood_pressure_systolic': 120,
            'blood_pressure_diastolic': 80,
            'blood_sugar_fasting': 95,
            'sleep_hours': 7.5,
            'daily_steps': 5234,
            'smoking_status': 'never',
            'alcohol_consumption': 'moderate',
            'exercise_minutes_weekly': 180,
            'stress_level': 5,
            'heart_rate': 72,
            'weight': 70,
            'water_intake': 6,
            'family_history': {
                'diabetes': False,
                'heart_disease': False,
                'hypertension': True
            },
            'medical_conditions': [],
            'previous_score_delta': 3
        }
        
        result = ai_scorer.calculate_health_score(demo_data)
        
        return jsonify({
            'success': True,
            'data': result,
            'timestamp': datetime.now().isoformat()
        }), 200
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@ai_health_bp.route('/health-recommendations', methods=['POST'])
def get_health_recommendations():
    """
    Get personalized health recommendations based on health data
    """
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        # Calculate health score
        health_result = ai_scorer.calculate_health_score(data)
        
        # Generate detailed recommendations
        recommendations = {
            'dietary': _get_dietary_recommendations(data, health_result),
            'exercise': _get_exercise_recommendations(data, health_result),
            'lifestyle': _get_lifestyle_recommendations(data, health_result),
            'preventive': _get_preventive_recommendations(data, health_result)
        }
        
        return jsonify({
            'success': True,
            'data': {
                'health_score': health_result,
                'recommendations': recommendations
            },
            'timestamp': datetime.now().isoformat()
        }), 200
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


def _get_dietary_recommendations(data, health_result):
    """Generate dietary recommendations"""
    recommendations = []
    
    bmi = data.get('bmi', 22)
    blood_sugar = data.get('blood_sugar_fasting', 95)
    
    if bmi >= 25:
        recommendations.append({
            'priority': 'high',
            'title': 'Weight Management',
            'description': 'Reduce caloric intake by 300-500 calories per day',
            'tips': [
                'Focus on whole foods and vegetables',
                'Limit processed foods and sugary drinks',
                'Control portion sizes'
            ]
        })
    
    if blood_sugar >= 100:
        recommendations.append({
            'priority': 'high' if blood_sugar >= 126 else 'medium',
            'title': 'Blood Sugar Control',
            'description': 'Follow a low glycemic index diet',
            'tips': [
                'Choose complex carbohydrates',
                'Increase fiber intake',
                'Limit refined sugars'
            ]
        })
    
    return recommendations


def _get_exercise_recommendations(data, health_result):
    """Generate exercise recommendations"""
    recommendations = []
    
    exercise = data.get('exercise_minutes_weekly', 0)
    daily_steps = data.get('daily_steps', 0)
    
    if exercise < 150:
        recommendations.append({
            'priority': 'high',
            'title': 'Increase Physical Activity',
            'description': 'Aim for 150 minutes of moderate exercise per week',
            'plan': [
                '30 minutes of brisk walking, 5 days a week',
                'Include strength training 2 days a week',
                'Gradually increase intensity over time'
            ]
        })
    
    if daily_steps < 7000:
        recommendations.append({
            'priority': 'medium',
            'title': 'Increase Daily Steps',
            'description': 'Target 10,000 steps per day',
            'plan': [
                'Take short walks after meals',
                'Use stairs instead of elevator',
                'Park farther from destinations'
            ]
        })
    
    return recommendations


def _get_lifestyle_recommendations(data, health_result):
    """Generate lifestyle recommendations"""
    recommendations = []
    
    sleep = data.get('sleep_hours', 7)
    stress = data.get('stress_level', 5)
    smoking = data.get('smoking_status', 'never')
    
    if sleep < 7:
        recommendations.append({
            'priority': 'high',
            'title': 'Improve Sleep Quality',
            'description': 'Aim for 7-9 hours of quality sleep',
            'tips': [
                'Maintain consistent sleep schedule',
                'Create relaxing bedtime routine',
                'Limit screen time before bed',
                'Keep bedroom cool and dark'
            ]
        })
    
    if stress >= 6:
        recommendations.append({
            'priority': 'high',
            'title': 'Stress Management',
            'description': 'Reduce stress through mindfulness and relaxation',
            'techniques': [
                'Practice daily meditation (10-15 minutes)',
                'Try deep breathing exercises',
                'Engage in hobbies you enjoy',
                'Seek professional support if needed'
            ]
        })
    
    if smoking == 'current':
        recommendations.append({
            'priority': 'critical',
            'title': 'Smoking Cessation',
            'description': 'Quitting smoking is the single best thing for your health',
            'resources': [
                'Consult with doctor about cessation programs',
                'Consider nicotine replacement therapy',
                'Join support groups',
                'Use quit smoking apps'
            ]
        })
    
    return recommendations


def _get_preventive_recommendations(data, health_result):
    """Generate preventive care recommendations"""
    recommendations = []
    
    age = data.get('age', 30)
    
    if age >= 40:
        recommendations.append({
            'priority': 'medium',
            'title': 'Regular Health Screenings',
            'description': 'Schedule age-appropriate preventive screenings',
            'screenings': [
                'Annual blood pressure check',
                'Cholesterol screening every 4-6 years',
                'Diabetes screening (if at risk)',
                'Cancer screenings as recommended by age and gender'
            ]
        })
    
    recommendations.append({
        'priority': 'medium',
        'title': 'Preventive Care',
        'description': 'Maintain regular checkups and vaccinations',
        'actions': [
            'Annual physical examination',
            'Dental checkups every 6 months',
            'Eye exams annually or as needed',
            'Stay up to date with vaccinations'
        ]
    })
    
    return recommendations


# Export blueprint
__all__ = ['ai_health_bp']

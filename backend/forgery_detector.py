import os
import json
import numpy as np
from PIL import Image
from dotenv import load_dotenv
import moondream as md

load_dotenv()

# Try to import torch/TensorFlow - gracefully degrade
try:
    import torch
    TORCH_AVAILABLE = True
except (ImportError, OSError):
    TORCH_AVAILABLE = False

try:
    import tensorflow as tf
    TF_AVAILABLE = True
except (ImportError, OSError):
    TF_AVAILABLE = False

from ai_manager import ai_manager

class ForgeryDetector:
    def __init__(self, model_path=None):
        self.device = "cuda" if (TORCH_AVAILABLE and __import__('torch').cuda.is_available()) else "cpu"
        self.model_path = model_path or os.path.join(os.path.dirname(__file__), 'models', 'forgery_model.h5')
        self.local_model = None
        
        if TF_AVAILABLE and os.path.exists(self.model_path):
            try:
                self.local_model = tf.keras.models.load_model(self.model_path)
                print(f"[ForgeryDetector] Local model loaded from {self.model_path}")
            except Exception as e:
                print(f"[ForgeryDetector] Failed to load local model: {e}")

    def detect_tampering(self, image_path):
        """
        Detects tampering using a Hybrid Consensus approach:
        1. Local Trained Model (Pattern recognition) - HIGHER WEIGHT
        2. Gemini Vision (Forensic Intelligence)
        3. ELA (Heuristic Fallback)
        """
        findings = []
        scores = []
        is_tampered = False
        ai_analysis_raw = None
        
        # 1. Local Model Analysis (Fast, Local signal)
        local_score = 0.5
        if self.local_model:
            try:
                local_score = self._run_local_model(image_path)
                scores.append(local_score)
                if local_score > 0.6:
                    findings.append(f"Local ML model detected suspicious surface patterns (score: {local_score:.2f})")
            except Exception as e:
                print(f"[ForgeryDetector] Local analysis failed: {e}")

        # 2. Moondream AI-Driven Forensic Analysis (Deep Intelligence)
        moondream_score = 0.5
        moondream_tampered = False
        if ai_manager.available:
            try:
                ai_analysis = self._run_moondream_forensics(image_path)
                if ai_analysis:
                    moondream_tampered = ai_analysis.get("is_tampered", False)
                    # Use Moondream's confidence
                    moondream_score = ai_analysis.get("confidence", 0.5)
                    
                    # Store as part of findings
                    findings.extend(ai_analysis.get("findings", []))
                    ai_analysis_raw = ai_analysis
            except Exception as e:
                print(f"[ForgeryDetector] Moondream analysis failed: {e}")

        # 3. Heuristic ELA Analysis (Safety Signal)
        ela_conf, ela_tampered = self._ela_analysis(image_path)
        ela_score = ela_conf if ela_tampered else (1 - ela_conf) * 0.2

        # 4. Hybrid Consensus Conclusion Logic (WEIGHTED)
        # Priority: Local Model (45%) > Moondream (35%) > ELA (20%)
        final_scores = []
        if local_score is not None:
             final_scores.append(local_score * 0.45)
        
        if ai_manager.available and ai_analysis_raw:
             # Normalize for forgery detection
             m_score = moondream_score if moondream_tampered else (1 - moondream_score)
             final_scores.append(m_score * 0.35)
        
        final_scores.append(ela_score * 0.20)
        
        # Calculate combined weighted awareness
        weighted_avg = sum(final_scores) / (0.45 + (0.35 if (ai_manager.available and ai_analysis_raw) else 0) + 0.20)
        
        is_tampered = weighted_avg > 0.45 # Slightly lower threshold to favor local model findings
        confidence = weighted_avg if is_tampered else (1 - weighted_avg)

        # Ensure we don't return low confidence if Moondream explicitly found something
        if ai_manager.available and ai_analysis_raw and ai_analysis_raw.get("is_tampered"):
            is_tampered = True
            confidence = max(confidence, ai_analysis_raw.get("confidence", 0.5))

        heatmap_data = self._generate_ela_heatmap(image_path)

        return {
            "is_tampered": bool(is_tampered),
            "confidence": float(confidence),
            "heatmap": heatmap_data,
            "findings": findings,
            "ai_metadata": ai_analysis_raw,
            "local_ml_score": float(local_score) if self.local_model else None
        }

    def _run_local_model(self, image_path):
        """Runs the locally trained MobileNetV2 model."""
        img = Image.open(image_path).convert('RGB').resize((224, 224))
        img_array = np.array(img) / 255.0
        img_array = np.expand_dims(img_array, axis=0)
        prediction = self.local_model.predict(img_array, verbose=0)
        return float(prediction[0][0])

    def _run_moondream_forensics(self, image_path):
        """Uses Moondream to detect forensic anomalies in the document image."""
        img = Image.open(image_path)
        
        prompt = """
        Perform a deep forensic analysis of this document image to detect digital manipulations or physical tampering.
        
        Look for these specific indicators:
        1. SPLICING/CLONING: Look for sudden changes in texture, noise mismatch, or repeated pixel patterns around text fields.
        2. TEXT INSERTION: Check if any text looks 'too perfect', has a different font weight, or doesn't align with the base document's grain.
        3. DRAWN/TRACED CHARACTERS: Specifically look for hand-drawn or traced digits/letters that show inconsistent stroke width, jittery lines, or ink density mismatches compared to surrounding printed text.
        4. FONT MISMATCH: Detect if specific characters in a field (like a name or ID number) use a different font style than the surrounding text.
        5. MANUAL OCCLUSION: Look for digital scribbles, black boxes, or blobs used to hide original information.
        6. SPECTRAL ANOMALIES: Identify localized color shifts or 'halos' around edited regions.
        
        CRITICAL CONTEXT:
        - Official IDs often have multiple languages/fonts; only flag if a SINGLE field has mismatched fonts or drawn characters.
        - Holograms and colored logos are NORMAL; do not flag them.
        
        Format your answer EXACTLY as JSON:
        {
          "is_tampered": boolean,
          "confidence": float (0.0 to 1.0),
          "findings": ["Specific observation 1", "Specific observation 2"],
          "tampered_regions": ["name_field", "id_field", "photo"] (if applicable)
        }
        """
        
        try:
            txt = ai_manager.safe_query(img, prompt)
            if not txt: return None
            
            txt = ai_manager.extract_json(txt)
            return json.loads(txt)
        except Exception as e:
            print(f"[ForgeryDetector] Parsing Moondream result failed: {e}")
            return None

    def _ela_analysis(self, image_path):
        """
        Error Level Analysis: re-saves image at known quality and measures difference.
        Regions with high ELA values indicate possible manipulation.
        """
        import io
        original = Image.open(image_path).convert('RGB')

        # Re-save at known quality
        buffer = io.BytesIO()
        original.save(buffer, format='JPEG', quality=90)
        buffer.seek(0)
        resaved = Image.open(buffer).convert('RGB')

        orig_arr = np.array(original, dtype=np.float32)
        resaved_arr = np.array(resaved, dtype=np.float32)

        ela = np.abs(orig_arr - resaved_arr)
        ela_mean = ela.mean()
        ela_max = ela.max()

        # Normalize score: high ELA mean = more likely tampered
        # Typical authentic docs: ela_mean < 5.0; tampered: > 8.0
        confidence = float(np.clip(ela_mean / 15.0, 0.0, 1.0))
        is_tampered = bool(ela_mean > 6.0)

        return confidence, is_tampered

    def _generate_ela_heatmap(self, image_path):
        """Generate a 16x16 ELA heatmap from the image."""
        import io
        original = Image.open(image_path).convert('RGB').resize((128, 128))

        buffer = io.BytesIO()
        original.save(buffer, format='JPEG', quality=90)
        buffer.seek(0)
        resaved = Image.open(buffer).convert('RGB').resize((128, 128))

        orig_arr = np.array(original, dtype=np.float32)
        resaved_arr = np.array(resaved, dtype=np.float32)

        ela = np.abs(orig_arr - resaved_arr).mean(axis=2)  # (128, 128)

        # Downsample to 16x16
        ela_small = ela.reshape(16, 8, 16, 8).mean(axis=(1, 3))
        # Normalize to [0, 1]
        if ela_small.max() > 0:
            ela_small = ela_small / ela_small.max()

        return ela_small.tolist()

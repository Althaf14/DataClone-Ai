import numpy as np

class RiskScorer:
    def __init__(self):
        pass

    def calculate_risk(self, module_results):
        """
        Aggregates results from all modules into a unified probability score.
        Prioritizes high-precision AI signals over heuristic fallbacks.
        """
        weights = {
            "forgery": 0.60,  # Dominant weight (was 0.40)
            "biometrics": 0.10,
            "ocr": 0.15,
            "linkage": 0.15
        }

        scores = []
        explanations = []

        # 1. Forgery Analysis (Forensics)
        f_res = module_results.get("forgery", {})
        ai_metadata = f_res.get("ai_metadata")
        
        if ai_metadata:
            # High-precision AI score
            f_risk = 1.0 if ai_metadata.get("is_tampered") else 0.0
            # Scale by AI confidence
            conf = ai_metadata.get("confidence", 0.5)
            
            # [Refinement] Reduce impact if findings only suggest low scan quality
            findings_text = " ".join(f_res.get("findings", [])).lower()
            quality_keywords = ["grain", "noise", "low resolution", "low quality", "compression", "blur"]
            malicious_keywords = ["cloning", "splicing", "alteration", "modified", "manipulated", "photoshop", "altered", "tampering", "overlay", "fake", "forged", "edit", "scribble", "doodle", "marker", "obscure", "drawn", "handwritten"]
            
            if f_risk > 0 and any(k in findings_text for k in quality_keywords):
                if not any(k in findings_text for k in malicious_keywords):
                    conf *= 0.5  # Significant dampen if results are ambiguous
            
            f_score = f_risk * conf
        else:
            # Fallback to ELA heuristic
            f_score = 1.0 if f_res.get("is_tampered") else 0.0

        scores.append(f_score * weights["forgery"])
        if f_score > 0.4:
            explanations.extend(f_res.get("findings", ["Suspected digital manipulation detected."]))

        # 2. OCR Analysis (Data Consistency & Extraction)
        o_res = module_results.get("ocr", {})     # Consistency check results
        o_data = module_results.get("ocr_data", {}) # Raw text data
        
        ocr_risk = 0.0
        # AI-based OCR metadata
        ocr_ai = o_data.get("ai_metadata", {})
        
        if ocr_ai:
            if not ocr_ai.get("is_likely_authentic", True):
                ocr_risk += 0.6
                explanations.append("AI detected logical inconsistencies in document text fields.")
        
        # Heuristic consistency checks
        if not o_res.get("is_consistent", True):
             ocr_risk += 0.4
             explanations.extend(o_res.get("findings", []))
        
        # Check raw text content
        char_count = o_data.get("char_count", 0)
        fields = o_data.get("fields", {})
        
        if char_count < 15:
            explanations.append("CRITICAL: Document contains no readable text or is illegible.")
            return {
                "total_risk": 1.0,
                "f_score": f_score,
                "authenticity_score": 0.0,
                "risk_level": "critical",
                "explanations": explanations,
                "duplicate_count": 0,
            }
        elif char_count < 50:
            ocr_risk += 0.5
            explanations.append("Low text content detected - validation reliability is limited.")
            
        # Check for essential fields based on document type
        missing_critical = []
        doc_type = o_data.get("ai_metadata", {}).get("document_type", "unknown").lower()
        
        if "passport" in doc_type or "id" in doc_type:
            if not fields.get("id_number"): missing_critical.append("ID Number")
            if not (fields.get("name") or fields.get("detected_names")): missing_critical.append("Name")
        elif "receipt" in doc_type or "invoice" in doc_type:
            if not fields.get("total_amount"): missing_critical.append("Total Amount")
            if not fields.get("id_number"): missing_critical.append("Invoice/Receipt No.")
        elif "certificate" in doc_type:
            if not (fields.get("name") or fields.get("detected_names")): missing_critical.append("Awardee Name")
        
        if missing_critical and char_count >= 20:
             ocr_risk += 0.3
             explanations.append(f"Essential fields missing for {doc_type}: {', '.join(missing_critical)}")

        scores.append(min(1.0, ocr_risk) * weights["ocr"])

        # 3. Biometrics
        b_res = module_results.get("biometrics", {})
        b_score = 1.0 if not b_res.get("is_match", True) else 0.0
        scores.append(b_score * weights["biometrics"])
        if b_score > 0.5:
            explanations.append("Facial biometrics do not match reference data / live capture.")

        # 4. Linkage / Duplicates
        l_res = module_results.get("linkage", {})
        duplicates = l_res.get("duplicates", [])
        dup_count = len(duplicates)
        
        if dup_count > 0:
            # Escalated duplicate scoring: 1 = high, 2+ = critical risk impact
            l_score = 0.6 if dup_count == 1 else 1.0
            scores.append(l_score * weights["linkage"])
            if dup_count == 1:
                explanations.append("1 direct duplicate document found in historical database.")
            else:
                explanations.append(f"Cloned identity risk: {dup_count} duplicate submissions detected.")
            for dup in duplicates[:2]:
                reason = dup.get("reason", "")
                if reason: explanations.append(f"↳ {reason}")
        else:
            scores.append(0.0)

        total_risk = sum(scores)

        # 5. Escalation Rule: Direct High/Critical Risk for confirmed tampering
        if f_score > 0.8:
            total_risk = max(total_risk, 0.75) # Force Critical
        elif f_score > 0.6:
            total_risk = max(total_risk, 0.50) # Force High

        risk_level = "low"
        if total_risk > 0.70:  risk_level = "critical"
        elif total_risk >= 0.40: risk_level = "high"
        elif total_risk >= 0.15: risk_level = "medium"

        # If low risk, provide a positive summary if no other explanations exist
        if risk_level == "low":
            if not explanations:
                explanations = ["There is nothing wrong with this document. All forensic checks passed successfully and the document appears authentic."]
            else:
                # If there were minor warnings but risk remains low, prioritize the positive summary
                explanations.insert(0, "All critical forensic checks indicate this document is authentic and okay.")

        return {
            "total_risk": round(total_risk, 4),
            "f_score": round(f_score, 4),
            "authenticity_score": round(1.0 - total_risk, 4),
            "risk_level": risk_level,
            "explanations": explanations if explanations else ["Document appears standard and consistent. No anomalies detected."],
            "duplicate_count": dup_count,
        }

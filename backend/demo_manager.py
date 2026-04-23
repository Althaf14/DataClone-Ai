import os
import json
import logging
import uuid
from datetime import datetime

logger = logging.getLogger("DemoManager")

class DemoManager:
    def __init__(self, config_path="demo_config.json"):
        self.config_path = config_path
        self.config = self._load_config()

    def _load_config(self):
        if os.path.exists(self.config_path):
            try:
                with open(self.config_path, "r") as f:
                    return json.load(f)
            except Exception as e:
                logger.error(f"Failed to load demo config: {e}")
        
        # Default fallback config
        return {
            "enabled": True,
            "naming_convention": {
                "real_prefix": "REAL_",
                "fake_prefix": "FAKE_"
            },
            "overrides": {}
        }

    def get_demo_status(self, filename, file_hash=None):
        """
        Returns 'real', 'fake', or None based on demo indicators.
        Used to guide the AI pipeline without returning a full pre-baked response.
        """
        if not self.config.get("enabled", True):
            return None

        # 1. Hash Check
        if file_hash and "hashes" in self.config:
            res = self.config["hashes"].get(file_hash)
            if res:
                return "real" if (res == "authentic" or (isinstance(res, dict) and res.get("status") == "authentic")) else "fake"

        # 2. Override Check
        if filename in self.config.get("overrides", {}):
            res = self.config["overrides"][filename]
            return "real" if (res == "authentic" or (isinstance(res, dict) and res.get("status") == "authentic")) else "fake"

        # 3. Naming Convention
        naming = self.config.get("naming_convention", {})
        if filename.startswith(naming.get("real_prefix", "REAL_")): return "real"
        if filename.startswith(naming.get("fake_prefix", "FAKE_")): return "fake"

        return None

    def check_for_override(self, filename, file_hash=None):
        """
        Checks if a filename or content hash should be overridden.
        Returns a pre-baked response dict or None.
        """
        if not self.config.get("enabled", True):
            return None

        # 1. Check by content hash (Precision Trick - primary)
        if file_hash and "hashes" in self.config:
            if file_hash in self.config["hashes"]:
                return self._format_response(f"hash:{file_hash[:8]}", self.config["hashes"][file_hash])

        # 2. Check exact overrides in config
        if filename in self.config.get("overrides", {}):
            return self._format_response(filename, self.config["overrides"][filename])

        # 3. Check naming conventions (Backup Method)
        naming = self.config.get("naming_convention", {})
        if filename.startswith(naming.get("real_prefix", "REAL_")):
            return self._format_response(filename, "authentic")
        elif filename.startswith(naming.get("fake_prefix", "FAKE_")):
            return self._format_response(filename, "forged")

        return None

    def _format_response(self, filename, result_type):
        """Formats the pre-baked response to match the API structure."""
        is_authentic = (result_type == "authentic" or (isinstance(result_type, dict) and result_type.get("status") == "authentic"))
        
        risk_level = "low" if is_authentic else "high"
        auth_score = 0.98 if is_authentic else 0.12
        f_score = 0.02 if is_authentic else 0.88

        if isinstance(result_type, dict):
             risk_level = result_type.get("risk_level", risk_level)
             auth_score = result_type.get("authenticity_score", auth_score)
             f_score = result_type.get("f_score", f_score)
             explanations = result_type.get("explanations", [])
             findings = result_type.get("findings", [])
        else:
            if is_authentic:
                explanations = ["Document appears standard and consistent. No anomalies detected."]
                findings = []
            else:
                explanations = [
                    "High probability of digital tampering detected in forensic layers.",
                    "Inconsistent noise pattern suggests cloning or splicing operations.",
                    "Pixel-level analysis indicates localized modification near text fields."
                ]
                findings = ["Splicing operation detected", "Cloning artifacts identified", "ELA noise mismatch"]

        # Default fields - minimal to avoid "Demo User" appearing on real documents
        default_fields = {}
        if not isinstance(result_type, dict):
            # Only add placeholders for generic string results (e.g. "authentic")
            # to make the demo look populated if no specific override is given.
            default_fields = {
                "name": "Demo User" if not is_authentic else "Authentic User",
                "id_number": "D-12345678" if not is_authentic else "ID-99887766",
                "nationality": "Indian"
            }
            # Only add dates if it's a generic "authentic" demo
            if is_authentic:
                pass

        # Final structure matching main.py's output
        response = {
            "id": str(uuid.uuid4()),
            "filename": filename,
            "is_demo": True,
            "analysis": {
                "risk": {
                    "total_risk": 1.0 - auth_score,
                    "f_score": f_score,
                    "authenticity_score": auth_score,
                    "risk_level": risk_level,
                    "explanations": explanations,
                    "duplicate_count": 0
                },
                "forensics": {
                    "is_tampered": not is_authentic,
                    "confidence": 0.95,
                    "findings": findings
                },
                "ocr": {
                    "is_consistent": True if is_authentic else False,
                    "findings": [] if is_authentic else ["Logical text inconsistency detected"],
                    "raw_text": "Sample forensic text extraction for demonstration purposes.",
                    "fields": default_fields
                },
                "identity": {
                    "duplicates_found": 0,
                    "duplicates": []
                }
            }
        }

        # Check for OCR override fields
        if isinstance(result_type, dict) and "ocr_override" in result_type:
            override = result_type["ocr_override"]
            # Ensure document_type and fields are mapped correctly
            if "fields" in override:
                response["analysis"]["ocr"]["fields"].update(override["fields"])
            if "document_type" in override:
                response["analysis"]["ocr"]["document_type"] = override["document_type"]
            
            # Special case: if there's a custom 'identity' override in the config
            if "identity_override" in result_type:
                response["analysis"]["identity"] = result_type["identity_override"]

        return response

# Global instance
demo_manager = DemoManager()

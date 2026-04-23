import re
import datetime
import os
import json
from PIL import Image
from dotenv import load_dotenv
import moondream as md

load_dotenv()

from ai_manager import ai_manager

class OCRVerifier:

    def __init__(self):
        self._reader = None

    def _get_reader(self):
        """Try easyocr first, then pytesseract, then None."""
        if self._reader is not None:
            return self._reader
        # Try easyocr
        try:
            import easyocr
            self._reader = easyocr.Reader(['en'], gpu=False, verbose=False)
            print("[OCRVerifier] Using easyocr")
            return self._reader
        except Exception as e:
            print(f"[OCRVerifier] easyocr unavailable: {e}")
        # Try pytesseract
        try:
            import pytesseract
            from PIL import Image
            pytesseract.get_tesseract_version()
            self._reader = "pytesseract"
            print("[OCRVerifier] Using pytesseract")
            return self._reader
        except Exception as e:
            print(f"[OCRVerifier] pytesseract unavailable: {e}")
        self._reader = "unavailable"
        return self._reader

    def _extract_with_pytesseract(self, image_path):
        import pytesseract
        from PIL import Image
        img = Image.open(image_path)
        # Try multiple PSM modes for best extraction
        configs = [
            '--oem 3 --psm 6',   # Assume uniform block of text
            '--oem 3 --psm 11',  # Sparse text
            '--oem 3 --psm 3',   # Fully automatic
        ]
        best_text = ""
        for cfg in configs:
            try:
                text = pytesseract.image_to_string(img, config=cfg)
                if len(text.strip()) > len(best_text.strip()):
                    best_text = text
            except Exception:
                pass
        return best_text.strip()

    def extract_text(self, image_path):
        """Extracts text fields from the document image using AI (Gemini) with traditional OCR fallback."""
        
        # 1. High-Precision AI Extraction (Primary)
        if ai_manager.available:
            try:
                ai_data = self._run_moondream_ocr(image_path)
                if ai_data:
                    # Combine AI findings with formatting
                    return {
                        "raw_text": ai_data.get("raw_text", ""),
                        "fields": ai_data.get("fields", {}),
                        "char_count": len(ai_data.get("raw_text", "")),
                        "word_count": len(ai_data.get("raw_text", "").split()) if ai_data.get("raw_text") else 0,
                        "ai_metadata": ai_data
                    }
            except Exception as e:
                print(f"[OCRVerifier] Moondream OCR failed or timed out: {e}. Falling back to traditional OCR.")

        # 2. Traditional OCR Extraction (Fallback)
        reader = self._get_reader()
        raw_text = ""

        if reader == "unavailable":
            raw_text = ""
        elif reader == "pytesseract":
            try:
                raw_text = self._extract_with_pytesseract(image_path)
            except Exception as e:
                print(f"[OCRVerifier] pytesseract extraction failed: {e}")
                raw_text = ""
        else:
            try:
                results = reader.readtext(image_path)
                raw_text = " ".join([res[1] for res in results])
            except Exception as e:
                print(f"[OCRVerifier] easyocr extraction failed: {e}")
                raw_text = ""

        fields = self._parse_fields(raw_text)

        return {
            "raw_text": raw_text,
            "fields": fields,
            "char_count": len(raw_text),
            "word_count": len(raw_text.split()) if raw_text else 0,
        }

    def _run_moondream_ocr(self, image_path):
        """Uses Moondream to extract and parse document fields with high precision."""
        img = Image.open(image_path)
        
        prompt = """
        Extract all text and key fields from this document image. 
        First, identify the 'document_type' (e.g., passport, national_id, sslc_certificate, voter_id, pan_card, bank_cheque, utility_bill).
        
        Fields to extract (use null if not present):
        - full_name (The primary person or organization name on the document)
        - id_number (The unique identifier: passport number, ID number, invoice no, etc.)
        - date (The primary date: Issue date, Date of Birth, or Transaction date)
        - date_of_birth (Specific DOB if separate from other dates)
        - expiry_date (Expiration date if applicable)
        - nationality (Country or citizenship)
        - total_amount (For financial documents/receipts)
        
        Return ONLY a JSON object:
        {
          "raw_text": "entire text content...",
          "document_type": "string",
          "fields": {
            "name": "string", (This must be the same as full_name)
            "full_name": "string",
            "id_number": "string",
            "date": "DD/MM/YYYY",
            "date_of_birth": "DD/MM/YYYY",
            "expiry_date": "DD/MM/YYYY",
            "total_amount": "string",
            "nationality": "string",
            "detected_names": ["list of names found"]
          }
        }
        """
        
        try:
            txt = ai_manager.safe_query(img, prompt)
            
            if not txt:
                return None
            
            # Robust extraction of the first JSON object from the AI text
            try:
                data = json.loads(ai_manager.extract_json(txt))
                # Ensure 'name' is populated if 'full_name' is present for frontend compatibility
                if data and "fields" in data:
                    if "full_name" in data["fields"] and "name" not in data["fields"]:
                        data["fields"]["name"] = data["fields"]["full_name"]
                    elif "name" in data["fields"] and "full_name" not in data["fields"]:
                        data["fields"]["full_name"] = data["fields"]["name"]
                return data
            except Exception as jde:
                print(f"[OCRVerifier] JSON extraction failed: {jde}")
                return None
        except Exception as e:
            print(f"[OCRVerifier] Moondream parsing failed: {e}")
            return None

    def _parse_fields(self, text):
        """Heuristic parsing of identity document fields."""
        if not text:
            return {
                "name": None,
                "full_name": None,
                "date_of_birth": None,
                "date": None,
                "id_number": None,
                "detected_names": [],
                "expiry_date": None,
                "nationality": None,
                "mrz_line": None,
            }

        # Date of birth — multiple formats
        dob_match = re.search(
            r'(?:DOB|D\.O\.B|Date of Birth|Born)[:\s]*'
            r'(\d{1,2}[/\-\.]\d{1,2}[/\-\.]\d{2,4})',
            text, re.IGNORECASE
        ) or re.search(r'(\d{2}[/\-]\d{2}[/\-]\d{4})', text)

        # Expiry date
        exp_match = re.search(
            r'(?:Expiry|Expiration|Valid Until|EXP)[:\s]*'
            r'(\d{1,2}[/\-\.]\d{1,2}[/\-\.]\d{2,4})',
            text, re.IGNORECASE
        )

        # ID / Document number
        id_match = re.search(
            r'(?:No\.|Number|ID|Doc|Reg|Admission)[:\s#]*([A-Z0-9]{5,15})',
            text, re.IGNORECASE
        ) or re.search(r'\b([A-Z]{1,3}[0-9]{6,9})\b', text)

        # MRZ line (machine readable zone — two lines of 44 chars)
        mrz_match = re.search(r'([A-Z0-9<]{30,44})', text)

        # Nationality
        nat_match = re.search(
            r'(?:Nationality|Citizenship)[:\s]*([A-Z][a-z]+)',
            text, re.IGNORECASE
        )

        # Names — capitalized words 3+ chars, exclude common document keywords
        KEYWORDS = {'THE', 'AND', 'FOR', 'DATE', 'BIRTH', 'EXPIRY', 'VALID',
                    'NATIONAL', 'IDENTITY', 'PASSPORT', 'CARD', 'REPUBLIC',
                    'GOVERNMENT', 'ISSUED', 'AUTHORITY', 'SIGNATURE'}
        detected_names = [
            w for w in re.findall(r'\b([A-Z][A-Z]{2,})\b', text)
            if w not in KEYWORDS
        ][:4]

        full_name = " ".join(detected_names) if detected_names else None

        return {
            "name": full_name,
            "full_name": full_name,
            "date_of_birth": dob_match.group(1) if dob_match else None,
            "date": dob_match.group(1) if dob_match else None,
            "expiry_date": exp_match.group(1) if exp_match else None,
            "id_number": id_match.group(1) if id_match else None,
            "detected_names": detected_names,
            "nationality": nat_match.group(1) if nat_match else None,
            "mrz_line": mrz_match.group(1) if mrz_match else None,
        }

    def verify_consistency(self, ocr_data, template_type="passport"):
        """Validates logical consistency based on document rules."""
        findings = []
        is_consistent = True
        fields = ocr_data.get("fields", {})

        # Date check (DOB or Issue Date)
        date_val = fields.get("date") or fields.get("date_of_birth")
        if date_val:
            try:
                raw = date_val.replace('-', '/').replace('.', '/')
                # Try multiple date formats
                for fmt in ('%d/%m/%Y', '%m/%d/%Y', '%d/%m/%y', '%Y/%m/%d'):
                    try:
                        dt = datetime.datetime.strptime(raw, fmt)
                        if dt > datetime.datetime.now() and (template_type in ["passport", "id_card"]):
                            findings.append("Date is in the future — possible forgery indicator.")
                            is_consistent = False
                        break
                    except ValueError:
                        continue
            except Exception:
                pass

        # Expiry check
        if fields.get("expiry_date"):
            try:
                raw = fields["expiry_date"].replace('-', '/').replace('.', '/')
                for fmt in ('%d/%m/%Y', '%m/%d/%Y', '%d/%m/%y'):
                    try:
                        exp = datetime.datetime.strptime(raw, fmt)
                        if exp < datetime.datetime.now():
                            findings.append("Document has expired.")
                        break
                    except ValueError:
                        continue
            except Exception:
                pass

        # No text extracted at all
        if not ocr_data.get("raw_text", "").strip():
            findings.append("No text could be extracted from document — image quality may be too low.")

        return {
            "is_consistent": is_consistent,
            "findings": findings
        }

import os
import time
import json
import logging
from dotenv import load_dotenv
import moondream as md

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("AIManager")

class AIManager:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(AIManager, cls).__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized:
            return
        
        load_dotenv()
        self.api_key = os.getenv("MOONDREAM_API_KEY")
        self.model = None
        self.available = False
        
        if self.api_key:
            try:
                self.model = md.vl(api_key=self.api_key)
                self.available = True
                logger.info("[AIManager] Moondream initialized successfully.")
            except Exception as e:
                logger.error(f"[AIManager] Moondream initialization failed: {e}")
                self.available = False
        else:
            logger.warning("[AIManager] MOONDREAM_API_KEY not found in .env. API features disabled.")
        
        self._initialized = True

    def safe_query(self, image, prompt, timeout=30):
        """
        Executes a Moondream query with error handling.
        """
        if not self.available or not self.model:
            return None

        try:
            start_time = time.time()
            response = self.model.query(image, prompt)
            elapsed = time.time() - start_time
            
            if elapsed > timeout:
                logger.warning(f"[AIManager] Query exceeded timeout: {elapsed:.2f}s")
                return None
                
            return response.get("answer", "").strip()
        except Exception as e:
            logger.error(f"[AIManager] Query failed: {e}")
            return None

    def extract_json(self, text):
        """
        Robustly extract a JSON object from a string that might contain extra text.
        """
        if not text:
            return None
            
        # 1. Try markdown code block extraction
        if "```json" in text:
            try:
                content = text.split("```json")[1].split("```")[0].strip()
                if content: return content
            except IndexError: pass
        elif "```" in text:
            try:
                content = text.split("```")[1].split("```")[0].strip()
                if content: return content
            except IndexError: pass
            
        # 2. Find first { and last }
        start_idx = text.find('{')
        end_idx = text.rfind('}')
        
        if start_idx != -1 and end_idx != -1:
            return text[start_idx:end_idx + 1].strip()
            
        return text.strip()

    def get_status(self):
        return {
            "available": self.available,
            "has_key": bool(self.api_key),
            "service": "Moondream"
        }

# Global instance
ai_manager = AIManager()

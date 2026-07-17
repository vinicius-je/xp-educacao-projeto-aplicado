import numpy as np
import pytesseract

TESSERACT_CMD = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
OCR_LANG = 'por'
OCR_OEM = 1                    
OCR_PSM = 6                    
OCR_PRESERVE_SPACES = True     

_extra = ' -c preserve_interword_spaces=1' if OCR_PRESERVE_SPACES else ''
OCR_CONFIG = f'--oem {OCR_OEM} --psm {OCR_PSM}{_extra}'

pytesseract.pytesseract.tesseract_cmd = TESSERACT_CMD


def process_ocr_to_string(image: np.ndarray) -> str:
    text = pytesseract.image_to_string(image, lang=OCR_LANG, config=OCR_CONFIG)
    return text

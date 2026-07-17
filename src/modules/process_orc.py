import numpy as np
import pytesseract

TESSERACT_CMD = r'C:\\Program Files\\Tesseract-OCR\\tesseract.exe'
OCR_LANG = 'por'
OCR_OEM = 2
OCR_PSM = 4
OCR_CONFIG = f'--oem {OCR_OEM} --psm {OCR_PSM}'

pytesseract.pytesseract.tesseract_cmd = TESSERACT_CMD


def process_ocr_to_string(image: np.ndarray) -> str:
    text = pytesseract.image_to_string(image, lang=OCR_LANG, config=OCR_CONFIG)
    return text

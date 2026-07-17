import cv2
import numpy as np

GAUSSIAN_KERNEL = (5, 5)
RESIZE_FACTOR = 2
INTERPOLATION = cv2.INTER_CUBIC
ADAPTIVE_BLOCK_SIZE = 31
ADAPTIVE_C = 10         


def process_image(path: str) -> np.ndarray:
    image = cv2.imread(path)
    if image is None:
        raise FileNotFoundError(f'Não foi possível ler a imagem: {path}')

    gray_image = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

    blur = cv2.GaussianBlur(gray_image, GAUSSIAN_KERNEL, 0)
    _, thresh = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    if contours:
        largest = max(contours, key=cv2.contourArea)
        x, y, w, h = cv2.boundingRect(largest)
        gray_image = gray_image[y:y + h, x:x + w]

    resized_image = cv2.resize(
        gray_image, None,
        fx=RESIZE_FACTOR, fy=RESIZE_FACTOR,
        interpolation=INTERPOLATION,
    )

    binary_image = cv2.adaptiveThreshold(
        resized_image, 255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY,
        ADAPTIVE_BLOCK_SIZE, ADAPTIVE_C,
    )

    return binary_image


def save_image(image: np.ndarray, path: str) -> None:
    ok = cv2.imwrite(path, image)
    if not ok:
        raise IOError(f'Não foi possível salvar a imagem: {path}')

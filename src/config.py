import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / '.env')

POSTGRES_DB = os.getenv('POSTGRES_DB', 'nota_fiscal')
POSTGRES_USER = os.getenv('POSTGRES_USER', 'app')
POSTGRES_PASSWORD = os.getenv('POSTGRES_PASSWORD')
POSTGRES_HOST = os.getenv('POSTGRES_HOST', '127.0.0.1')
POSTGRES_PORT = int(os.getenv('POSTGRES_PORT', '5432'))

OLLAMA_HOST = os.getenv('OLLAMA_HOST', 'http://127.0.0.1:11434')
LLM_MODEL = os.getenv('LLM_MODEL', 'qwen2.5:3b')
LLM_NUM_CTX = int(os.getenv('LLM_NUM_CTX', '8192'))
LLM_TIMEOUT = float(os.getenv('LLM_TIMEOUT', '180'))

MAX_UPLOAD_BYTES = int(float(os.getenv('MAX_UPLOAD_MB', '10')) * 1024 * 1024)
MAX_IMAGE_PIXELS = int(os.getenv('MAX_IMAGE_PIXELS', '40000000'))

# Caminho relativo é resolvido a partir da raiz do projeto
STORAGE_DIR = BASE_DIR / os.getenv('STORAGE_DIR', 'storage/notas')

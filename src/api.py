from fastapi import FastAPI, File, HTTPException, UploadFile

from schemas import NotaResponse
from services.pipeline_service import LLMOutputError, process_nota

ALLOWED_TYPES = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
}

app = FastAPI(title='API Notas Fiscais')


@app.post('/notas', response_model=NotaResponse)
async def extrair_nota(file: UploadFile = File(...)) -> dict:
    suffix = ALLOWED_TYPES.get(file.content_type)
    if suffix is None:
        raise HTTPException(
            status_code=415,
            detail=f'Tipo não suportado: {file.content_type}. Envie JPEG ou PNG.',
        )

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=422, detail='Arquivo vazio.')

    try:
        return process_nota(image_bytes, suffix)
    except FileNotFoundError:
        raise HTTPException(status_code=422, detail='Imagem inválida ou corrompida.')
    except LLMOutputError as e:
        raise HTTPException(
            status_code=422,
            detail={'erro': 'LLM não retornou JSON válido', 'raw': e.raw},
        )

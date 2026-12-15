from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

import config
from api_dashboard import router as dashboard_router
from db.connection import get_db
from repositories.nota_fiscal_repository import SqlAlchemyNotaFiscalRepository
from repositories.produto_repository import SqlAlchemyProdutoRepository
from schemas import (
    ItemNotaConfirmado,
    NotaConfirmadaResponse,
    NotaConfirmarRequest,
    NotaResponse,
)
from services.dashboard_service import PeriodoInvalidoError, ProdutoNaoEncontradoError
from services.nota_confirmacao_service import (
    ItemInvalidoError,
    NotaConfirmacaoService,
    NotaSemItensError,
)
from services.pipeline_service import (
    ImagemInvalidaError,
    LLMIndisponivelError,
    LLMOutputError,
    TextoNaoReconhecidoError,
    process_nota,
)
from storage.image_storage import ImageStoragePort, LocalImageStorage

ALLOWED_TYPES = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
}

app = FastAPI(title='API Notas Fiscais')
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_methods=['GET', 'POST'],
    allow_headers=['Content-Type'],
)
app.include_router(dashboard_router)


@app.exception_handler(PeriodoInvalidoError)
def periodo_invalido(request: Request, erro: PeriodoInvalidoError) -> JSONResponse:
    return JSONResponse(status_code=422, content={'detail': str(erro)})


@app.exception_handler(ProdutoNaoEncontradoError)
def produto_nao_encontrado(request: Request, erro: ProdutoNaoEncontradoError) -> JSONResponse:
    return JSONResponse(status_code=404, content={'detail': str(erro)})


def get_nota_confirmacao_service(db: Session = Depends(get_db)) -> NotaConfirmacaoService:
    produto_repo = SqlAlchemyProdutoRepository(db)
    nota_repo = SqlAlchemyNotaFiscalRepository(db)
    return NotaConfirmacaoService(produto_repo, nota_repo)


def get_image_storage() -> ImageStoragePort:
    return LocalImageStorage(config.STORAGE_DIR)


@app.post('/notas', response_model=NotaResponse)
async def extrair_nota(
    file: UploadFile = File(...),
    storage: ImageStoragePort = Depends(get_image_storage),
) -> NotaResponse:
    suffix = ALLOWED_TYPES.get(file.content_type)
    if suffix is None:
        raise HTTPException(
            status_code=415,
            detail=f'Tipo não suportado: {file.content_type}. Envie JPEG ou PNG.',
        )

    # Lê no máximo limite + 1 byte: basta para saber se passou do limite
    image_bytes = await file.read(config.MAX_UPLOAD_BYTES + 1)
    if not image_bytes:
        raise HTTPException(status_code=422, detail='Arquivo vazio.')
    if len(image_bytes) > config.MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f'Arquivo maior que {config.MAX_UPLOAD_BYTES // (1024 * 1024)} MB.',
        )

    # OCR + LLM são bloqueantes: rodam fora do event loop
    try:
        nota = await run_in_threadpool(process_nota, image_bytes)
    except (ImagemInvalidaError, TextoNaoReconhecidoError) as e:
        raise HTTPException(status_code=422, detail=str(e))
    except LLMOutputError as e:
        raise HTTPException(
            status_code=502,
            detail={'erro': 'LLM não retornou JSON válido', 'raw': e.raw},
        )
    except LLMIndisponivelError as e:
        raise HTTPException(status_code=503, detail=str(e))

    imagem_id = await run_in_threadpool(storage.salvar, image_bytes, suffix)
    return NotaResponse(**nota.model_dump(), imagem_id=imagem_id)


@app.post('/notas/confirmar', response_model=NotaConfirmadaResponse, status_code=201)
def confirmar_nota(
    payload: NotaConfirmarRequest,
    db: Session = Depends(get_db),
    service: NotaConfirmacaoService = Depends(get_nota_confirmacao_service),
) -> NotaConfirmadaResponse:
    try:
        nota_criada = service.confirmar(payload)
        db.commit()
    except (NotaSemItensError, ItemInvalidoError) as e:
        db.rollback()
        raise HTTPException(status_code=422, detail=str(e))
    except Exception:
        db.rollback()
        raise

    return NotaConfirmadaResponse(
        id=nota_criada.id,
        empresa=nota_criada.empresa,
        data=nota_criada.data_compra.isoformat(),
        valor_total=float(nota_criada.valor_total),
        desconto=float(nota_criada.desconto),
        imagem_id=nota_criada.imagem_id,
        itens=[
            ItemNotaConfirmado(
                id=item.id,
                produto_id=item.produto_id,
                produto=item.produto_nome_original,
                produto_normalizado=item.produto_nome_normalizado,
                quantidade=float(item.quantidade),
                unidade=item.unidade,
                preco_unitario=float(item.valor_unitario),
                valor_total=float(item.valor_total),
            )
            for item in nota_criada.itens
        ],
    )

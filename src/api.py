from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from db.connection import get_db
from repositories.nota_fiscal_repository import SqlAlchemyNotaFiscalRepository
from repositories.produto_repository import SqlAlchemyProdutoRepository
from schemas import (
    ItemNotaConfirmado,
    NotaConfirmadaResponse,
    NotaConfirmarRequest,
    NotaResponse,
)
from services.nota_confirmacao_service import (
    ItemInvalidoError,
    NotaConfirmacaoService,
    NotaSemItensError,
)
from services.pipeline_service import LLMOutputError, process_nota

ALLOWED_TYPES = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
}

app = FastAPI(title='API Notas Fiscais')


def get_nota_confirmacao_service(db: Session = Depends(get_db)) -> NotaConfirmacaoService:
    produto_repo = SqlAlchemyProdutoRepository(db)
    nota_repo = SqlAlchemyNotaFiscalRepository(db)
    return NotaConfirmacaoService(produto_repo, nota_repo)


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
        data=nota_criada.data_compra.isoformat(),
        valor_total=float(nota_criada.valor_total),
        desconto=float(nota_criada.desconto),
        itens=[
            ItemNotaConfirmado(
                id=item.id,
                produto_id=item.produto_id,
                produto=item.produto_nome,
                quantidade=float(item.quantidade),
                preco_unitario=float(item.valor_unitario),
                valor_total=float(item.valor_total),
            )
            for item in nota_criada.itens
        ],
    )

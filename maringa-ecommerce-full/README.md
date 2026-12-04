# Maringá E-commerce
Aplicação web dark para gestão operacional de pedidos.

## Executar
Python 3.11+. `python -m venv .venv`, ativar ambiente, `pip install -r requirements.txt`.
Copie `.env.example` para `.env`; para teste local, deixe DATABASE_URL vazio.
Execute `python app.py` e abra http://127.0.0.1:5000.

## Usuários demonstrativos
admin / Admin123!
caio / Caio123!
operacao / Operacao123!
Troque as senhas antes de qualquer uso real.

## Incluído
Login e perfis; dashboard; pedidos e itens; produtos e endereços; listas individuais e consolidadas; atualização de etapas em tempo real; fila operacional de impressão; histórico e tempos médios.

## Implantação cloud
Configure SECRET_KEY, DATABASE_URL PostgreSQL, HTTPS e backups no provedor escolhido. O Procfile contém o comando de inicialização. A hospedagem exige conta e autorização da empresa.

## Limites
Não integra SS, Mercado Livre, Bitfuel ou Kompati; não altera estoque oficial; não emite NF nem gera etiquetas. A fila apenas acompanha documentos emitidos pelos sistemas oficiais. Use dados fictícios até obter autorização formal.

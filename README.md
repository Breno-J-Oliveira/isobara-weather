# Isobara — Weather Intelligence

<p align="center">
  <strong>Consulte. Analise. Entenda o clima.</strong><br>
  Aplicação meteorológica de linha de comando desenvolvida em Python.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.10+">
  <img src="https://img.shields.io/badge/Requests-HTTP%20Client-2CA5E0?style=for-the-badge&logo=python&logoColor=white" alt="Requests">
  <img src="https://img.shields.io/badge/Matplotlib-Data%20Visualization-11557C?style=for-the-badge&logo=plotly&logoColor=white" alt="Matplotlib">
  <img src="https://img.shields.io/badge/Open--Meteo-Weather%20API-38A169?style=for-the-badge" alt="Open-Meteo">
  <br>
  <img src="https://img.shields.io/badge/tests-6%2F6%20passing-brightgreen?style=flat-square&logo=python&logoColor=white" alt="6 tests passing">
  <img src="https://img.shields.io/badge/storage-CSV-4479A1?style=flat-square" alt="CSV storage">
  <img src="https://img.shields.io/badge/interface-CLI-555555?style=flat-square" alt="Command-line interface">
</p>

---

## O que é o Isobara?

O **Isobara** é uma aplicação de linha de comando que consulta e organiza informações meteorológicas de cidades brasileiras. Desenvolvido em Python, o projeto utiliza a API da **Open-Meteo** para obter condições atuais e previsões para os próximos sete dias.

Além de apresentar os dados, o Isobara calcula indicadores de temperatura, mantém um histórico local das consultas e gera gráficos para facilitar a interpretação da previsão.

O projeto foi desenvolvido como estudo prático e projeto de portfólio, reunindo integração com APIs REST, processamento de JSON, organização modular, persistência de dados, análise e visualização.

---

## O que ele entrega?

### Consulta meteorológica

- Pesquisa cidades brasileiras pelo nome.
- Apresenta opções de localização para diferenciar cidades com nomes iguais.
- Consulta temperatura, sensação térmica, umidade relativa, velocidade do vento e precipitação.
- Exibe a condição meteorológica em linguagem legível a partir dos códigos WMO retornados pela API.

### Previsão e análise

- Previsão diária para sete dias.
- Temperaturas mínimas e máximas previstas.
- Probabilidade máxima diária de precipitação.
- Identificação da maior máxima e da menor mínima do período.
- Cálculo da média das temperaturas médias e da amplitude térmica.

### Histórico e visualização

- Registro automático das consultas em arquivo CSV.
- Consulta das dez pesquisas mais recentes pelo terminal.
- Preservação e migração do histórico criado por uma versão anterior do projeto.
- Geração de gráfico de temperaturas máximas, médias e mínimas.
- Geração de gráfico de probabilidade de precipitação.
- Exportação dos gráficos em arquivos PNG.

---

## Como funciona?

### Fluxo de consulta

```text
1. Usuário informa o nome de uma cidade
                  |
                  v
2. Isobara consulta a Geocoding API
                  |
                  v
3. Usuário seleciona uma localização
                  |
                  v
4. Isobara obtém latitude e longitude
                  |
                  v
5. Weather Forecast API retorna os dados
                  |
                  v
6. O programa apresenta e analisa as informações
             /          |          \
            v           v           v
       Terminal      Histórico     Gráficos
                       CSV           PNG
```

### APIs utilizadas

| Serviço | Endpoint | Responsabilidade |
|---|---|---|
| Open-Meteo Geocoding API | `geocoding-api.open-meteo.com/v1/search` | Localizar cidades e obter coordenadas geográficas. |
| Open-Meteo Forecast API | `api.open-meteo.com/v1/forecast` | Consultar condições atuais e previsão diária. |

A aplicação envia latitude, longitude, variáveis meteorológicas solicitadas, período de previsão e fuso horário automático. As respostas JSON são interpretadas pelo Python e encaminhadas aos módulos responsáveis por exibição, análise, armazenamento e gráficos.

---

## Arquitetura

O projeto utiliza uma organização modular para separar a interface de terminal, a comunicação com serviços externos, a análise dos dados e a persistência.

```text
                         ISOBARA
                            |
                            v
                       main.py (CLI)
                            |
          +-----------------+------------------+
          |                 |                  |
          v                 v                  v
      services/          analysis/          storage/
          |                 |                  |
          v                 v                  v
   Open-Meteo APIs    temperature.py      history.py
          |                                    |
          v                                    v
   Dados meteorológicos                     history.csv
          |
          v
   visualization/
          |
          v
      charts.py
          |
          v
     Relatórios PNG
```

### Responsabilidades dos módulos

| Módulo | Responsabilidade |
|---|---|
| `main.py` | Menu, fluxo da aplicação e apresentação das informações. |
| `config.py` | URLs das APIs, parâmetros e caminhos do projeto. |
| `services/geocoding.py` | Pesquisa de cidades e recuperação de coordenadas. |
| `services/weather.py` | Consulta das condições atuais e da previsão. |
| `services/http_client.py` | Requisições HTTP, timeout e tratamento de erros da API. |
| `analysis/temperature.py` | Cálculo das estatísticas de temperatura. |
| `storage/history.py` | Gravação, leitura e compatibilidade do histórico CSV. |
| `visualization/charts.py` | Criação dos gráficos meteorológicos em PNG. |
| `utils/weather_codes.py` | Conversão dos códigos meteorológicos em descrições. |
| `tests/` | Testes automatizados dos principais componentes. |

---

## Stack tecnológica

| Camada | Tecnologia | Utilização |
|---|---|---|
| Linguagem | Python 3.10+ | Implementação da aplicação. |
| Requisições HTTP | Requests | Comunicação com as APIs. |
| Dados | JSON | Interpretação das respostas meteorológicas. |
| Persistência | CSV | Armazenamento local do histórico. |
| Visualização | Matplotlib | Geração dos gráficos. |
| Testes | Unittest | Testes automatizados sem dependência de framework externo. |

---

## Como executar

### Pré-requisitos

- Python 3.10 ou superior.
- pip.
- Conexão com a internet para consultar a Open-Meteo.

A API pública da Open-Meteo não exige chave de autenticação para este uso. A modalidade gratuita é destinada a aplicações não comerciais e está sujeita a limites de utilização.

### 1. Clone o repositório

```bash
git clone https://github.com/Breno-J-Oliveira/isobara-weather.git
cd isobara-weather
```

### 2. Crie um ambiente virtual

Windows PowerShell:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Linux ou macOS:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Instale as dependências

```bash
python -m pip install -r requirements.txt
```

### 4. Execute a aplicação

```bash
python main.py
```

---

## Menu da aplicação

| Opção | Funcionalidade | Descrição |
|---|---|---|
| `1` | Clima atual | Consulta as condições meteorológicas atuais da cidade selecionada. |
| `2` | Previsão para 7 dias | Exibe temperaturas mínimas, máximas e probabilidade de precipitação. |
| `3` | Análise de temperaturas | Calcula maior máxima, menor mínima, média e amplitude térmica. |
| `4` | Histórico | Exibe as consultas salvas anteriormente. |
| `5` | Gerar gráficos | Salva os gráficos de temperatura e probabilidade de precipitação. |
| `6` | Sair | Encerra a aplicação. |

---

## Histórico e relatórios

As consultas são armazenadas localmente em `data/history.csv`. O arquivo é criado automaticamente após a primeira consulta meteorológica.

Cada registro inclui informações como cidade, estado, país, horário dos dados meteorológicos, temperatura, sensação térmica, umidade, vento, precipitação e condição do tempo.

Os gráficos são salvos na pasta `reports/` em formato PNG. Cada geração cria arquivos identificados pela cidade e por um registro de data e hora, evitando sobrescrever relatórios anteriores.

Os arquivos gerados (`data/history.csv` e `reports/*.png`) são ignorados pelo Git por padrão. Assim, o histórico pessoal e os relatórios locais não são publicados junto com o código.

---

## Testes automatizados

O projeto utiliza o módulo `unittest`, incluído na biblioteca padrão do Python.

Para executar os testes a partir da pasta raiz:

```bash
python -m unittest discover -v
```

A suíte atual contém **6 testes**, cobrindo:

- Salvamento e leitura do histórico CSV.
- Migração do formato antigo do histórico.
- Cálculo das estatísticas de temperatura.
- Comportamento quando os dados de temperatura estão incompletos.
- Interpretação de códigos meteorológicos conhecidos.
- Tratamento de códigos meteorológicos desconhecidos.

---

## Estrutura do projeto

```text
isobara-weather/
├── analysis/
│   ├── __init__.py
│   └── temperature.py
├── data/
│   └── .gitkeep
├── reports/
│   └── .gitkeep
├── services/
│   ├── __init__.py
│   ├── geocoding.py
│   ├── http_client.py
│   └── weather.py
├── storage/
│   ├── __init__.py
│   └── history.py
├── tests/
│   ├── __init__.py
│   ├── test_history.py
│   ├── test_temperature.py
│   └── test_weather_codes.py
├── utils/
│   ├── __init__.py
│   └── weather_codes.py
├── visualization/
│   ├── __init__.py
│   └── charts.py
├── .gitignore
├── config.py
├── main.py
├── requirements-dev.txt
├── requirements.txt
└── README.md
```

---

## Fonte e atribuição dos dados

Os dados meteorológicos são fornecidos pela **Open-Meteo**:

- [Documentação da Forecast API](https://open-meteo.com/en/docs)
- [Documentação da Geocoding API](https://open-meteo.com/en/docs/geocoding-api)
- [Termos de uso](https://open-meteo.com/en/terms)
- [Preços e limites da API](https://open-meteo.com/en/pricing)

A licença dos dados é **Creative Commons Attribution 4.0 International (CC BY 4.0)**. Ao redistribuir ou exibir dados da Open-Meteo, mantenha a atribuição e o link para a fonte:

> Weather data by [Open-Meteo.com](https://open-meteo.com/)

A API gratuita é destinada a uso não comercial. Consulte os termos oficiais da Open-Meteo antes de utilizar o serviço em aplicações comerciais ou de alto volume.

---

## Objetivo do projeto

O Isobara foi desenvolvido como projeto de estudo e portfólio para consolidar conhecimentos de Python e praticar conceitos utilizados no desenvolvimento de software:

- Consumo de APIs REST e requisições HTTP.
- Manipulação de listas, dicionários e dados JSON.
- Organização de código em módulos e separação de responsabilidades.
- Tratamento de exceções e validação de respostas externas.
- Persistência de dados em arquivos CSV.
- Análise estatística básica de dados meteorológicos.
- Visualização de dados com Matplotlib.
- Testes automatizados com Unittest.

## Autor

Desenvolvido por **Breno J. Oliveira**.

<p align="center">
  <a href="https://github.com/Breno-J-Oliveira" target="_blank">
    <img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub">
  </a>
  <a href="https://www.linkedin.com/in/breno-j-oliveira-672619352/" target="_blank">
    <img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn">
  </a>
</p>

<p align="center">
  <strong>Isobara — Weather Intelligence</strong><br>
  Consulte. Analise. Entenda o clima.
</p>

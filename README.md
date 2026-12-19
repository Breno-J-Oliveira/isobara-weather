# Isobara v2 · Previsão do tempo

<p align="center">
  <strong>Consulte. Analise. Entenda o clima.</strong><br>
  Painel meteorológico e aplicativo de terminal desenvolvidos em Python e JavaScript.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.10+">
  <img src="https://img.shields.io/badge/Requests-HTTP%20Client-2CA5E0?style=for-the-badge&logo=python&logoColor=white" alt="Requests">
  <img src="https://img.shields.io/badge/Matplotlib-Data%20Visualization-11557C?style=for-the-badge&logo=plotly&logoColor=white" alt="Matplotlib">
  <img src="https://img.shields.io/badge/Open--Meteo-Weather%20API-38A169?style=for-the-badge" alt="Open-Meteo">
  <br>
  <img src="https://img.shields.io/badge/storage-CSV-4479A1?style=flat-square" alt="CSV storage">
  <img src="https://img.shields.io/badge/interface-Web%20%7C%20CLI-555555?style=flat-square" alt="Web e terminal">
</p>

---

**A versão 2.0.0 traz o Isobara para o navegador.** Consulte uma cidade brasileira, explore as próximas 24 horas e compare a previsão de sete dias com a de outra cidade. Quem já usa o terminal pode continuar gerando relatórios PNG e consultando o mesmo histórico CSV.

[Instalação](#como-executar) · [Novidades da v2](#novidades-da-v2) · [Arquitetura](#arquitetura) · [Testes](#testes-automatizados) · [Fontes](#fonte-e-atribuição-dos-dados)

![Painel do Isobara v2 em tema escuro com previsão para São Paulo, gráfico horário e próximos sete dias](docs/images/painel.jpg)

*Captura de uma consulta de exemplo. Valores e avisos representam o momento da captura. Consulte o painel atualizado e os canais oficiais para verificar as condições atuais.*

## Novidades da v2

| Recurso | Como funciona |
|---|---|
| Interface responsiva | Painel para computador e celular, com paisagem ilustrada, temas claro e escuro e preferência salva no navegador. |
| Busca e favoritos | Pesquise pelo nome, confira o estado e selecione a estrela para guardar uma cidade. A última cidade consultada volta ao abrir o painel. |
| Previsão por hora | Alterne entre temperatura, probabilidade de chuva e vento. Selecione um horário para ver sensação térmica, umidade, precipitação e UV. |
| Sete dias | Abra qualquer dia para consultar a tabela horária, a duração do dia, o vento máximo e o volume de chuva previsto. |
| Condições em detalhe | Confira visibilidade, pressão ao nível do mar, ponto de orvalho, nebulosidade, direção do vento, rajadas, nascer e pôr do sol. |
| Mapa interativo | Alterne a variável em nove pontos da região. Clique no mapa para consultar a previsão de outra coordenada. Os marcadores são estimativas pontuais, sem cobertura contínua de radar. |
| Qualidade do ar | Acompanhe o índice europeu e as concentrações estimadas de PM2,5, PM10, ozônio e dióxido de nitrogênio. |
| Avisos do INMET | Veja os avisos vigentes e futuros cuja área inclui o ponto consultado. Confira a severidade, o período e o link oficial. |
| Localização | Use a posição fornecida pelo navegador após conceder permissão. A busca manual continua disponível. |
| Comparação | Coloque duas cidades lado a lado para comparar temperatura, sensação, umidade, vento e previsão diária. |
| Histórico meteorológico | Explore a faixa entre mínima e máxima e a precipitação dos 30 dias anteriores. Selecione uma barra para obter os valores da data. |
| Aplicativo instalável | Instale a PWA em navegadores compatíveis e reabra a última previsão de cidade armazenada quando estiver sem rede. |

### Comparação e histórico

| São Paulo e Curitiba | Últimos 30 dias |
|:---:|:---:|
| ![Comparação entre São Paulo e Curitiba](docs/images/comparacao.jpg) | ![Temperaturas diárias dos últimos 30 dias](docs/images/historico.jpg) |

A comparação alinha as previsões pela data local de cada cidade. O gráfico histórico usa estimativas meteorológicas da Open-Meteo. Já o botão **Histórico** mostra as dez últimas consultas salvas no computador, mesmo que sejam de cidades diferentes.

### O que continua disponível da primeira versão

- Menu de terminal com busca de cidades, condições atuais e previsão semanal.
- Análise de temperatura com maior máxima, menor mínima, média das médias diárias e amplitude do período.
- Migração do CSV antigo ao gravar uma nova consulta e geração de gráficos PNG pelo terminal.

## Arquitetura

```mermaid
flowchart TD
  A[Navegador ou PWA] --> B[web.py]
  C[Terminal] --> D[main.py]
  B --> E[Serviços Python]
  D --> E
  E --> F[Open-Meteo]
  B --> G[INMET]
  A --> H[Leaflet e OpenStreetMap]
  B --> I[Análise e histórico CSV]
  D --> I
  D --> J[Matplotlib e relatórios PNG]
```

| Arquivo ou pasta | Responsabilidade |
|---|---|
| `index.html` e `dashboard.js` | Layout, tema, paisagem, busca, favoritos, gráficos e detalhes da previsão. |
| `extras.js` e `map.js` | Qualidade do ar, cruzamento de dados entre cidades, histórico, geolocalização, avisos e mapa. |
| `install.js`, `manifest.webmanifest` e `sw.js` | Instalação, ícones, identidade do aplicativo e cache dos arquivos da interface. |
| `web.py` | Servidor HTTP local, rotas JSON, consulta em lote e verificação geográfica dos polígonos de avisos. |
| `main.py` e `config.py` | Menu do terminal, parâmetros meteorológicos, caminhos e configurações. |
| `services/` e `utils/` | Busca geográfica, comunicação HTTP e interpretação dos códigos meteorológicos WMO. |
| `analysis/`, `storage/` e `visualization/` | Estatísticas, persistência em CSV e gráficos Matplotlib. |

### Rotas do servidor local

| Método | Caminho | Resultado |
|---|---|---|
| GET | `/` | Interface do painel. |
| GET | `/cities?q=Curitiba` | Correspondências da busca no Brasil. |
| GET | `/history` | Até dez consultas recentes, começando pela mais nova. |
| POST | `/forecast` | Previsão, estatísticas e descrições, sem gravar no CSV. |
| POST | `/consult` | Previsão com registro da consulta no CSV. |
| POST | `/region` | Nove pontos meteorológicos obtidos em uma requisição em lote. |
| POST | `/air` | Índice europeu e concentrações de poluentes. |
| POST | `/alerts` | Avisos que abrangem o ponto e indicação de consulta parcial. |
| POST | `/past` | Dados diários do período anterior e do dia atual. O gráfico exclui o dia em andamento. |

As rotas POST recebem uma localização em JSON e verificam a origem local do navegador. Exemplo de corpo de requisição para Curitiba.

```json
{
  "name": "Curitiba",
  "admin1": "Paraná",
  "latitude": -25.43,
  "longitude": -49.27
}
```

O servidor aceita `127.0.0.1:5182` e `localhost:5182`. Os arquivos estáticos são servidos por uma lista explícita. A pasta de dados não é publicada como diretório estático.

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

Para abrir o painel, execute na pasta do projeto com o ambiente virtual ativo.

```bash
python web.py
```

Acesse [Isobara local](http://127.0.0.1:5182/) e mantenha o processo em execução. Use Ctrl+C para encerrar. Abrir o HTML diretamente não inicia as APIs locais.

### Primeira consulta

1. Digite ao menos dois caracteres em **Buscar cidade** e selecione o município pelo estado.
2. Confira o horário local junto ao nome e use o botão de atualização para buscar novos dados.
3. Abra **Comparar** e procure outra cidade ou selecione um favorito.
4. Para consultar um dia completo, escolha uma linha em **Próximos 7 dias**.

O frontend usa HTML, CSS e JavaScript sem etapa de compilação. Não é preciso instalar Node.js para executar o painel. O mapa carrega o Leaflet 1.9.4 sob demanda.

### Instalação e acesso offline

Selecione **Instalar app** em um navegador compatível. Após o primeiro carregamento online, o navegador pode reabrir a interface e a última previsão de cidade salva. O painel identifica os dados anteriores. Mapas, avisos e consultas novas exigem conexão. O modo escuro e os favoritos ficam no navegador.

O servidor está restrito ao próprio computador. Para instalar em outro dispositivo, a aplicação precisa de uma versão hospedada em HTTPS. Antes de publicar, separe o histórico por usuário e revise o acesso às APIs locais e ao CSV.

### Terminal

O menu original continua disponível pelo comando abaixo.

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

A suíte inclui testes para os seguintes comportamentos.

- Geometria dos avisos do INMET e distinção entre respostas vazias, incompletas e indisponíveis.
- Consulta regional em lote e arquivos necessários à instalação do painel.
- Salvamento e leitura do histórico CSV.
- Migração do formato antigo do histórico.
- Cálculo das estatísticas de temperatura.
- Comportamento quando os dados de temperatura estão incompletos.
- Interpretação de códigos meteorológicos conhecidos.
- Tratamento de códigos meteorológicos desconhecidos.

---

### Verificação manual da interface

Os testes Python cobrem funções e contratos locais. Para verificar a integração com o navegador, faça uma consulta real, alterne o tema e recarregue a página. Confira a persistência do tema, a seleção de uma hora, a tabela de um dia, o mapa e a comparação. Depois de uma consulta online, recarregue a página sem rede e confira se a previsão aparece identificada como anterior.

## Privacidade e limitações

- **Dados locais.** Favoritos, cidade, tema e última previsão ficam no armazenamento do navegador. Limpar os dados do site remove essas preferências e o cache. O CSV do computador é independente.
- **Localização.** O navegador solicita permissão. As coordenadas são arredondadas a duas casas decimais antes da consulta. A posição não entra automaticamente no CSV nem na previsão offline. Favoritar o ponto guarda as coordenadas aproximadas no navegador.
- **Serviços externos.** A busca envia o texto para a Open-Meteo e a previsão usa coordenadas. Ao abrir o mapa, o navegador baixa o Leaflet do unpkg e solicita as imagens da região ao OpenStreetMap.
- **Avisos.** O painel verifica o ponto selecionado, que pode representar apenas o centro da cidade. Os horários dos avisos seguem Brasília. A lista é consultada ao carregar ou atualizar a previsão e pode ficar em cache por até três minutos. Não há envio de notificações em segundo plano. Consulte o [portal do INMET](https://alertas2.inmet.gov.br/) para orientações oficiais.
- **Uso local.** O servidor compartilha o CSV entre os navegadores que o acessam no computador. A versão atual não inclui autenticação nem isolamento entre usuários.

## Solução de problemas

| Sintoma | O que verificar |
|---|---|
| A página não abre | Confirme se `python web.py` está em execução e se a porta 5182 está livre. |
| O navegador mostra dados anteriores | Reconecte a internet, mantenha o servidor ativo e atualize a previsão. |
| O mapa não carrega | Verifique o acesso a unpkg e aos blocos de mapa do OpenStreetMap. |
| A localização foi negada | Ajuste a permissão do site no navegador ou pesquise a cidade pelo nome. |
| A opção de instalar não aparece | Confira se o navegador suporta a instalação, se está fora da navegação privada e se o app já foi instalado. |
| O INMET aparece indisponível | Verifique o portal oficial. Uma falha de consulta não confirma ausência de avisos. |

---

## Fonte e atribuição dos dados

| Fonte | Uso no Isobara |
|---|---|
| [Open-Meteo](https://open-meteo.com/) | Geocodificação, condições atuais, previsão e estimativas históricas. |
| [CAMS via Open-Meteo](https://open-meteo.com/en/docs/air-quality-api) | Índice europeu e estimativas de poluentes. |
| [INMET](https://alertas2.inmet.gov.br/) | Avisos meteorológicos e áreas de abrangência no Brasil. |
| [OpenStreetMap e colaboradores](https://www.openstreetmap.org/copyright) | Cartografia exibida com [Leaflet](https://leafletjs.com/). |

Referências da Open-Meteo

- [Documentação da Forecast API](https://open-meteo.com/en/docs)
- [Documentação da Geocoding API](https://open-meteo.com/en/docs/geocoding-api)
- [Termos de uso](https://open-meteo.com/en/terms)
- [Preços e limites da API](https://open-meteo.com/en/pricing)

A licença dos dados da Open-Meteo é **Creative Commons Attribution 4.0 International (CC BY 4.0)**. Ao redistribuir ou exibir dados da Open-Meteo, mantenha a atribuição e o link para a fonte:

> Weather data by [Open-Meteo.com](https://open-meteo.com/)

A API gratuita é destinada a uso não comercial. Consulte os termos oficiais da Open-Meteo antes de utilizar o serviço em aplicações comerciais ou de alto volume.

---

## Objetivo do projeto

O Isobara foi desenvolvido individualmente ao longo de dezembro de 2026 como projeto final para concluir o curso de Python da **Codédex**. A proposta foi aplicar, em uma solução prática, os conhecimentos desenvolvidos durante o curso e transformá-los em uma aplicação de consulta e análise meteorológica. A versão atual reúne um aplicativo de terminal em Python e um painel web responsivo, com recursos de PWA, integração com serviços externos, persistência local e visualização de dados.

Durante o desenvolvimento, pratiquei e consolidei conceitos utilizados no desenvolvimento de software:

- Consumo de APIs e realização de requisições HTTP.
- Manipulação, validação e interpretação de dados JSON.
- Organização de código Python em módulos e separação de responsabilidades.
- Tratamento de exceções e respostas incompletas de serviços externos.
- Persistência de informações em arquivos CSV e migração de formatos anteriores.
- Análise estatística de dados meteorológicos.
- Visualização de dados e geração de gráficos com Matplotlib.
- Integração entre o back-end Python e uma interface web em HTML, CSS e JavaScript.
- Criação de rotas HTTP locais para disponibilizar dados ao painel.
- Testes automatizados com o módulo `unittest`.

O projeto representa a aplicação prática dos conteúdos estudados no curso e uma oportunidade de explorar conceitos além do exercício isolado, conectando diferentes módulos em uma solução funcional.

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

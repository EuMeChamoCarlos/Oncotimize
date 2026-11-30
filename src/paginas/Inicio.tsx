import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { listarAplicacoesDoDia, listarSugestoes } from '../api/agenda'
import type { SugestaoRemarcacao } from '../api/tipos'
import CampoCalendario from '../componentes/CampoCalendario'
import { formatarData, formatarMoeda, formatarPercentual, hojeIso, paraData, paraIso, semanaDe, somarDias } from '../util/formatos'

const mensagemDe = (erro: unknown) => (erro instanceof Error ? erro.message : 'Algo deu errado. Tente de novo.')

// ponytail: o painel soma as sugestões no navegador (uma página de até 2.000 por situação, o máximo do Spring).
// Com mais que isso, uma rota de resumo na API.
const TAMANHO = 2000
const SEMANAS_NO_GRAFICO = 6
const PENDENTES_NA_LISTA = 5

const MOEDA_CURTA = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact' })
const DIA_SEMANA = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'UTC' })
const diaCurto = (iso: string) => `${DIA_SEMANA.format(paraData(iso)).replace('.', '')} ${formatarData(iso).slice(0, 5)}`

interface Dados {
  aceitas: SugestaoRemarcacao[]
  recusadas: SugestaoRemarcacao[]
  pendentes: SugestaoRemarcacao[]
  aplicacoesNaSemana: number
}

// O período segue a data da aplicação (origem da sugestão), não o dia da decisão: assim os números batem com a agenda.
const entre = (lista: SugestaoRemarcacao[], inicio: string, fim: string) =>
  lista.filter((s) => s.origem >= inicio && s.origem <= fim)
const economia = (lista: SugestaoRemarcacao[]) => lista.reduce((total, s) => total + s.economiaEstimada, 0)
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/**
 * Página inicial: o que a agenda rendeu e o que espera decisão. Só leitura, para todos os perfis. Mostra a agenda e
 * não o plano do dia (decisão do autor, 2026-11-30).
 */
export default function Inicio() {
  const [params, setParams] = useSearchParams()
  const hoje = hojeIso()
  const pedido = params.get('ate') ?? ''
  const ate = /^\d{4}-\d{2}-\d{2}$/.test(pedido) && paraIso(paraData(pedido)) === pedido ? pedido : hoje
  const [dados, setDados] = useState<Dados | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    let ativo = true
    setErro(null)
    Promise.all([
      listarSugestoes('ACEITA', TAMANHO),
      listarSugestoes('RECUSADA', TAMANHO),
      listarSugestoes('SUGERIDA', TAMANHO),
      Promise.all(semanaDe(ate).map(listarAplicacoesDoDia)),
    ])
      .then(([aceitas, recusadas, pendentes, porDia]) => {
        if (ativo) {
          setDados({ aceitas, recusadas, pendentes, aplicacoesNaSemana: porDia.reduce((total, dia) => total + dia.length, 0) })
        }
      })
      .catch((e) => ativo && setErro(mensagemDe(e)))
    return () => {
      ativo = false
    }
  }, [ate])

  const irPara = (dia: string) => setParams(dia === hoje ? {} : { ate: dia })

  const inicio30 = somarDias(ate, -29)
  const inicioAno = `${ate.slice(0, 4)}-01-01`
  const semana = semanaDe(ate)

  return (
    <section className="pagina inicio">
      <title>Início – Agenda de Quimioterapia</title>
      <div className="agenda-topo">
        <h1>Início</h1>
        <div className="agenda-dia">
          <span className="inicio-ate">Até</span>
          <CampoCalendario texto={formatarData(ate)} valor={ate} onMudar={irPara} />
          {ate !== hoje && (
            <button type="button" className="botao-secundario" onClick={() => irPara(hoje)}>
              Hoje
            </button>
          )}
        </div>
      </div>
      <p className="nota">
        Remarcações da agenda pela data da aplicação. A economia é a estimada pelo planejador quando sugeriu cada
        remarcação.
      </p>

      {erro && (
        <p className="mensagem mensagem-erro" role="alert">
          {erro}
        </p>
      )}
      {!dados && !erro && <p className="vazio">Carregando…</p>}

      {dados && <Painel dados={dados} ate={ate} inicio30={inicio30} inicioAno={inicioAno} semana={semana} />}
    </section>
  )
}

function Painel({ dados, ate, inicio30, inicioAno, semana }: { dados: Dados; ate: string; inicio30: string; inicioAno: string; semana: string[] }) {
  const aceitas30 = entre(dados.aceitas, inicio30, ate)
  const recusadas30 = entre(dados.recusadas, inicio30, ate)
  const aceitasAno = entre(dados.aceitas, inicioAno, ate)
  const decididas30 = aceitas30.length + recusadas30.length
  const retornos30 = aceitas30.filter((s) => s.tipo === 'NAO_APTO').length

  const semanas = Array.from({ length: SEMANAS_NO_GRAFICO }, (_, i) => {
    const inicio = semanaDe(somarDias(ate, -7 * (SEMANAS_NO_GRAFICO - 1 - i)))[0]
    return { inicio, valor: economia(entre(dados.aceitas, inicio, somarDias(inicio, 6))) }
  })
  const maior = Math.max(...semanas.map((s) => s.valor), 0)

  const pendentes = [...dados.pendentes].sort((a, b) => a.origem.localeCompare(b.origem))

  return (
    <>
      <dl className="painel-resumo" aria-label="Resumo da agenda">
        <div className="painel-resumo-destaque">
          <dt>Economia estimada em 30 dias</dt>
          <dd>
            {formatarMoeda(economia(aceitas30))} <span>{plural(aceitas30.length, 'remarcação aceita', 'remarcações aceitas')}</span>
          </dd>
        </div>
        <div>
          <dt>Economia estimada em {ate.slice(0, 4)}</dt>
          <dd>
            {formatarMoeda(economia(aceitasAno))} <span>{plural(aceitasAno.length, 'remarcação', 'remarcações')}</span>
          </dd>
        </div>
        <div>
          <dt>Sugestões aceitas em 30 dias</dt>
          <dd>
            {decididas30 > 0 ? formatarPercentual(aceitas30.length / decididas30) : '–'}{' '}
            <span>{decididas30 > 0 ? `${aceitas30.length} de ${decididas30} decididas` : 'nenhuma decidida'}</span>
          </dd>
        </div>
        <div>
          <dt>Retornos de não apto em 30 dias</dt>
          <dd>
            {retornos30} <span>com o dia aceito</span>
          </dd>
        </div>
        <div>
          <dt>Aplicações na semana</dt>
          <dd>
            {dados.aplicacoesNaSemana}{' '}
            <span>
              {formatarData(semana[0]).slice(0, 5)} a {formatarData(semana[6]).slice(0, 5)}
            </span>
          </dd>
        </div>
      </dl>

      <div className="inicio-blocos">
        <section className="inicio-bloco" aria-labelledby="titulo-grafico">
          <h2 id="titulo-grafico">Economia estimada por semana</h2>
          <ol className="grafico-semanas">
            {semanas.map((s) => (
              <li key={s.inicio}>
                <span className="grafico-valor" aria-hidden="true">
                  {MOEDA_CURTA.format(s.valor)}
                </span>
                <span className="grafico-area" aria-hidden="true">
                  <span className="grafico-barra" style={{ height: `${maior > 0 ? Math.max((s.valor / maior) * 100, 2) : 2}%` }} />
                </span>
                <span className="grafico-rotulo" aria-hidden="true">
                  {formatarData(s.inicio).slice(0, 5)}
                </span>
                <span className="so-leitor">
                  Semana de {formatarData(s.inicio)}: {formatarMoeda(s.valor)}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="inicio-bloco" aria-labelledby="titulo-pendentes">
          <h2 id="titulo-pendentes">
            Aguardando decisão <span>({pendentes.length})</span>
          </h2>
          {pendentes.length === 0 ? (
            <p className="vazio">Nenhuma sugestão aguardando decisão.</p>
          ) : (
            <ul className="pendencias">
              {pendentes.slice(0, PENDENTES_NA_LISTA).map((s) => (
                <li key={s.id}>
                  <Link to={`/agenda?dia=${s.origem}`}>
                    {s.codigoProtocolo} nº {s.numero}
                  </Link>
                  <span>
                    {diaCurto(s.origem)} → {diaCurto(s.destino)}
                    {s.tipo === 'NAO_APTO' ? ' · retorno de não apto' : ''}
                  </span>
                  <strong>{formatarMoeda(s.economiaEstimada)}</strong>
                </li>
              ))}
            </ul>
          )}
          {pendentes.length > PENDENTES_NA_LISTA && (
            <p className="nota">E mais {pendentes.length - PENDENTES_NA_LISTA}. Cada uma se decide na agenda, no dia de origem.</p>
          )}
        </section>
      </div>
    </>
  )
}

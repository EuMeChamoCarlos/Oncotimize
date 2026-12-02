import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  aceitarSugestao,
  gerarSugestoes,
  listarAplicacoesDoDia,
  listarPrescricoesDoDiaTodas,
  listarSugestoes,
  recusarSugestao,
  registrarNaoApto,
} from '../api/agenda'
import { ErroApi } from '../api/cliente'
import { listarMedicamentos } from '../api/plano'
import type { AplicacaoDoDia, Medicamento, Prescricao, SugestaoRemarcacao } from '../api/tipos'
import { useAuth } from '../auth/AuthContext'
import CampoCalendario from '../componentes/CampoCalendario'
import Dialogo from '../componentes/Dialogo'
import { formatarData, formatarMg, formatarMoeda, hojeIso, paraData, paraIso, semanaDe, somarDias } from '../util/formatos'

/** Uma linha da agenda: a aplicação do dia (com a prescrição dela, se já existe) ou um paciente que saiu do dia. */
interface Paciente {
  codigo: string
  aplicacaoId: string | null
  apto: boolean
  /** Aplicação no dia sem prescrição ainda (ex.: chegou por remarcação; o médico prescreve no retorno). */
  semPrescricao: boolean
  /** Não apto cuja aplicação já foi remarcada para outro dia: fica na lista do dia da avaliação, sem ação. */
  saiuDoDia: boolean
  itens: { medicamentoId: string; doseMg: number }[]
  nota?: string
}

interface Mensagem {
  tipo: 'erro' | 'sucesso' | 'aviso'
  texto: string
}

const mensagemDe = (erro: unknown) => (erro instanceof Error ? erro.message : 'Algo deu errado. Tente de novo.')

const DIA_SEMANA = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'UTC' })
const DIA_LONGO = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })
const diaCurto = (iso: string) => `${DIA_SEMANA.format(paraData(iso)).replace('.', '')} ${formatarData(iso).slice(0, 5)}`

const itensDe = (prescricoes: Prescricao[]) => prescricoes.map((p) => ({ medicamentoId: p.medicamentoId, doseMg: p.doseMg }))

/**
 * A agenda são as aplicações agendadas no dia; o status (apto/não apto) vem da prescrição de cada uma. Prescrições do
 * dia cuja aplicação foi remarcada para outro dia (não apto que já tem volta) e as do legado sem aplicação entram no fim.
 */
function montarLinhas(
  dia: string,
  aplicacoes: AplicacaoDoDia[],
  prescricoes: Prescricao[],
  aceitas: SugestaoRemarcacao[],
): Paciente[] {
  const porAplicacao = new Map<string, Prescricao[]>()
  const porCodigoAvulso = new Map<string, Prescricao[]>()
  for (const p of prescricoes) {
    const mapa = p.aplicacaoId ? porAplicacao : porCodigoAvulso
    const chave = p.aplicacaoId ?? p.codigoPrescricao
    mapa.set(chave, [...(mapa.get(chave) ?? []), p])
  }

  const linhas: Paciente[] = aplicacoes.map((a) => {
    const ps = porAplicacao.get(a.id) ?? []
    porAplicacao.delete(a.id)
    const remarcada =
      a.dataPrevista !== a.dataAgendada
        ? `Remarcada; estava prevista para ${formatarData(a.dataPrevista).slice(0, 5)}${a.motivoAlteracao ? ` (${a.motivoAlteracao.toLowerCase()})` : ''}`
        : undefined
    return ps.length > 0
      ? {
          codigo: ps[0].codigoPrescricao,
          aplicacaoId: a.id,
          apto: ps.every((p) => p.status === 'APTO'),
          semPrescricao: false,
          saiuDoDia: false,
          itens: itensDe(ps),
          nota: remarcada,
        }
      : {
          codigo: `${a.codigoProtocolo} nº ${a.numero}`,
          aplicacaoId: a.id,
          apto: true,
          semPrescricao: true,
          saiuDoDia: false,
          itens: a.medicamentos.map((m) => ({ medicamentoId: m.medicamentoId, doseMg: m.doseMg })),
          nota: remarcada,
        }
  })

  for (const [aplicacaoId, ps] of porAplicacao) {
    const volta = aceitas.find((s) => s.aplicacaoId === aplicacaoId && s.origem === dia)
    linhas.push({
      codigo: ps[0].codigoPrescricao,
      aplicacaoId,
      apto: ps.every((p) => p.status === 'APTO'),
      semPrescricao: false,
      saiuDoDia: true,
      itens: itensDe(ps),
      nota: volta ? `Remarcada para ${formatarData(volta.destino).slice(0, 5)}` : 'Remarcada para outro dia',
    })
  }
  for (const ps of porCodigoAvulso.values()) {
    linhas.push({
      codigo: ps[0].codigoPrescricao,
      aplicacaoId: null,
      apto: ps.every((p) => p.status === 'APTO'),
      semPrescricao: false,
      saiuDoDia: false,
      itens: itensDe(ps),
    })
  }
  return linhas
}

export default function Agenda() {
  const { ehAdmin } = useAuth()
  const [busca, setBusca] = useSearchParams()
  const [hoje] = useState(hojeIso)
  const pedido = busca.get('dia') ?? ''
  // ?dia= vem da URL: só vale se for uma data real (2027-02-30 e lixo voltam para hoje).
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(pedido) && paraIso(paraData(pedido)) === pedido ? pedido : hoje
  const semana = semanaDe(dia)

  const [medicamentos, setMedicamentos] = useState<Medicamento[]>([])
  const [pacientes, setPacientes] = useState<Paciente[] | null>(null)
  const [falhouCarga, setFalhouCarga] = useState(false)
  const diaCarregado = useRef('')
  const [contagem, setContagem] = useState<Record<string, number>>({})
  const [pendentes, setPendentes] = useState<SugestaoRemarcacao[]>([])
  const [versao, setVersao] = useState(0)
  const [mensagem, setMensagem] = useState<Mensagem | null>(null)
  const [ocupado, setOcupado] = useState(false)
  // Última busca da semana: as sugestões que ela criou e a economia somada. As linhas saem de `pendentes`, então
  // as já decididas somem da lista sozinhas.
  const [resultado, setResultado] = useState<{ ids: string[]; total: number } | null>(null)

  // Diálogo "não apto" e nova tentativa depois de um 422 sem dia de retorno
  const [naoApto, setNaoApto] = useState<Paciente | null>(null)
  const [dataMinima, setDataMinima] = useState('')
  const [motivo, setMotivo] = useState('')
  const [motivoVazio, setMotivoVazio] = useState(false)
  const [retornoPendente, setRetornoPendente] = useState<Paciente | null>(null)

  useEffect(() => {
    listarMedicamentos()
      .then(setMedicamentos)
      .catch((e) => setMensagem({ tipo: 'erro', texto: mensagemDe(e) }))
  }, [])

  // Pacientes do dia e sugestões pendentes
  useEffect(() => {
    let ativo = true
    // Recarga do mesmo dia (depois de uma ação) mantém a lista na tela: o foco do teclado não se perde.
    if (diaCarregado.current !== dia) setPacientes(null)
    Promise.all([
      listarAplicacoesDoDia(dia),
      listarPrescricoesDoDiaTodas(dia),
      listarSugestoes('SUGERIDA'),
      listarSugestoes('ACEITA'),
    ])
      .then(([aplicacoes, prescricoes, sugestoes, aceitas]) => {
        if (!ativo) return
        diaCarregado.current = dia
        setFalhouCarga(false)
        setPacientes(montarLinhas(dia, aplicacoes, prescricoes, aceitas))
        setPendentes(sugestoes)
      })
      .catch((e) => {
        if (!ativo) return
        setFalhouCarga(true)
        setPacientes([])
        setMensagem({ tipo: 'erro', texto: mensagemDe(e) })
      })
    return () => {
      ativo = false
    }
  }, [dia, versao])

  // Pacientes por dia na faixa da semana
  const inicioSemana = semana[0]
  useEffect(() => {
    let ativo = true
    const dias = semanaDe(inicioSemana)
    Promise.all(dias.map((d) => listarAplicacoesDoDia(d).then((lista) => [d, lista.length] as const)))
      .then((pares) => ativo && setContagem(Object.fromEntries(pares)))
      .catch(() => ativo && setContagem({}))
    return () => {
      ativo = false
    }
  }, [inicioSemana, versao])

  function irPara(novoDia: string) {
    setMensagem(null)
    setRetornoPendente(null)
    if (semanaDe(novoDia)[0] !== semana[0]) setResultado(null)
    setBusca({ dia: novoDia }, { replace: true })
  }

  const intervalo = `${formatarData(semana[0]).slice(0, 5)} a ${formatarData(semana[6])}`

  const nomeDe = (id: string) => medicamentos.find((m) => m.id === id)?.nome ?? 'Medicamento'
  const sugestoesDoDia = pendentes.filter((s) => s.origem === dia)
  const daBusca = resultado
    ? pendentes.filter((s) => resultado.ids.includes(s.id)).sort((a, b) => b.economiaEstimada - a.economiaEstimada)
    : []
  const decididas = resultado ? resultado.ids.length - daBusca.length : 0
  const sugestaoDe = (aplicacaoId: string | null) => pendentes.find((s) => s.aplicacaoId === aplicacaoId)

  // Na faixa, só o código que aparece na lista (sem o PTC…, que confundia).
  const codigoDe = (s: SugestaoRemarcacao) =>
    pacientes?.find((p) => p.aplicacaoId === s.aplicacaoId)?.codigo ?? `${s.codigoProtocolo} nº ${s.numero}`

  async function decidir(s: SugestaoRemarcacao, acao: 'aceitar' | 'recusar') {
    setOcupado(true)
    setMensagem(null)
    setRetornoPendente(null)
    try {
      if (acao === 'aceitar') {
        await aceitarSugestao(s.id, '')
        setMensagem({ tipo: 'sucesso', texto: `${codigoDe(s)} remarcada para ${diaCurto(s.destino)}.` })
      } else if (s.tipo === 'NAO_APTO') {
        await recusarSugestao(s.id, '')
        setMensagem({ tipo: 'aviso', texto: `Retorno recusado. ${codigoDe(s)} continua não apto, ainda sem data de volta.` })
        const paciente = pacientes?.find((p) => p.aplicacaoId === s.aplicacaoId)
        if (paciente) setRetornoPendente({ ...paciente, apto: false })
      } else {
        await recusarSugestao(s.id, '')
        setMensagem({ tipo: 'sucesso', texto: `Sugestão recusada. ${codigoDe(s)} continua em ${diaCurto(s.origem)}.` })
      }
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: mensagemDe(e) })
    } finally {
      setOcupado(false)
      setVersao((v) => v + 1)
    }
  }

  function abrirNaoApto(paciente: Paciente, manterMotivo = false) {
    setNaoApto(paciente)
    setDataMinima('')
    setMotivoVazio(false)
    if (!manterMotivo) setMotivo('')
  }

  async function registrar(evento: FormEvent) {
    evento.preventDefault()
    const paciente = naoApto
    if (!paciente?.aplicacaoId) return
    const texto = motivo.trim()
    if (!texto) {
      setMotivoVazio(true) // "required" aceita só espaços; o diálogo continua aberto
      return
    }
    setNaoApto(null)
    setRetornoPendente(null)
    setOcupado(true)
    setMensagem(null)
    try {
      const s = await registrarNaoApto(paciente.aplicacaoId, dataMinima, texto)
      // A faixa da sugestão já mostra o retorno: a mensagem só confirma o registro.
      setMensagem({ tipo: 'sucesso', texto: `${paciente.codigo} registrada como não apta (volta sugerida em ${diaCurto(s.destino)}).` })
      setMotivo('')
    } catch (e) {
      // 422 sem dia de retorno: o não apto foi gravado mesmo assim (decisão médica não depende da agenda).
      const semDia = e instanceof ErroApi && e.status === 422 && e.message.includes('registrado como não apto')
      setMensagem({ tipo: semDia ? 'aviso' : 'erro', texto: mensagemDe(e) })
      if (semDia) setRetornoPendente({ ...paciente, apto: false })
    } finally {
      setOcupado(false)
      setVersao((v) => v + 1)
    }
  }

  // Busca em todos os medicamentos de uma vez: a API planeja tudo junto (o AC não é avaliado duas vezes).
  async function procurar() {
    setMensagem(null)
    setResultado(null)
    setRetornoPendente(null)
    if (semana[6] < hoje) {
      setMensagem({ tipo: 'aviso', texto: 'Esta semana já passou. Escolha um dia de hoje em diante.' })
      return
    }
    setOcupado(true)
    // Não sugere mover nada para trás de hoje: a busca começa no maior entre o domingo da semana e hoje.
    const inicio = semana[0] < hoje ? hoje : semana[0]
    try {
      const novas = await gerarSugestoes(inicio, semana[6])
      if (novas.length === 0) {
        setResultado(null)
        setMensagem({ tipo: 'aviso', texto: 'Nenhuma remarcação reduz o custo nesta semana.' })
      } else {
        // Já entram nas pendentes: a lista aparece inteira antes da recarga.
        setPendentes((atuais) => [...atuais.filter((p) => !novas.some((n) => n.id === p.id)), ...novas])
        setResultado({ ids: novas.map((s) => s.id), total: novas.reduce((soma, s) => soma + s.economiaEstimada, 0) })
      }
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: mensagemDe(e) })
    } finally {
      setOcupado(false)
      setVersao((v) => v + 1)
    }
  }

  return (
    <section className="pagina agenda">
      <title>Agenda – Agenda de Quimioterapia</title>
      <div className="agenda-topo">
        <h1>Agenda</h1>
        <div className="agenda-dia">
          {/* As setas andam uma semana e mantêm o dia da semana escolhido (seg 21/06 → seg 28/06). */}
          <button type="button" className="botao-icone" aria-label="Semana anterior" onClick={() => irPara(somarDias(dia, -7))}>
            ‹
          </button>
          {/* O intervalo abre o calendário do navegador para pular para qualquer dia. */}
          <CampoCalendario texto={intervalo} valor={dia} onMudar={irPara} />
          <button type="button" className="botao-icone" aria-label="Próxima semana" onClick={() => irPara(somarDias(dia, 7))}>
            ›
          </button>
          <span className="so-leitor" aria-live="polite">
            Semana de {intervalo}
          </span>
        </div>
      </div>

      <nav className="semana" aria-label="Dias da semana">
        {semana.map((d) => (
          <button
            key={d}
            type="button"
            aria-current={d === dia ? 'date' : undefined}
            onClick={() => irPara(d)}
          >
            {/* Em tela estreita o "/mês" some (.semana-mes); o texto abaixo mantém a data completa para o leitor de tela
                sem trocar o nome acessível pelo texto visível (o nome é a concatenação dos dois). */}
            <span className="semana-dia">
              <span>{DIA_SEMANA.format(paraData(d)).replace('.', '')}</span>{' '}
              <span>
                {formatarData(d).slice(0, 2)}
                <span className="semana-mes">{formatarData(d).slice(2, 5)}</span>
              </span>
            </span>
            <strong>{contagem[d] ?? '–'}</strong>
            <span className="semana-legenda">{contagem[d] === 1 ? 'paciente' : 'pacientes'}</span>
            <span className="so-leitor">
              {' '}
              {DIA_LONGO.format(paraData(d))}, {contagem[d] ?? 'carregando'}{' '}
              {contagem[d] === 1 ? 'paciente' : 'pacientes'}
            </span>
          </button>
        ))}
      </nav>

      {ehAdmin && (
        <div className="agenda-buscar">
          <button type="button" className="botao-principal" disabled={ocupado} onClick={procurar}>
            {ocupado ? 'Buscando remarcações…' : 'Buscar remarcações da semana'}
          </button>
        </div>
      )}

      {/* Região viva sempre montada: o leitor de tela anuncia a mensagem quando ela aparece. */}
      <div aria-live="polite">
      {mensagem && (
        <p className={`mensagem mensagem-${mensagem.tipo}`} role={mensagem.tipo === 'erro' ? 'alert' : undefined}>
          {mensagem.texto}
          {retornoPendente && ehAdmin && (
            <>
              {' '}
              <button type="button" className="botao-link" onClick={() => abrirNaoApto(retornoPendente, true)}>
                Tentar outra data mínima
              </button>
            </>
          )}
        </p>
      )}
      </div>

      {resultado && (
        <section className="resultado-busca" aria-label="Resultado da busca de remarcações">
          <p className="resultado-busca-resumo">
            <strong className="resultado-busca-valor">{formatarMoeda(resultado.total)}</strong>
            <span>
              de economia prevista com {resultado.ids.length}{' '}
              {resultado.ids.length === 1 ? 'remarcação' : 'remarcações'} nesta semana
              {decididas > 0 && ` (${decididas} já ${decididas === 1 ? 'decidida' : 'decididas'})`}
            </span>
          </p>
          {daBusca.length > 0 ? (
            <>
              <ul className="resultado-busca-lista">
                {daBusca.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      aria-current={s.origem === dia ? 'date' : undefined}
                      onClick={() => irPara(s.origem)}
                    >
                      <span>
                        {s.codigoProtocolo} nº {s.numero}
                      </span>
                      <span>
                        {diaCurto(s.origem)} <span aria-hidden="true">→</span>
                        <span className="so-leitor">para</span> {diaCurto(s.destino)}
                      </span>
                      <strong>{formatarMoeda(s.economiaEstimada)}</strong>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="resultado-busca-dica">Clique numa remarcação para abrir o dia de origem e aceitar ou recusar.</p>
            </>
          ) : (
            <p className="resultado-busca-dica">Todas as remarcações desta busca já foram decididas.</p>
          )}
        </section>
      )}

      {sugestoesDoDia.length > 0 && (
        <div className="sugestoes-cabecalho">
          <h2>{sugestoesDoDia.length === 1 ? 'Sugestão para este dia' : `${sugestoesDoDia.length} sugestões para este dia`}</h2>
          <p>O paciente vai para um dia em que divide frascos do mesmo medicamento com outros.</p>
        </div>
      )}
      {sugestoesDoDia.map((s) => (
        <div className="sugestao" key={s.id}>
          <div className="sugestao-texto">
            <p>
              <strong>{codigoDe(s)}</strong>
              {s.tipo === 'NAO_APTO' && (
                <span className="sugestao-motivo">
                  {' '}
                  · não apto{s.motivoRemarcacao ? ` (${s.motivoRemarcacao.toLowerCase()})` : ''}
                </span>
              )}
            </p>
            <p className="sugestao-datas">
              {s.tipo === 'NAO_APTO' ? 'Volta sugerida: ' : ''}
              {diaCurto(s.origem)} <span aria-hidden="true">→</span>
              <span className="so-leitor">para</span> <strong>{diaCurto(s.destino)}</strong>
            </p>
          </div>
          {s.economiaEstimada > 0.005 ? (
            <p className="sugestao-economia">
              <span>economia</span>
              <strong>{formatarMoeda(s.economiaEstimada)}</strong>
            </p>
          ) : (
            <p className="sugestao-economia sugestao-sem-economia">primeiro dia possível, sem frasco para dividir</p>
          )}
          {ehAdmin && (
            <div className="acoes-linha">
              <button type="button" className="botao-principal botao-pequeno" disabled={ocupado} onClick={() => decidir(s, 'aceitar')}>
                {s.tipo === 'NAO_APTO' ? `Aceitar volta em ${formatarData(s.destino).slice(0, 5)}` : 'Aceitar'}
              </button>
              <button type="button" className="botao-secundario botao-pequeno" disabled={ocupado} onClick={() => decidir(s, 'recusar')}>
                Recusar
              </button>
            </div>
          )}
        </div>
      ))}

      {!pacientes && (
        <p className="vazio" role="status">
          Carregando o dia…
        </p>
      )}
      {pacientes && pacientes.length === 0 && !falhouCarga && <p className="vazio">Nenhum paciente agendado neste dia.</p>}
      {pacientes && pacientes.length > 0 && (
        <ul className="pacientes">
          {pacientes.map((p) => {
            const sugestao = sugestaoDe(p.aplicacaoId)
            return (
              <li key={p.codigo}>
                <div className="paciente-dados">
                  <strong>{p.codigo}</strong>
                  <span>{p.itens.map((i) => `${nomeDe(i.medicamentoId)} ${formatarMg(i.doseMg)}`).join(' + ')}</span>
                  {p.nota && <span className="paciente-nota">{p.nota}</span>}
                </div>
                {p.semPrescricao ? (
                  <span className="etiqueta etiqueta-neutra">Aguardando prescrição</span>
                ) : (
                <span className={`etiqueta ${p.apto ? (sugestao ? 'etiqueta-aviso' : 'etiqueta-ok') : 'etiqueta-nao-apto'}`}>
                  {!p.apto
                    ? sugestao?.tipo === 'NAO_APTO'
                      ? `Não apto, retorno sugerido ${formatarData(sugestao.destino).slice(0, 5)}`
                      : 'Não apto'
                    : sugestao
                      ? 'Sugestão de remarcar'
                      : 'Apto'}
                </span>
                )}
                {ehAdmin && p.apto && p.aplicacaoId && !p.saiuDoDia && (
                  <button type="button" className="botao-secundario botao-pequeno" disabled={ocupado} onClick={() => abrirNaoApto(p)}>
                    Não apto
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <Dialogo aberto={naoApto !== null} titulo={naoApto?.apto ? 'Paciente não apto' : 'Tentar outro retorno'} onFechar={() => setNaoApto(null)}>
        {naoApto && (
          <form onSubmit={registrar}>
            <p>
              {naoApto.codigo}, {diaCurto(dia)}. O paciente sai da otimização do dia, com todos os medicamentos, e o sistema sugere
              o retorno no dia que divide mais frascos.
            </p>
            <label htmlFor="data-minima">Pode voltar a partir de</label>
            <input
              id="data-minima"
              type="date"
              required
              min={somarDias(dia, 1)}
              value={dataMinima}
              onChange={(e) => setDataMinima(e.target.value)}
            />
            <label htmlFor="motivo-nao-apto">Motivo</label>
            <textarea
              id="motivo-nao-apto"
              required
              maxLength={255}
              rows={2}
              placeholder="Imunidade baixa"
              value={motivo}
              aria-invalid={motivoVazio}
              aria-describedby={motivoVazio ? 'motivo-nao-apto-erro' : undefined}
              onChange={(e) => {
                setMotivo(e.target.value)
                setMotivoVazio(false)
              }}
            />
            {motivoVazio && (
              <p id="motivo-nao-apto-erro" className="mensagem mensagem-erro" role="alert">
                Informe o motivo.
              </p>
            )}
            <div className="acoes">
              <button type="submit" className="botao-principal">
                Registrar e sugerir retorno
              </button>
              <button type="button" className="botao-secundario" onClick={() => setNaoApto(null)}>
                Voltar
              </button>
            </div>
          </form>
        )}
      </Dialogo>
    </section>
  )
}

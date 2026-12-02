// Formulário único das tarefas: um texto e os prints. Serve pra criar, editar e pra
// "não corrigiu" (o porquê + print novo). Prints entram por botão, câmera ou colando (Ctrl+V).
import { useEffect, useRef, useState } from 'react'
import { subirPrint, urlsDosPrints } from './prints'

export default function TarefaForm({ t, inicial = '', printsIniciais = [], rotulo, placeholder, outro, onSalvar, onCancelar }) {
  const [texto, setTexto] = useState(inicial)
  const [prints, setPrints] = useState(printsIniciais)
  const [urls, setUrls] = useState({})
  const [subindo, setSubindo] = useState(0)
  const [salvando, setSalvando] = useState(false)
  const [falha, setFalha] = useState(null)
  const arquivo = useRef(null)
  const area = useRef(null)

  useEffect(() => { urlsDosPrints(prints).then(u => setUrls(a => ({ ...a, ...u }))) }, [prints])
  useEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(120, el.scrollHeight + 2)}px`
  }, [texto])

  const adicionar = async lista => {
    const imgs = [...lista].filter(f => f.type.startsWith('image/'))
    if (!imgs.length) return
    setSubindo(n => n + imgs.length); setFalha(null)
    for (const f of imgs) {
      try {
        const caminho = await subirPrint(f)
        setUrls(u => ({ ...u, [caminho]: URL.createObjectURL(f) }))
        setPrints(p => [...p, caminho])
      } catch (e) { setFalha(e.message) }
      setSubindo(n => n - 1)
    }
  }
  const colar = e => {
    const fs = [...(e.clipboardData?.files || [])]
    if (fs.length) { e.preventDefault(); adicionar(fs) }
  }
  const salvar = async (eOutro) => {
    if (!texto.trim() && !prints.length) return
    setSalvando(true); setFalha(null)
    try {
      await onSalvar({ texto: texto.trim(), prints }, eOutro)
      if (eOutro) { setTexto(''); setPrints([]); area.current?.focus() }
    } catch (e) { setFalha(e.message) }
    setSalvando(false)
  }
  const pronto = (texto.trim() || prints.length) && !subindo && !salvando

  return (
    <div className="tf" onPaste={colar}>
      <textarea ref={area} className="tf-texto" value={texto} onChange={e => setTexto(e.target.value)}
        placeholder={placeholder} autoFocus />
      <div className="tf-prints">
        {prints.map(p => (
          <figure key={p} className="tf-print">
            {urls[p] ? <img src={urls[p]} alt="" /> : <span />}
            <button type="button" onClick={() => setPrints(ps => ps.filter(x => x !== p))} aria-label={t('painel.tarefas.tirar_print')}>✕</button>
          </figure>
        ))}
        {Array.from({ length: subindo }, (_, i) => <figure key={`s${i}`} className="tf-print is-subindo"><span>…</span></figure>)}
        <button type="button" className="tf-add" onClick={() => arquivo.current?.click()}>
          <b>＋</b><span>{t('painel.tarefas.add_print')}</span>
        </button>
        <input ref={arquivo} type="file" accept="image/*" multiple hidden onChange={e => { adicionar(e.target.files); e.target.value = '' }} />
      </div>
      <p className="tf-dica">{t('painel.tarefas.dica_colar')}</p>
      {falha && <p className="painel-erro" role="alert">{falha}</p>}
      <div className="tf-botoes">
        <button type="button" className="tq-acao" onClick={onCancelar}>{t('painel.cancelar')}</button>
        {outro && <button type="button" className="tq-acao" disabled={!pronto} onClick={() => salvar(true)}>{t('painel.tarefas.salvar_outro')}</button>}
        <button type="button" className="tq-acao is-primaria" disabled={!pronto} onClick={() => salvar(false)}>{salvando ? '…' : rotulo}</button>
      </div>
    </div>
  )
}

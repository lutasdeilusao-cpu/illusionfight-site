import { useState } from 'react'
import { arteJack } from './arte'

const CENAS = ['intro-sono', 'abertura', 'marelia-noite']
const IDIOMAS = { pt: 'Português', en: 'English', es: 'Español' }
const CHAVE = 'ldi-jack-preferencias'
const TAMANHOS = [100, 115, 130]

export function carregarPreferencias() {
  try {
    const anterior = JSON.parse(localStorage.getItem(CHAVE))
    return {
      texto: TAMANHOS.includes(anterior?.texto) ? anterior.texto : 100,
      movimento: anterior?.movimento === true,
      mudo: anterior?.mudo === true,
    }
  } catch {
    return { texto: 100, movimento: false, mudo: false }
  }
}

export function guardarPreferencias(preferencias) {
  try { localStorage.setItem(CHAVE, JSON.stringify(preferencias)) } catch { /* opção da sessão */ }
}

export function Introducao({ t, concluir }) {
  const [indice, setIndice] = useState(0)
  const ultima = indice === CENAS.length - 1
  const imagem = arteJack(CENAS[indice]) ?? arteJack('abertura')
  return (
    <section className="jdb-intro" aria-label="Jack Dream Beer">
      <figure className="jdb-intro-quadro">
        <img key={imagem} src={imagem} alt="" />
        <figcaption aria-live="polite">{t(`cena${indice}`)}</figcaption>
      </figure>
      <div className="jdb-preview-acoes">
        <button type="button" className="jdb-preview-principal" onClick={ultima ? concluir : () => setIndice(i => i + 1)}>
          {t(ultima ? 'acordar' : 'avancarCena')}
        </button>
        {!ultima && <button type="button" onClick={concluir}>{t('pularIntro')}</button>}
      </div>
    </section>
  )
}

export function OpcoesJack({ t, locale, changeLocale, preferencias, alterar, fechar }) {
  return (
    <section className="jdb-opcoes jdb-preview-painel jdb-preview-conteudo" aria-labelledby="jdb-opcoes">
      <h2 id="jdb-opcoes">{t('opcoes')}</h2>
      <fieldset>
        <legend>{t('idioma')}</legend>
        <div className="jdb-preview-acoes">
          {Object.entries(IDIOMAS).map(([id, nome]) => (
            <button key={id} type="button" aria-pressed={locale === id} onClick={() => changeLocale(id)}>{nome}</button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{t('tamanhoTexto')}</legend>
        <div className="jdb-preview-acoes">
          {TAMANHOS.map(id => (
            <button key={id} type="button" aria-pressed={preferencias.texto === id} onClick={() => alterar('texto', id)}>{id}%</button>
          ))}
        </div>
      </fieldset>
      <label className="jdb-opcao-movimento">
        <input type="checkbox" checked={preferencias.movimento}
          onChange={evento => alterar('movimento', evento.target.checked)} /> {t('movimento')}
      </label>
      <label className="jdb-opcao-movimento">
        <input type="checkbox" checked={!!preferencias.mudo}
          onChange={evento => alterar('mudo', evento.target.checked)} /> {t('semSom')}
      </label>
      <button type="button" data-jdb-voltar onClick={fechar}>{t('voltar')}</button>
    </section>
  )
}

import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../context/LanguageContext'
import '../TamaPrivacidade/TamaPrivacidade.css'

// Páginas institucionais do rodapé (Termos, Privacidade, FAQ, Contato), todas
// com o mesmo layout da política do LDI Tama. O texto vem do i18n em
// `institucional.<pagina>` (QA-02, 10/12/2026: os links do rodapé iam pra "#").
const EMAIL = 'lutasdeilusao@gmail.com'

// Troca o e-mail no meio do texto por um link mailto.
function ComEmail({ texto }) {
  const partes = String(texto).split(EMAIL)
  if (partes.length === 1) return texto
  return partes.flatMap((parte, i) => (i === 0 ? [parte] : [
    <a key={i} className="tama-priv__link" href={`mailto:${EMAIL}`}>{EMAIL}</a>, parte,
  ]))
}

export default function Institucional({ pagina }) {
  const { t } = useLanguage()
  const base = `institucional.${pagina}`
  const secoes = t(`${base}.secoes`)
  const lista = Array.isArray(secoes) ? secoes : []
  const vigencia = t(`${base}.vigencia`)

  return (
    <>
      <Helmet>
        <title>{t(`${base}.metaTitulo`)}</title>
        <meta name="description" content={t(`${base}.metaDescricao`)} />
      </Helmet>

      <article className="tama-priv">
        <div className="container tama-priv__container">
          <h1 className="tama-priv__title">{t(`${base}.titulo`)}</h1>
          {vigencia && vigencia !== `${base}.vigencia` && <p className="tama-priv__vigencia">{vigencia}</p>}
          <p className="tama-priv__text">{t(`${base}.intro`)}</p>

          {lista.length > 3 && (
            <nav className="tama-priv__indice" aria-label={t('institucional.indice')}>
              <p className="tama-priv__indice-titulo">{t('institucional.indice')}</p>
              <ul className="tama-priv__indice-lista">
                {lista.map(s => (
                  <li key={s.id}><a className="tama-priv__link" href={`#${s.id}`}>{s.titulo}</a></li>
                ))}
              </ul>
            </nav>
          )}

          {lista.map(s => (
            <section key={s.id} id={s.id} className="tama-priv__secao">
              <h2 className="tama-priv__h2">{s.titulo}</h2>
              {(s.p || []).map((par, i) => <p key={i} className="tama-priv__text"><ComEmail texto={par} /></p>)}
              {s.li && (
                <ul className="tama-priv__lista">
                  {s.li.map((item, i) => <li key={i}><ComEmail texto={item} /></li>)}
                </ul>
              )}
            </section>
          ))}

          <Link className="tama-priv__voltar" to="/">{t('institucional.voltar')}</Link>
        </div>
      </article>
    </>
  )
}
